package expo.modules.bearbellengine

import android.app.Activity
import android.content.Context
import android.os.Handler
import android.os.Looper
import android.util.Log
import com.android.billingclient.api.AcknowledgePurchaseParams
import com.android.billingclient.api.BillingClient
import com.android.billingclient.api.BillingClient.BillingResponseCode
import com.android.billingclient.api.BillingClient.ProductType
import com.android.billingclient.api.BillingClientStateListener
import com.android.billingclient.api.BillingFlowParams
import com.android.billingclient.api.BillingResult
import com.android.billingclient.api.PendingPurchasesParams
import com.android.billingclient.api.ProductDetails
import com.android.billingclient.api.Purchase
import com.android.billingclient.api.PurchasesUpdatedListener
import com.android.billingclient.api.QueryProductDetailsParams
import com.android.billingclient.api.QueryPurchasesParams
import java.lang.ref.WeakReference

/**
 * 평생 이용권(Play 일회성 상품 `unlock`)과 이용 상태 캐시 (Spec §14.1·§14.2).
 *
 * - 캐시: SharedPreferences `bearbell_engine` 키 `entitlement`. 오프라인이어도 캐시가 `unlocked`면 바로 동작
 * - 스토어 확인이 실패하면 캐시를 내리지 않는다 — 판정은 [EntitlementDecision]
 * - Android는 첫 출시부터 무료라 기존 구매자 판정이 없다
 *
 * 상태(Billing 연결·대기 콜백)는 메인 스레드에서만 다룬다. Billing 콜백은 메인으로 옮겨 처리한다.
 *
 * 모든 콜백(곧 JS Promise)은 정확히 한 번 불린다 — 조회는 [QUERY_TIMEOUT_MILLIS]·연결 끊김에서,
 * 구매는 [PURCHASE_TIMEOUT_MILLIS]·연결 끊김·구매를 띄운 액티비티 종료에서 실패로 끝낸다.
 */
internal object UnlockStore {
  private const val TAG = "BearbellUnlock"
  private const val PREFS_FILE = "bearbell_engine"
  private const val KEY_ENTITLEMENT = "entitlement"
  private const val PRODUCT_ID = "unlock"

  // 연결 콜백이 오지 않아도 JS Promise 가 매달리지 않게 한다
  private const val CONNECT_TIMEOUT_MILLIS = 15_000L

  // 구매 내역·상품 조회 응답이 오지 않을 때 실패(캐시 값·null)로 끝낸다
  private const val QUERY_TIMEOUT_MILLIS = 30_000L

  // 구매 시트는 사용자가 결제 수단을 고르는 동안 오래 떠 있을 수 있어 넉넉히 둔다
  private const val PURCHASE_TIMEOUT_MILLIS = 10 * 60_000L

  private val mainHandler by lazy { Handler(Looper.getMainLooper()) }
  private val cacheLock = Any()

  @Volatile
  private var cached: Entitlement? = null

  /** 이용 상태가 실제로 바뀔 때만 메인 스레드에서 호출된다. 모듈이 `onEntitlementChange`로 보낸다. */
  @Volatile
  var onEntitlementChange: ((Entitlement) -> Unit)? = null

  private var billingClient: BillingClient? = null
  private var isConnecting = false
  private val connectionWaiters = mutableListOf<(BillingClient?) -> Unit>()
  private val pendingRequests = mutableSetOf<PendingRequest<*>>()
  private var purchaseCallback: ((PurchaseResult) -> Unit)? = null
  private var purchaseActivity: WeakReference<Activity>? = null
  private lateinit var appContext: Context

  // 구매로 잠금 해제될 때마다 올린다 — 그 전에 시작한 조회의 낡은 결과로 trial 로 내리지 않게 한다
  private var unlockGeneration = 0

  // 연결 중인 클라이언트를 버리고 다음 호출 때 새로 만든다 — 늦게 오는 연결 콜백은 클라이언트가 달라 무시된다
  private val connectTimeout = Runnable {
    Log.w(TAG, "billing connection timed out")

    val client = billingClient

    billingClient = null
    isConnecting = false

    try {
      client?.endConnection()
    } catch (e: Exception) {
      Log.w(TAG, "endConnection threw", e)
    }

    flushWaiters(null)
  }

  private val purchaseTimeout = Runnable {
    Log.w(TAG, "purchase timed out")
    finishPurchase(PurchaseResult.FAILED)
  }

  private val purchasesListener = PurchasesUpdatedListener { result, purchases ->
    runOnMain { handlePurchasesUpdated(result, purchases.orEmpty()) }
  }

