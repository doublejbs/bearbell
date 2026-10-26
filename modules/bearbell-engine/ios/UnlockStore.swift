import Foundation
import StoreKit
import UIKit
import os

/// Result of `purchaseUnlock`. Raw values match the JS `PurchaseResult` enum (docs/Spec.md §14.4).
enum PurchaseResult: String, Sendable {
  case purchased
  case cancelled
  case pending
  case failed
}

typealias EntitlementChangeHandler = @Sendable (_ entitlement: Entitlement) -> Void

/// Lifetime unlock via StoreKit 2, legacy (paid-era) purchaser detection and the on-device
/// entitlement cache (docs/Spec.md §14.1, §14.2).
///
/// Threading: `entitlement` and the change handler are guarded by `lock`, so `entitlement` can be
/// read synchronously from any thread (the JS thread for `getEntitlement`). The change handler is
/// called outside the lock on an arbitrary thread, only when the value actually changes.
// Shared state is lock-guarded, hence @unchecked Sendable.
final class UnlockStore: @unchecked Sendable {
  static let shared = UnlockStore()

  static let productID = "com.doublejbs.bearbell.unlock"

  private static let entitlementDefaultsKey = "bearbell.entitlement"

  private let logger = Logger(subsystem: "bearbell", category: "UnlockStore")

  // lock-guarded state
  private let lock = NSLock()
  private var cachedEntitlement: Entitlement
  private var changeHandler: EntitlementChangeHandler?
  private var cachedProduct: Product?
  /// Bumped by every unlock from a transaction (purchase or update), so a store check that began
  /// before it cannot downgrade the cache with its stale result.
  private var unlockGeneration = 0
  private var transactionUpdatesTask: Task<Void, Never>?

  private init() {
    cachedEntitlement = Entitlement(
      rawOrDefault: UserDefaults.standard.string(forKey: Self.entitlementDefaultsKey)
    )
  }

  /// Cached entitlement; never waits for the store (offline on the trail, first render).
  var entitlement: Entitlement {
    lock.withLock { cachedEntitlement }
  }

  /// Registers the single change handler (BellEngine forwards to the trial gate and JS).
  func setChangeHandler(_ handler: @escaping EntitlementChangeHandler) {
    lock.withLock { changeHandler = handler }
  }

  /// Starts the app-lifetime `Transaction.updates` listener (other-device purchases, refunds,
  /// Family Sharing, unfinished transactions) and re-checks the store in the background.
  /// Call once at launch; later calls are ignored.
  func startObservingTransactions() {
    let isStarted = lock.withLock {
      if transactionUpdatesTask != nil {
        return true
      }

      transactionUpdatesTask = Task.detached(priority: .background) { [weak self] in
        for await result in Transaction.updates {
          await self?.handleTransactionUpdate(result)
        }
      }

      return false
    }

    guard !isStarted else {
      return
    }

    Task.detached(priority: .utility) { [weak self] in
      _ = await self?.refresh()
    }
  }

  // MARK: - Entitlement check

  /// Re-checks the store and updates the cache (Spec §14.2). A failed check keeps the cache; only a
  /// successful check with neither a purchase nor a legacy purchase downgrades to `.trial`.
  @discardableResult
  func refresh() async -> Entitlement {
    let generation = lock.withLock { unlockGeneration }
    let hasPurchase = await hasActivePurchase()
    let legacyCheck = await checkLegacyPurchase()
    let resolved = EntitlementResolver.resolve(
      cached: entitlement,
      hasPurchase: hasPurchase,
      legacyCheck: legacyCheck
    )

    logger.info(
      "Entitlement check: purchase \(hasPurchase, privacy: .public), legacy \(String(describing: legacyCheck), privacy: .public) → \(resolved.rawValue, privacy: .public)"
    )

    return update(resolved, ifUnlockGenerationIs: generation)
  }

  /// Whether a verified, non-revoked unlock transaction is among the current entitlements.
  /// Unverified transactions are ignored.
  private func hasActivePurchase() async -> Bool {
    for await result in Transaction.currentEntitlements {
      guard case .verified(let transaction) = result else {
        continue
      }

      if transaction.productID == Self.productID, transaction.revocationDate == nil {
        return true
      }
    }

    return false
  }

