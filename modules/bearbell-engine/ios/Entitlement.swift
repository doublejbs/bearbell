import Foundation

/// Lifetime-unlock state (docs/Spec.md §14.2). Raw values match the JS `Entitlement` enum.
enum Entitlement: String, Sendable {
  case unlocked
  case trial

  /// A missing or unknown cached value means no purchase is known yet.
  init(rawOrDefault raw: String?) {
    self = raw.flatMap(Entitlement.init(rawValue:)) ?? .trial
  }
}

/// Cache update rule after a store check (Spec §14.2). Pure, so it is unit-tested (Spec §14.8).
enum EntitlementResolver {
  /// - Parameters:
  ///   - hasPurchase: a non-revoked unlock transaction is in `Transaction.currentEntitlements`.
  ///   - legacyCheck: legacy-purchaser result from `AppTransaction`, or nil when that check failed
  ///     (offline, store error), in which case the store check counts as failed.
  /// A failed check never downgrades the cache (offline on the trail); only a successful check with
  /// neither a purchase nor a legacy purchase falls back to `.trial` (refunds).
  static func resolve(cached: Entitlement, hasPurchase: Bool, legacyCheck: Bool?) -> Entitlement {
    if hasPurchase {
      return .unlocked
    }

    guard let isLegacy = legacyCheck else {
      return cached
    }

    return isLegacy ? .unlocked : .trial
  }
}
