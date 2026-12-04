import Foundation

/// Paid-era purchaser detection from `AppTransaction.originalAppVersion` (docs/Spec.md §14.2).
enum LegacyPurchase {
  /// Last build number sold as a paid app; 1.0.3 (free + in-app unlock) is build 15 or later.
  static let lastPaidBuildNumber = 14

  /// `originalAppVersion` is the `CFBundleVersion` first downloaded. An integer ≤ 14 means the app was
  /// bought while paid (promo codes included). Anything that is not an integer is not legacy.
  /// Sandbox and TestFlight always return "1.0", so non-production environments are never legacy.
  static func isLegacyPurchaser(originalAppVersion: String, isProduction: Bool) -> Bool {
    guard isProduction else {
      return false
    }

    guard let buildNumber = Int(originalAppVersion.trimmingCharacters(in: .whitespaces)), buildNumber >= 0 else {
      return false
    }

    return buildNumber <= lastPaidBuildNumber
  }
}
