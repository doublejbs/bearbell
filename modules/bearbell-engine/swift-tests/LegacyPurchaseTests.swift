import Foundation

/// Spec §14.8 LegacyPurchase 시나리오 (§14.2 기존 구매자 판정).
enum LegacyPurchaseTests {
  static func runAll() {
    TestHarness.run("LegacyPurchase §14.8 paidEraBuildsAreLegacy", paidEraBuildsAreLegacy)
    TestHarness.run("LegacyPurchase §14.8 freeEraAndUnparsableAreNotLegacy", freeEraAndUnparsableAreNotLegacy)
    TestHarness.run("LegacyPurchase §14.8 nonProductionIsNeverLegacy", nonProductionIsNeverLegacy)
  }

  static func paidEraBuildsAreLegacy() {
    for version in ["14", "3", "1"] {
      check(LegacyPurchase.isLegacyPurchaser(originalAppVersion: version, isProduction: true), "\(version) → legacy")
    }
  }

  static func freeEraAndUnparsableAreNotLegacy() {
    for version in ["15", "16", "1.0", "", "abc", "14a", "-"] {
      check(!LegacyPurchase.isLegacyPurchaser(originalAppVersion: version, isProduction: true), "\(version) → not legacy")
    }
  }

  // 샌드박스·TestFlight는 항상 "1.0"이므로 판정하지 않는다
  static func nonProductionIsNeverLegacy() {
    for version in ["14", "3", "1.0"] {
      check(!LegacyPurchase.isLegacyPurchaser(originalAppVersion: version, isProduction: false), "\(version) non-production → not legacy")
    }
  }
}