  /** 캐시된 이용 상태 (동기). 처음 부를 때 디스크에서 읽는다. */
  fun current(context: Context): Entitlement {
    cached?.let { return it }

    synchronized(cacheLock) {
      cached?.let { return it }

      val prefs = context.applicationContext.getSharedPreferences(PREFS_FILE, Context.MODE_PRIVATE)
      val value = Entitlement.from(prefs.getString(KEY_ENTITLEMENT, null))

      cached = value

      return value
    }
  }

  /** 스토어와 다시 확인해 캐시를 갱신하고 결과를 돌려준다. 실패하면 캐시 값을 돌려준다. */
  fun refresh(context: Context, callback: (Entitlement) -> Unit) {
    withClient(context) { client ->
      if (client == null) {
        callback(current(context))

        return@withClient
      }

      queryAndApply(client) { _ -> callback(current(context)) }
    }
  }

  /** 현지 통화 가격 문자열. 못 불러오면 null. */
  fun loadDisplayPrice(context: Context, callback: (String?) -> Unit) {
    withClient(context) { client ->
      if (client == null) {
        callback(null)

        return@withClient
      }

      queryProductDetails(client) { details ->
        callback(details?.oneTimePurchaseOfferDetails?.formattedPrice)
      }
    }
  }

  /** 구매 시트를 띄우고 결과가 오면 [callback]을 부른다. 이미 진행 중이면 바로 failed. */
  fun purchase(context: Context, activity: Activity, callback: (PurchaseResult) -> Unit) {
    runOnMain {
      if (purchaseCallback != null) {
        callback(PurchaseResult.FAILED)

        return@runOnMain
      }

      purchaseCallback = callback
      purchaseActivity = WeakReference(activity)
      mainHandler.postDelayed(purchaseTimeout, PURCHASE_TIMEOUT_MILLIS)

      withClient(context) { client ->
        if (client == null) {
          finishPurchase(PurchaseResult.FAILED)

          return@withClient
        }

        queryProductDetails(client) { details ->
          if (details == null) {
            finishPurchase(PurchaseResult.FAILED)

            return@queryProductDetails
          }

          launchBillingFlow(client, activity, details)
        }
      }
    }
  }

  /** 구매 시트를 띄운 액티비티가 사라지면(구성 변경 제외) 결과가 오지 않을 수 있으므로 실패로 끝낸다. 메인 스레드. */
  fun onActivityDestroyed(activity: Activity) {
    if (purchaseActivity?.get() !== activity || activity.isChangingConfigurations) {
      return
    }

    Log.w(TAG, "purchase activity destroyed")
    finishPurchase(PurchaseResult.FAILED)
  }

  private fun launchBillingFlow(client: BillingClient, activity: Activity, details: ProductDetails) {
    if (activity.isFinishing || activity.isDestroyed) {
      finishPurchase(PurchaseResult.FAILED)

      return
    }

    val productParams = BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(details)

    // 빈 offerToken 은 예외라 있을 때만 넣는다 (Billing 8+)
    details.oneTimePurchaseOfferDetails?.offerToken?.takeIf { it.isNotEmpty() }?.let {
      productParams.setOfferToken(it)
    }

    val flowParams = BillingFlowParams.newBuilder()
      .setProductDetailsParamsList(listOf(productParams.build()))
      .build()
    val result = try {
      client.launchBillingFlow(activity, flowParams)
    } catch (e: Exception) {
      Log.w(TAG, "launchBillingFlow failed", e)
      finishPurchase(PurchaseResult.FAILED)

      return
    }

    // OK 면 결과는 PurchasesUpdatedListener 로 온다
    when (result.responseCode) {
      BillingResponseCode.OK -> Unit
      BillingResponseCode.ITEM_ALREADY_OWNED -> resolveAlreadyOwned(client)
      BillingResponseCode.USER_CANCELED -> finishPurchase(PurchaseResult.CANCELLED)
      else -> {
        Log.w(TAG, "launchBillingFlow: ${result.responseCode} ${result.debugMessage}")
        finishPurchase(PurchaseResult.FAILED)
      }
    }
  }

