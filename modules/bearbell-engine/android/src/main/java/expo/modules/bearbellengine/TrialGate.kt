package expo.modules.bearbellengine

/**
 * 체험(Trial) 정지 판정 — 순수 로직, iOS `TrialGate.swift`와 같은 규칙 (Spec §14.3).
 *
 * - 체험 실행은 한 번에 최대 [LIMIT_MILLIS] (단조 시계 [now], 밀리초)
 * - 앱이 백그라운드로 가면 즉시 정지
 * - `Unlocked`가 되면 타이머·백그라운드 정지를 해제
 * - 앱 밖(알림 `켜기`, Live Activity)에서의 시작은 `Trial`이면 거부
 *
 * 스레드 안전하지 않다 — Android에서는 메인 스레드에서만 다룬다([TrialSession]).
 */
internal class TrialGate(private val now: () -> Long) {
  var entitlement: Entitlement = Entitlement.TRIAL
    private set

  private var startedAtMillis: Long? = null

  /** 체험 실행 중이라 120초·백그라운드 정지가 걸려 있는지. */
  val isActive: Boolean
    get() = startedAtMillis != null

  /** 앱 화면(`app`)에서의 시작은 항상 허용, 앱 밖 시작은 `Unlocked`일 때만. */
  fun canStart(origin: RunningChangeSource): Boolean {
    return origin == RunningChangeSource.APP || entitlement == Entitlement.UNLOCKED
  }

  /** 엔진이 켜졌을 때. `Trial`이면 체험 창을 연다. 이미 열려 있으면(실행 중 감도 갱신) 그대로 둔다. */
  fun onEngineStarted() {
    if (entitlement != Entitlement.TRIAL || startedAtMillis != null) {
      return
    }

    startedAtMillis = now()
  }

  /** 엔진이 어떤 이유로든 꺼졌을 때. */
  fun onEngineStopped() {
    startedAtMillis = null
  }

  fun updateEntitlement(value: Entitlement) {
    entitlement = value

    // 체험 도중 구매 → 엔진은 그대로 두고 제한만 해제 (Spec §14.3)
    if (value == Entitlement.UNLOCKED) {
      startedAtMillis = null
    }
  }

  /** 남은 체험 시간(ms). 체험 중이 아니면 null. */
  fun remainingMillis(): Long? {
    val startedAt = startedAtMillis ?: return null

    return (LIMIT_MILLIS - (now() - startedAt)).coerceAtLeast(0L)
  }

  /** 120초가 지났으면 정지 사유를 돌려주고 체험 창을 닫는다. */
  fun check(): RunningChangeSource? {
    val remaining = remainingMillis() ?: return null

    if (remaining > 0L) {
      return null
    }

    startedAtMillis = null

    return RunningChangeSource.TRIAL_LIMIT
  }

  /** 앱이 백그라운드로 갔을 때(액티비티 onStop). 체험 중이면 정지 사유를 돌려준다. */
  fun onEnterBackground(): RunningChangeSource? {
    // 타이머가 늦어 이미 120초가 지났다면 한도 정지로 본다 (iOS 와 같음)
    check()?.let { return it }

    if (startedAtMillis == null) {
      return null
    }

    startedAtMillis = null

    return RunningChangeSource.TRIAL_BACKGROUND
  }

  companion object {
    // 한 번에 최대 120초 (Spec §14.3)
    const val LIMIT_MILLIS = 120_000L
  }
}
