import Foundation

/// Spec §14.8 TrialGate 시나리오 (§14.3 체험 규칙) + §14.2 캐시 갱신 규칙.
enum TrialGateTests {
  static let t0: TimeInterval = 1_000

  static func runAll() {
    TestHarness.run("TrialGate §14.8 keepsRunningJustBeforeLimit", keepsRunningJustBeforeLimit)
    TestHarness.run("TrialGate §14.8 stopsAtLimit", stopsAtLimit)
    TestHarness.run("TrialGate §14.8 enteringBackgroundStops", enteringBackgroundStops)
    TestHarness.run("TrialGate §14.8 resignActiveAloneKeepsRunning", resignActiveAloneKeepsRunning)
    TestHarness.run("TrialGate §14.8 unlockMidTrialReleasesLimits", unlockMidTrialReleasesLimits)
    TestHarness.run("TrialGate §14.8 externalStartInTrialIsRejected", externalStartInTrialIsRejected)
    TestHarness.run("TrialGate §14.3 unlockedStartIsUnlimited", unlockedStartIsUnlimited)
    TestHarness.run("TrialGate §14.3 restartGivesFresh120Seconds", restartGivesFresh120Seconds)
    TestHarness.run("TrialGate §14.3 remainingCountsDown", remainingCountsDown)
    TestHarness.run("TrialGate §14.3 stopReasonReportedOnce", stopReasonReportedOnce)
    TestHarness.run("Entitlement §14.8 failedCheckKeepsUnlockedCache", failedCheckKeepsUnlockedCache)
    TestHarness.run("Entitlement §14.8 successfulCheckWithoutPurchaseDowngrades", successfulCheckWithoutPurchaseDowngrades)
    TestHarness.run("Entitlement §14.2 purchaseOrLegacyUnlocks", purchaseOrLegacyUnlocks)
    TestHarness.run("Entitlement §14.2 unknownCacheIsTrial", unknownCacheIsTrial)
  }

  private static func startedTrial() -> TrialGate {
    var gate = TrialGate()

    check(gate.start(entitlement: .trial, origin: .app, at: t0) == .trial, "app start in trial runs a trial")
    check(gate.isTrialActive, "trial active after start")

    return gate
  }

  static func keepsRunningJustBeforeLimit() {
    var gate = startedTrial()

    check(gate.evaluate(at: t0 + 119.9) == nil, "119.9s keeps running")
    check(gate.isTrialActive, "still active")
  }

  static func stopsAtLimit() {
    var gate = startedTrial()

    check(gate.evaluate(at: t0 + 120) == .trialLimit, "120s stops with trialLimit")
    check(!gate.isTrialActive, "inactive after limit")
  }

  static func enteringBackgroundStops() {
    var gate = startedTrial()

    check(gate.handle(.enterBackground, at: t0 + 5) == .trialBackground, "background stops with trialBackground")
    check(!gate.isTrialActive, "inactive after background")
  }

  // 제어 센터·알림 센터 (willResignActive만 오는 경우)
  static func resignActiveAloneKeepsRunning() {
    var gate = startedTrial()

    check(gate.handle(.resignActive, at: t0 + 5) == nil, "resign active keeps running")
    check(gate.handle(.becomeActive, at: t0 + 8) == nil, "become active keeps running")
    check(gate.evaluate(at: t0 + 60) == nil, "still within limit")
    check(gate.isTrialActive, "still active")
    check(gate.evaluate(at: t0 + 120) == .trialLimit, "limit still applies")
  }

  static func unlockMidTrialReleasesLimits() {
    var gate = startedTrial()

    gate.updateEntitlement(.unlocked)

    check(!gate.isTrialActive, "trial released")
    check(gate.evaluate(at: t0 + 500) == nil, "no limit after unlock")
    check(gate.handle(.enterBackground, at: t0 + 501) == nil, "no background stop after unlock")
    check(gate.remaining(at: t0 + 10) == nil, "no remaining time after unlock")
  }

  static func externalStartInTrialIsRejected() {
    var gate = TrialGate()

    check(gate.start(entitlement: .trial, origin: .external, at: t0) == .rejected, "external start in trial rejected")
    check(!gate.isTrialActive, "rejected start does not arm the trial")
    check(gate.evaluate(at: t0 + 200) == nil, "nothing to stop")
  }

  static func unlockedStartIsUnlimited() {
    for origin in [TrialGate.StartOrigin.app, .external] {
      var gate = TrialGate()

      check(gate.start(entitlement: .unlocked, origin: origin, at: t0) == .unlimited, "\(origin) unlocked start is unlimited")
      check(!gate.isTrialActive, "no trial when unlocked")
      check(gate.evaluate(at: t0 + 10_000) == nil, "no limit when unlocked")
      check(gate.handle(.enterBackground, at: t0 + 10_001) == nil, "no background stop when unlocked")
    }
  }

  // 체험은 횟수 제한이 없다
  static func restartGivesFresh120Seconds() {
    var gate = startedTrial()

    check(gate.evaluate(at: t0 + 120) == .trialLimit, "first run hits the limit")
    check(gate.start(entitlement: .trial, origin: .app, at: t0 + 130) == .trial, "restart runs another trial")
    check(gate.evaluate(at: t0 + 249.9) == nil, "fresh 120s after restart")
    check(gate.evaluate(at: t0 + 250) == .trialLimit, "second limit")

    var stopped = startedTrial()

    stopped.reset()
    check(!stopped.isTrialActive, "reset clears the trial")
    check(stopped.handle(.enterBackground, at: t0 + 1) == nil, "no stop after reset")
  }

  static func remainingCountsDown() {
    let gate = startedTrial()

    check(gate.remaining(at: t0) == 120, "120s at start")
    check(gate.remaining(at: t0 + 30) == 90, "90s after 30s")
    check(gate.remaining(at: t0 + 500) == 0, "never negative")
  }

  static func stopReasonReportedOnce() {
    var gate = startedTrial()

    check(gate.evaluate(at: t0 + 121) == .trialLimit, "limit once")
    check(gate.evaluate(at: t0 + 122) == nil, "not again")
    check(gate.handle(.enterBackground, at: t0 + 123) == nil, "no background stop after limit")
  }

  // §14.2 캐시 갱신
  static func failedCheckKeepsUnlockedCache() {
    check(EntitlementResolver.resolve(cached: .unlocked, hasPurchase: false, legacyCheck: nil) == .unlocked, "failed check keeps unlocked")
    check(EntitlementResolver.resolve(cached: .trial, hasPurchase: false, legacyCheck: nil) == .trial, "failed check keeps trial")
  }

  static func successfulCheckWithoutPurchaseDowngrades() {
    check(EntitlementResolver.resolve(cached: .unlocked, hasPurchase: false, legacyCheck: false) == .trial, "refund reflected")
  }

  static func purchaseOrLegacyUnlocks() {
    check(EntitlementResolver.resolve(cached: .trial, hasPurchase: true, legacyCheck: nil) == .unlocked, "purchase unlocks even if app transaction failed")
    check(EntitlementResolver.resolve(cached: .trial, hasPurchase: true, legacyCheck: false) == .unlocked, "purchase unlocks")
    check(EntitlementResolver.resolve(cached: .trial, hasPurchase: false, legacyCheck: true) == .unlocked, "legacy unlocks")
  }

  static func unknownCacheIsTrial() {
    check(Entitlement(rawOrDefault: nil) == .trial, "missing cache → trial")
    check(Entitlement(rawOrDefault: "bogus") == .trial, "unknown cache → trial")
    check(Entitlement(rawOrDefault: "unlocked") == .unlocked, "unlocked cache")
  }
}