  private fun handlePurchasesUpdated(result: BillingResult, purchases: List<Purchase>) {
    val unlockPurchases = purchases.filter { it.products.contains(PRODUCT_ID) }

    // 대기 결제가 나중에 승인되는 등 진행 중인 구매 요청이 없어도 반영·승인한다
    acknowledgeIfNeeded(unlockPurchases)

    val states = unlockPurchases.map { it.toUnlockState() }

    if (result.responseCode == BillingResponseCode.OK && states.contains(UnlockPurchaseState.PURCHASED)) {
      unlockGeneration += 1
      setEntitlement(Entitlement.UNLOCKED)
    }

    if (purchaseCallback == null) {
      return
    }

    if (result.responseCode == BillingResponseCode.ITEM_ALREADY_OWNED) {
      val client = billingClient

      if (client == null) {
        finishPurchase(PurchaseResult.FAILED)
      } else {
        resolveAlreadyOwned(client)
      }

      return
    }

    val outcome = when (result.responseCode) {
      BillingResponseCode.OK -> BillingOutcome.OK
      BillingResponseCode.USER_CANCELED -> BillingOutcome.USER_CANCELED
      else -> BillingOutcome.ERROR
    }

    if (outcome == BillingOutcome.ERROR) {
      Log.w(TAG, "purchase failed: ${result.responseCode} ${result.debugMessage}")
    }

    finishPurchase(EntitlementDecision.purchaseResult(outcome, states))
  }

  // 이미 가진 상품 — 재조회해서 PURCHASED 면 구매 완료로 본다(대기 결제면 pending)
  private fun resolveAlreadyOwned(client: BillingClient) {
    queryAndApply(client) { query ->
      val result = when (query) {
        is StoreQuery.Failed -> PurchaseResult.FAILED
        is StoreQuery.Succeeded -> EntitlementDecision.purchaseResult(BillingOutcome.OK, query.states)
      }

      finishPurchase(result)
    }
  }

  private fun finishPurchase(result: PurchaseResult) {
    val callback = purchaseCallback ?: return

    purchaseCallback = null
    purchaseActivity = null
    mainHandler.removeCallbacks(purchaseTimeout)
    callback(result)
  }

  /**
   * 구매 내역을 조회해 승인·캐시 갱신까지 하고, 조회 결과를 메인 스레드에서 정확히 한 번 넘긴다.
   * 시간 초과·연결 끊김이면 [StoreQuery.Failed]. 늦게 온 결과도 캐시에는 반영한다(낡은 trial 은 세대 비교로 무시).
   */
  private fun queryAndApply(client: BillingClient, callback: (StoreQuery) -> Unit) {
    val params = QueryPurchasesParams.newBuilder().setProductType(ProductType.INAPP).build()
    val generation = unlockGeneration
    val request = PendingRequest<StoreQuery>(StoreQuery.Failed, callback)

    try {
      client.queryPurchasesAsync(params) { result, purchases ->
        runOnMain {
          val query = if (result.responseCode == BillingResponseCode.OK) {
            val unlockPurchases = purchases.filter { it.products.contains(PRODUCT_ID) }

            acknowledgeIfNeeded(unlockPurchases)
            StoreQuery.Succeeded(unlockPurchases.map { it.toUnlockState() })
          } else {
            Log.w(TAG, "queryPurchases failed: ${result.responseCode} ${result.debugMessage}")
            StoreQuery.Failed
          }

          setEntitlement(EntitlementDecision.resolveRefresh(current(appContext), query, generation, unlockGeneration))
          request.finish(query)
        }
      }
    } catch (e: Exception) {
      Log.w(TAG, "queryPurchasesAsync threw", e)
      request.fail()
    }
  }

  private fun queryProductDetails(client: BillingClient, callback: (ProductDetails?) -> Unit) {
    val product = QueryProductDetailsParams.Product.newBuilder()
      .setProductId(PRODUCT_ID)
      .setProductType(ProductType.INAPP)
      .build()
    val params = QueryProductDetailsParams.newBuilder().setProductList(listOf(product)).build()
    val request = PendingRequest<ProductDetails?>(null, callback)

    try {
      client.queryProductDetailsAsync(params) { result, queryResult ->
        runOnMain {
          val details = if (result.responseCode == BillingResponseCode.OK) {
            queryResult.productDetailsList.firstOrNull { it.productId == PRODUCT_ID }
          } else {
            Log.w(TAG, "queryProductDetails failed: ${result.responseCode} ${result.debugMessage}")
            null
          }

          request.finish(details)
        }
      }
    } catch (e: Exception) {
      Log.w(TAG, "queryProductDetailsAsync threw", e)
      request.fail()
    }
  }

  // 3일 안에 승인하지 않으면 자동 환불된다 (Spec §14.2). 실패해도 다음 조회 때 다시 시도된다
  private fun acknowledgeIfNeeded(purchases: List<Purchase>) {
    val client = billingClient ?: return

    for (purchase in purchases) {
      if (purchase.purchaseState != Purchase.PurchaseState.PURCHASED || purchase.isAcknowledged) {
        continue
      }

      val params = AcknowledgePurchaseParams.newBuilder().setPurchaseToken(purchase.purchaseToken).build()

      try {
        client.acknowledgePurchase(params) { result ->
          if (result.responseCode != BillingResponseCode.OK) {
            Log.w(TAG, "acknowledgePurchase failed: ${result.responseCode} ${result.debugMessage}")
          }
        }
      } catch (e: Exception) {
        Log.w(TAG, "acknowledgePurchase threw", e)
      }
    }
  }

