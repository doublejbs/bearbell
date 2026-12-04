package expo.modules.bearbellengine

import android.os.Handler
import android.os.Looper
import android.os.SystemClock

/**
 * 체험 실행을 실제 엔진에 연결한다 — [TrialGate] + 120초 타이머 + 앱 백그라운드 정지 (Spec §14.3).
 *
 * 프로세스 전역이고 메인 스레드에서만 다룬다(서비스 생명주기·액티비티 콜백·[UnlockStore] 콜백 모두 메인).
 */
internal object TrialSession {
  // 시간은 단조 시계로 잰다 (JS 타이머 아님)
  private val gate = TrialGate { SystemClock.elapsedRealtime() }
  private val handler by lazy { Handler(Looper.getMainLooper()) }
  private val limitRunnable = Runnable { checkLimit() }
  private var stopper: ((RunningChangeSource) -> Unit)? = null

  /**
   * 앱 액티비티가 화면에 보이는지(onStart~onStop). 모듈이 액티비티 콜백으로 갱신한다.
   * 기본값 true — JS가 start를 부를 수 있으면 앱이 보이는 중이다.
   */
  var isHostVisible: Boolean = true
    private set

  /** 체험 실행 중(120초·백그라운드 정지가 걸려 있음)인지. */
  val isActive: Boolean
    get() = gate.isActive

  /** 앱 밖(알림 `켜기`)에서의 시작을 허용할지. `Trial`이면 거부 (Spec §14.3). */
  fun canStart(origin: RunningChangeSource, entitlement: Entitlement): Boolean {
    gate.updateEntitlement(entitlement)

    return gate.canStart(origin)
  }

  /**
   * 서비스가 켜짐 상태가 된 직후. `Trial`이면 체험 창을 열고 정지는 [stop]으로 요청한다.
   * 시작 요청과 서비스 기동 사이에 앱이 이미 백그라운드로 갔다면 바로 정지한다.
   */
  fun onEngineStarted(entitlement: Entitlement, stop: (RunningChangeSource) -> Unit) {
    gate.updateEntitlement(entitlement)
    gate.onEngineStarted()

    if (!gate.isActive) {
      return
    }

    stopper = stop

    if (!isHostVisible) {
      gate.onEnterBackground()?.let { requestStop(it) }

      return
    }

    scheduleLimit()
  }

  /** 서비스가 어떤 이유로든 꺼졌을 때. */
  fun onEngineStopped() {
    gate.onEngineStopped()
    handler.removeCallbacks(limitRunnable)
    stopper = null
  }

  fun onHostVisible() {
    isHostVisible = true
  }

  /** 앱 액티비티 onStop — 화면 잠금·홈·앱 전환. 체험 중이면 즉시 끈다. */
  fun onHostHidden() {
    isHostVisible = false

    gate.onEnterBackground()?.let { requestStop(it) }
  }

  /** 체험 도중 구매되면 엔진은 그대로 두고 타이머·백그라운드 정지만 해제한다. */
  fun onEntitlementChanged(entitlement: Entitlement) {
    gate.updateEntitlement(entitlement)

    if (!gate.isActive) {
      handler.removeCallbacks(limitRunnable)
      stopper = null
    }
  }

  private fun scheduleLimit() {
    val remaining = gate.remainingMillis() ?: return

    handler.removeCallbacks(limitRunnable)
    handler.postDelayed(limitRunnable, remaining)
  }

  // postDelayed 는 uptime 기준이라 기기 슬립 중에는 늦을 수 있다 — 판정은 항상 단조 시계로 다시 한다
  private fun checkLimit() {
    val source = gate.check()

    if (source != null) {
      requestStop(source)

      return
    }

    scheduleLimit()
  }

  private fun requestStop(source: RunningChangeSource) {
    handler.removeCallbacks(limitRunnable)

    val stop = stopper

    stopper = null
    stop?.invoke(source)
  }
}
