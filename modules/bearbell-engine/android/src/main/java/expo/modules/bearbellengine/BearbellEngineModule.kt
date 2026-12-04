package expo.modules.bearbellengine

import android.app.Activity
import android.app.Application
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleOwner
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class BearbellEngineModule : Module() {
  private var runningListener: ((Boolean, RunningChangeSource) -> Unit)? = null
  private var entitlementListener: ((Entitlement) -> Unit)? = null
  // 메인 스레드에서만 다룬다 ([ensureLifecycleCallbacks])
  private var registeredApplication: Application? = null
  private val mainHandler by lazy { Handler(Looper.getMainLooper()) }

  /**
   * 체험 백그라운드 정지용 (Spec §14.3). Expo `OnActivityEntersBackground`는 onPause 라서
   * Play 구매 시트(반투명 액티비티)·권한 창에도 불린다 — 실제로 화면에서 사라지는 onStop 만 본다.
   * Play 구매 액티비티 등 다른 액티비티는 무시하고 RN 호스트 액티비티만 본다.
   */
  private val activityCallbacks = object : Application.ActivityLifecycleCallbacks {
    override fun onActivityStarted(activity: Activity) {
      if (isHostActivity(activity)) {
        TrialSession.onHostVisible()
      }
    }

    override fun onActivityStopped(activity: Activity) {
      // 회전 등 구성 변경으로 재생성될 때는 화면을 떠난 것이 아니다
      if (isHostActivity(activity) && !activity.isChangingConfigurations) {
        TrialSession.onHostHidden()
      }
    }

    override fun onActivityCreated(activity: Activity, savedInstanceState: Bundle?) = Unit

    override fun onActivityResumed(activity: Activity) = Unit

    override fun onActivityPaused(activity: Activity) = Unit

    override fun onActivitySaveInstanceState(activity: Activity, outState: Bundle) = Unit

    // 구매 시트를 띄운 액티비티가 사라지면 구매 Promise 가 매달리지 않게 한다
    override fun onActivityDestroyed(activity: Activity) {
      UnlockStore.onActivityDestroyed(activity)
    }
  }

  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("BearbellEngine")

    Events(RUNNING_CHANGE_EVENT, ENTITLEMENT_CHANGE_EVENT)

    OnCreate {
      // reactContext 가 아직 없으면 건너뛴다 — 모듈 생성 자체가 실패하면 안 되고, 서비스 onCreate 에서도 불러온다
      val reactContext = appContext.reactContext

      if (!EngineState.isSensitivityLoaded && reactContext != null) {
        EngineState.sensitivity = SensitivityStore.load(reactContext)
        EngineState.isSensitivityLoaded = true
      }

      val listener: (Boolean, RunningChangeSource) -> Unit = { isRunning, source ->
        sendRunningChange(isRunning, source)
      }

      runningListener = listener
      EngineState.onRunningChange = listener

      val onEntitlement: (Entitlement) -> Unit = { entitlement -> sendEntitlementChange(entitlement) }

      entitlementListener = onEntitlement
      UnlockStore.onEntitlementChange = onEntitlement

      ensureLifecycleCallbacks(reactContext?.applicationContext as? Application)

      // 앱 실행 때마다 스토어와 다시 확인한다 — 실패하면 캐시 유지 (Spec §14.2)
      if (reactContext != null) {
        UnlockStore.refresh(reactContext) { }
      }
    }

    // 구독 시작 시 현재 이용 상태를 1회 보낸다 (Spec §14.4)
    OnStartObserving(ENTITLEMENT_CHANGE_EVENT) {
      sendEntitlementChange(UnlockStore.current(context))
    }

    // 액티비티 콜백 등록 전에 이미 보이던 경우도 onResume 에서 보이는 것으로 맞춘다.
    // OnCreate 때 reactContext 가 없었다면 여기서 콜백을 등록한다
    OnActivityEntersForeground {
      ensureLifecycleCallbacks(appContext.currentActivity?.application)
      runOnMain { TrialSession.onHostVisible() }
    }

    // 마운트 시 엔진을 끄지 않으므로 JS가 구독을 시작하면 현재 상태를 1회 알려 준다 (Spec §1.6, §2.0)
    OnStartObserving(RUNNING_CHANGE_EVENT) {
      sendRunningChange(EngineState.isRunning, RunningChangeSource.RESTORE)
    }

    OnDestroy {
      // 다른 인스턴스(리로드 등)가 등록한 리스너는 건드리지 않는다
      if (EngineState.onRunningChange === runningListener) {
        EngineState.onRunningChange = null
      }

      runningListener = null

      if (UnlockStore.onEntitlementChange === entitlementListener) {
        UnlockStore.onEntitlementChange = null
      }

      entitlementListener = null

      runOnMain {
        registeredApplication?.unregisterActivityLifecycleCallbacks(activityCallbacks)
        registeredApplication = null
      }
    }

    // 이미 실행 중이면 서비스 onStartCommand가 멱등하게 처리하고 감도만 갱신된다
    AsyncFunction("start") { sensitivity: String ->
      val intent = serviceIntent()

      // 백그라운드 정지(Spec §14.3)가 콜백 없이 빠지지 않게 체험 시작 전에 등록을 보장한다
      ensureLifecycleCallbacks(context.applicationContext as? Application)

      EngineState.sensitivity = ShakeSensitivity.from(sensitivity)
      SensitivityStore.save(context, EngineState.sensitivity)

      EngineState.isStartRequested = true

      try {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
          context.startForegroundService(intent)
        } else {
          context.startService(intent)
        }
      } catch (e: Exception) {
        EngineState.isStartRequested = false

        throw e
      }

      Unit
    }

    // 실행 중이 아니면 아무것도 하지 않는다 (정지하려고 서비스를 새로 띄우지 않음)
    AsyncFunction("stop") {
      if (!EngineState.isRunning && !EngineState.isStartRequested) {
        // 앱에서 끄면 꺼짐 알림도 남기지 않는다 (Spec §4.1.1)
        BearbellService.cancelOffNotification(context)

        return@AsyncFunction Unit
      }

      val intent = serviceIntent().setAction(BearbellService.ACTION_STOP)

      try {
        context.startService(intent)
      } catch (e: IllegalStateException) {
        // 앱이 백그라운드라 startService가 거부되면 stopService로 대체
        context.stopService(serviceIntent())
      }

      Unit
    }

    Function("setSensitivity") { sensitivity: String ->
      EngineState.sensitivity = ShakeSensitivity.from(sensitivity)
      SensitivityStore.save(context, EngineState.sensitivity)
    }

    // 곰 탭은 고정 세기의 타격 하나 (Spec §3.4)
    Function("ringOnce") {
      BellAudioOutput.strike(RING_ONCE_LOUDNESS, RING_ONCE_BRIGHTNESS)
    }

    // 첫 렌더 깜빡임 방지용 동기 조회 (Spec §14.4)
    Function("getEntitlement") {
      UnlockStore.current(context).raw
    }

    AsyncFunction("refreshEntitlement") { promise: Promise ->
      UnlockStore.refresh(context) { entitlement -> promise.resolve(entitlement.raw) }
    }

    AsyncFunction("getUnlockProduct") { promise: Promise ->
      UnlockStore.loadDisplayPrice(context) { displayPrice ->
        val product: Map<String, Any?>? = displayPrice?.let { mapOf("displayPrice" to it) }

        promise.resolve(product)
      }
    }

    AsyncFunction("purchaseUnlock") { promise: Promise ->
      val activity = appContext.currentActivity

      if (activity == null) {
        promise.resolve(PurchaseResult.FAILED.raw)

        return@AsyncFunction
      }

      UnlockStore.purchase(context, activity) { result -> promise.resolve(result.raw) }
    }

    // Android 는 재조회가 곧 복원이다 (Spec §14.4)
    AsyncFunction("restorePurchases") { promise: Promise ->
      UnlockStore.refresh(context) { entitlement -> promise.resolve(entitlement.raw) }
    }
  }

  private fun isHostActivity(activity: Activity): Boolean = activity === appContext.currentActivity

  /**
   * 액티비티 콜백을 한 번만 등록한다 (OnCreate·OnActivityEntersForeground·start 에서 부름).
   * 늦게 등록되면 지나간 onStart/onStop 을 못 받았으므로 지금 호스트 액티비티 상태로 보임 여부를 맞춘다.
   */
  private fun ensureLifecycleCallbacks(application: Application?) {
    if (application == null) {
      return
    }

    runOnMain {
      if (registeredApplication != null) {
        return@runOnMain
      }

      application.registerActivityLifecycleCallbacks(activityCallbacks)
      registeredApplication = application

      if (isHostStarted()) {
        TrialSession.onHostVisible()
      } else {
        TrialSession.onHostHidden()
      }
    }
  }

  // 호스트 액티비티가 onStart~onStop 사이인지. 액티비티가 아직 없으면 보이지 않는 것으로 본다
  private fun isHostStarted(): Boolean {
    val activity = appContext.currentActivity ?: return false

    if (activity.isFinishing || activity.isDestroyed) {
      return false
    }

    val owner = activity as? LifecycleOwner ?: return true

    return owner.lifecycle.currentState.isAtLeast(Lifecycle.State.STARTED)
  }

  private fun runOnMain(block: () -> Unit) {
    if (Looper.myLooper() == Looper.getMainLooper()) {
      block()
    } else {
      mainHandler.post(block)
    }
  }

  private fun sendEntitlementChange(entitlement: Entitlement) {
    sendEvent(ENTITLEMENT_CHANGE_EVENT, mapOf("entitlement" to entitlement.raw))
  }

  private fun sendRunningChange(isRunning: Boolean, source: RunningChangeSource) {
    val payload = mapOf(
      "isRunning" to isRunning,
      "source" to source.raw,
      "sensitivity" to EngineState.sensitivity.raw,
    )

    sendEvent(RUNNING_CHANGE_EVENT, payload)
  }

  private fun serviceIntent(): Intent = Intent(context, BearbellService::class.java)

  companion object {
    private const val RUNNING_CHANGE_EVENT = "onRunningChange"
    private const val ENTITLEMENT_CHANGE_EVENT = "onEntitlementChange"
    private const val RING_ONCE_LOUDNESS = 0.9
    private const val RING_ONCE_BRIGHTNESS = 0.85
  }
}
