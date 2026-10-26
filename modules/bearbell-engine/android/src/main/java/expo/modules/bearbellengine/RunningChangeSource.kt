package expo.modules.bearbellengine

/** Mirrors the JS `RunningChangeSource` enum (Spec §2.0, §14.4). */
enum class RunningChangeSource(val raw: String) {
  APP("app"),
  LIVE_ACTIVITY("liveActivity"),
  NOTIFICATION("notification"),
  RESTORE("restore"),

  // 체험 120초 경과 / 체험 중 앱이 백그라운드로 감 (Spec §14.3)
  TRIAL_LIMIT("trialLimit"),
  TRIAL_BACKGROUND("trialBackground"),
}
