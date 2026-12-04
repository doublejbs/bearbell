export enum RunningChangeSource {
  App = 'app',
  LiveActivity = 'liveActivity',
  Notification = 'notification',
  Restore = 'restore',
  // 체험 120초가 지나 네이티브가 끈 경우 (docs/Spec.md §14.3)
  TrialLimit = 'trialLimit',
  // 체험 중 앱이 백그라운드로 가 네이티브가 끈 경우 (docs/Spec.md §14.3)
  TrialBackground = 'trialBackground',
}
