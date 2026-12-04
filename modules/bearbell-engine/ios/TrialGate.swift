import Foundation

/// Free-trial limits for one engine run (docs/Spec.md §14.3): while `Trial`, a run lasts at most
/// `limit` seconds and stops when the app enters the background (not on resign active alone).
///
/// Pure and deterministic: the caller injects monotonic time (`ProcessInfo.systemUptime`) and app
/// lifecycle events, and acts on the returned stop reasons (Spec §14.8).
struct TrialGate {
  static let limit: TimeInterval = 120

  /// Where a start request came from. Out-of-app starts (Live Activity `bearbell-start`) are `.external`.
  enum StartOrigin: Sendable {
    case app
    case external
  }

  enum StartDecision: Equatable, Sendable {
    /// Unlocked: run with no limits.
    case unlimited
    /// Trial: run with the 120 s and background limits.
    case trial
    /// Trial started from outside the app: do not run.
    case rejected
  }

  enum LifecycleEvent: Sendable {
    /// `willResignActive` (Control Center, Notification Center): never stops the trial.
    case resignActive
    case becomeActive
    /// `didEnterBackground` (lock, home, app switch).
    case enterBackground
  }

  /// Raw values match `RunningChangeSource` / the JS enum.
  enum StopReason: String, Sendable {
    case trialLimit
    case trialBackground
  }

  /// Uptime the current trial run started at; nil when no trial run is active.
  private(set) var trialStartedAt: TimeInterval?

  var isTrialActive: Bool {
    trialStartedAt != nil
  }

  /// Decides how a start request runs and arms the trial for `.trial`.
  /// The caller only calls this for an actual off → on transition.
  mutating func start(entitlement: Entitlement, origin: StartOrigin, at now: TimeInterval) -> StartDecision {
    switch entitlement {
    case .unlocked:
      trialStartedAt = nil

      return .unlimited
    case .trial:
      guard origin == .app else {
        return .rejected
      }

      trialStartedAt = now

      return .trial
    }
  }

  /// Seconds left in the active trial run (never negative), or nil when no trial run is active.
  func remaining(at now: TimeInterval) -> TimeInterval? {
    guard let startedAt = trialStartedAt else {
      return nil
    }

    return max(0, Self.limit - (now - startedAt))
  }

  /// Returns `.trialLimit` once the run has lasted `limit` seconds, ending the trial run.
  mutating func evaluate(at now: TimeInterval) -> StopReason? {
    guard let remaining = remaining(at: now), remaining <= 0 else {
      return nil
    }

    trialStartedAt = nil

    return .trialLimit
  }

  /// Returns `.trialBackground` when a trial run enters the background, ending the trial run.
  /// The limit is checked first so an overdue run reports `.trialLimit`.
  mutating func handle(_ event: LifecycleEvent, at now: TimeInterval) -> StopReason? {
    if let reason = evaluate(at: now) {
      return reason
    }

    guard event == .enterBackground, isTrialActive else {
      return nil
    }

    trialStartedAt = nil

    return .trialBackground
  }

  /// Unlocking mid-trial releases both limits and the run keeps going (Spec §14.3). A downgrade
  /// does not limit a run already in progress; the next start applies the trial.
  mutating func updateEntitlement(_ entitlement: Entitlement) {
    if entitlement == .unlocked {
      trialStartedAt = nil
    }
  }

  /// The engine stopped for any other reason.
  mutating func reset() {
    trialStartedAt = nil
  }
}