  /// Legacy purchaser from `AppTransaction` (Spec §14.2), or nil when the check failed.
  /// An unverified app transaction counts as a failed check (never downgrades the cache).
  private func checkLegacyPurchase() async -> Bool? {
    do {
      let result = try await AppTransaction.shared

      guard case .verified(let appTransaction) = result else {
        logger.error("AppTransaction failed verification")

        return nil
      }

      return LegacyPurchase.isLegacyPurchaser(
        originalAppVersion: appTransaction.originalAppVersion,
        isProduction: appTransaction.environment == .production
      )
    } catch {
      logger.error("AppTransaction unavailable: \(error.localizedDescription, privacy: .public)")

      return nil
    }
  }

  /// Unlock from a verified transaction.
  private func unlock() {
    lock.withLock { unlockGeneration += 1 }
    update(.unlocked, ifUnlockGenerationIs: nil)
  }

  /// Stores and caches `newValue` and returns the resulting entitlement; calls the change handler
  /// only on an actual change. With `expectedGeneration`, a downgrade is dropped when a transaction
  /// unlocked in the meantime.
  @discardableResult
  private func update(_ newValue: Entitlement, ifUnlockGenerationIs expectedGeneration: Int?) -> Entitlement {
    let (current, handler): (Entitlement, EntitlementChangeHandler?) = lock.withLock {
      if let expectedGeneration, expectedGeneration != unlockGeneration, newValue == .trial {
        return (cachedEntitlement, nil)
      }

      guard cachedEntitlement != newValue else {
        return (cachedEntitlement, nil)
      }

      cachedEntitlement = newValue
      UserDefaults.standard.set(newValue.rawValue, forKey: Self.entitlementDefaultsKey)

      return (newValue, changeHandler)
    }

    handler?(current)

    return current
  }

  private func handleTransactionUpdate(_ result: VerificationResult<Transaction>) async {
    guard case .verified(let transaction) = result else {
      logger.error("Ignored an unverified transaction update")

      return
    }

    if transaction.productID == Self.productID {
      if transaction.revocationDate == nil {
        unlock()
      } else {
        // Refund or Family Sharing revoked: a legacy purchase may still unlock, so re-check.
        await refresh()
      }
    }

    await transaction.finish()
  }

  // MARK: - Product and purchase

  /// The unlock product's localized price (e.g. "₩1,100"), or nil when the store cannot be reached.
  func displayPrice() async -> String? {
    return await loadProduct()?.displayPrice
  }

  private func loadProduct() async -> Product? {
    if let product = lock.withLock({ cachedProduct }) {
      return product
    }

    do {
      guard let product = try await Product.products(for: [Self.productID]).first else {
        logger.error("Unlock product not found")

        return nil
      }

      lock.withLock { cachedProduct = product }

      return product
    } catch {
      logger.error("Product load failed: \(error.localizedDescription, privacy: .public)")

      return nil
    }
  }

  /// Shows the purchase sheet. A verified purchase unlocks immediately and is finished;
  /// `.pending` (Ask to Buy, SCA) stays `.trial` until `Transaction.updates` delivers it.
  func purchase() async -> PurchaseResult {
    guard let product = await loadProduct() else {
      return .failed
    }

    do {
      let result = try await purchase(product)

      switch result {
      case .success(let verification):
        // Intentionally not finished: an unverified transaction stays in the queue so StoreKit
        // can re-deliver it (via `Transaction.updates`) once the verification issue is resolved.
        guard case .verified(let transaction) = verification else {
          logger.error("Purchase failed verification")

          return .failed
        }

        unlock()
        await transaction.finish()

        return .purchased
      case .userCancelled:
        return .cancelled
      case .pending:
        return .pending
      @unknown default:
        return .failed
      }
    } catch {
      logger.error("Purchase failed: \(error.localizedDescription, privacy: .public)")

      return .failed
    }
  }

  /// iOS 17+ confirms in the foreground scene (UIScene lifecycle, Spec §4.1); earlier falls back
  /// to the scene StoreKit picks.
  private func purchase(_ product: Product) async throws -> Product.PurchaseResult {
    if #available(iOS 17.0, *), let scene = await foregroundScene() {
      return try await product.purchase(confirmIn: scene)
    }

    return try await product.purchase()
  }

  @MainActor
  private func foregroundScene() -> UIWindowScene? {
    let scenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }

    return scenes.first { $0.activationState == .foregroundActive } ?? scenes.first
  }

  /// "Restore purchase" (required by App Review): syncs with the App Store, then re-checks.
  /// A failed or cancelled sync still re-checks (which never downgrades on failure).
  func restore() async -> Entitlement {
    do {
      try await AppStore.sync()
    } catch {
      logger.error("AppStore.sync failed: \(error.localizedDescription, privacy: .public)")
    }

    return await refresh()
  }
}