  private fun setEntitlement(value: Entitlement) {
    synchronized(cacheLock) {
      if (cached == value) {
        return
      }

      cached = value
      appContext.getSharedPreferences(PREFS_FILE, Context.MODE_PRIVATE)
        .edit()
        .putString(KEY_ENTITLEMENT, value.raw)
        .apply()
    }

    TrialSession.onEntitlementChanged(value)
    onEntitlementChange?.invoke(value)
  }

  /** 준비된 BillingClient 로 [block]을 메인 스레드에서 실행한다. 연결에 실패하면 null. */
  private fun withClient(context: Context, block: (BillingClient?) -> Unit) {
    runOnMain {
      if (!::appContext.isInitialized) {
        appContext = context.applicationContext
      }

      // 캐시를 먼저 읽어 둬야 조회 결과와 비교할 수 있다
      current(appContext)

      val client = billingClient ?: try {
        BillingClient.newBuilder(appContext)
          .setListener(purchasesListener)
          .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
          .build()
          .also { billingClient = it }
      } catch (e: Exception) {
        Log.w(TAG, "failed to create billing client", e)
        block(null)

        return@runOnMain
      }

      if (client.isReady) {
        block(client)

        return@runOnMain
      }

      connectionWaiters.add(block)

      if (isConnecting) {
        return@runOnMain
      }

      isConnecting = true
      mainHandler.postDelayed(connectTimeout, CONNECT_TIMEOUT_MILLIS)

      try {
        client.startConnection(object : BillingClientStateListener {
          override fun onBillingSetupFinished(result: BillingResult) {
            runOnMain {
              // 시간 초과로 버린 클라이언트의 늦은 콜백
              if (client !== billingClient) {
                return@runOnMain
              }

              mainHandler.removeCallbacks(connectTimeout)
              isConnecting = false

              if (result.responseCode == BillingResponseCode.OK) {
                flushWaiters(client)
              } else {
                Log.w(TAG, "billing setup failed: ${result.responseCode} ${result.debugMessage}")
                flushWaiters(null)
              }
            }
          }

          // 진행 중인 조회·구매는 응답이 오지 않으므로 실패로 끝내고, 다음 호출 때 다시 연결한다
          override fun onBillingServiceDisconnected() {
            runOnMain {
              if (client !== billingClient) {
                return@runOnMain
              }

              Log.w(TAG, "billing service disconnected")
              mainHandler.removeCallbacks(connectTimeout)
              isConnecting = false
              flushWaiters(null)
              pendingRequests.toList().forEach { it.fail() }
              finishPurchase(PurchaseResult.FAILED)
            }
          }
        })
      } catch (e: Exception) {
        Log.w(TAG, "startConnection threw", e)
        mainHandler.removeCallbacks(connectTimeout)
        isConnecting = false
        flushWaiters(null)
      }
    }
  }

  private fun flushWaiters(client: BillingClient?) {
    val waiters = connectionWaiters.toList()

    connectionWaiters.clear()
    waiters.forEach { it(client) }
  }

  /**
   * 응답이 오지 않을 수 있는 Billing 비동기 호출 하나. [finish]·[fail]·시간 초과 중 처음 것만 [callback]을 부른다.
   * 메인 스레드에서만 만들고 다룬다.
   */
  private class PendingRequest<T>(private val fallback: T, private val callback: (T) -> Unit) {
    private var isDone = false
    private val timeout = Runnable { fail() }

    init {
      pendingRequests.add(this)
      mainHandler.postDelayed(timeout, QUERY_TIMEOUT_MILLIS)
    }

    fun finish(value: T) {
      if (isDone) {
        return
      }

      isDone = true
      mainHandler.removeCallbacks(timeout)
      pendingRequests.remove(this)
      callback(value)
    }

    fun fail() = finish(fallback)
  }

  private fun runOnMain(block: () -> Unit) {
    if (Looper.myLooper() == Looper.getMainLooper()) {
      block()
    } else {
      mainHandler.post(block)
    }
  }

  private fun Purchase.toUnlockState(): UnlockPurchaseState {
    return when (purchaseState) {
      Purchase.PurchaseState.PURCHASED -> UnlockPurchaseState.PURCHASED
      Purchase.PurchaseState.PENDING -> UnlockPurchaseState.PENDING
      else -> UnlockPurchaseState.OTHER
    }
  }
}
