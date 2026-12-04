package expo.modules.bearbellengine

import org.junit.Assert.assertEquals
import org.junit.Test

/** Spec §14.2·§14.8 캐시 판정 — 스토어 확인 실패는 내리지 않고, 성공·구매 없음일 때만 trial. */
class EntitlementDecisionTest {
  @Test
  fun failedQueryKeepsUnlockedCache() {
    assertEquals(Entitlement.UNLOCKED, EntitlementDecision.resolve(Entitlement.UNLOCKED, StoreQuery.Failed))
  }

  @Test
  fun failedQueryKeepsTrialCache() {
    assertEquals(Entitlement.TRIAL, EntitlementDecision.resolve(Entitlement.TRIAL, StoreQuery.Failed))
  }

  @Test
  fun successfulQueryWithoutPurchaseDowngrades() {
    assertEquals(Entitlement.TRIAL, EntitlementDecision.resolve(Entitlement.UNLOCKED, StoreQuery.Succeeded(emptyList())))
  }

  @Test
  fun purchasedUnlocks() {
    val query = StoreQuery.Succeeded(listOf(UnlockPurchaseState.PURCHASED))

    assertEquals(Entitlement.UNLOCKED, EntitlementDecision.resolve(Entitlement.TRIAL, query))
  }

  @Test
  fun pendingStaysTrial() {
    val query = StoreQuery.Succeeded(listOf(UnlockPurchaseState.PENDING))

    assertEquals(Entitlement.TRIAL, EntitlementDecision.resolve(Entitlement.TRIAL, query))
    assertEquals(Entitlement.TRIAL, EntitlementDecision.resolve(Entitlement.UNLOCKED, query))
  }

  @Test
  fun purchasedWinsOverOtherStates() {
    val query = StoreQuery.Succeeded(listOf(UnlockPurchaseState.OTHER, UnlockPurchaseState.PENDING, UnlockPurchaseState.PURCHASED))

    assertEquals(Entitlement.UNLOCKED, EntitlementDecision.resolve(Entitlement.TRIAL, query))
  }

  @Test
  fun staleRefreshDoesNotDowngradeAfterPurchase() {
    // 구매 전에 시작한 조회가 구매 뒤에 "구매 없음"으로 돌아와도 unlocked 를 유지한다
    val query = StoreQuery.Succeeded(emptyList())

    assertEquals(Entitlement.UNLOCKED, EntitlementDecision.resolveRefresh(Entitlement.UNLOCKED, query, 0, 1))
  }

  @Test
  fun refreshDowngradesWhenNoPurchaseHappenedMeanwhile() {
    val query = StoreQuery.Succeeded(emptyList())

    assertEquals(Entitlement.TRIAL, EntitlementDecision.resolveRefresh(Entitlement.UNLOCKED, query, 1, 1))
  }

  @Test
  fun staleRefreshStillUnlocks() {
    val query = StoreQuery.Succeeded(listOf(UnlockPurchaseState.PURCHASED))

    assertEquals(Entitlement.UNLOCKED, EntitlementDecision.resolveRefresh(Entitlement.TRIAL, query, 0, 1))
  }

  @Test
  fun staleFailedRefreshKeepsCache() {
    assertEquals(Entitlement.TRIAL, EntitlementDecision.resolveRefresh(Entitlement.TRIAL, StoreQuery.Failed, 0, 1))
    assertEquals(Entitlement.UNLOCKED, EntitlementDecision.resolveRefresh(Entitlement.UNLOCKED, StoreQuery.Failed, 0, 1))
  }

  @Test
  fun purchaseResultMapping() {
    assertEquals(PurchaseResult.PURCHASED, EntitlementDecision.purchaseResult(BillingOutcome.OK, listOf(UnlockPurchaseState.PURCHASED)))
    assertEquals(PurchaseResult.PENDING, EntitlementDecision.purchaseResult(BillingOutcome.OK, listOf(UnlockPurchaseState.PENDING)))
    assertEquals(PurchaseResult.FAILED, EntitlementDecision.purchaseResult(BillingOutcome.OK, emptyList()))
    assertEquals(PurchaseResult.CANCELLED, EntitlementDecision.purchaseResult(BillingOutcome.USER_CANCELED, emptyList()))
    assertEquals(PurchaseResult.FAILED, EntitlementDecision.purchaseResult(BillingOutcome.ERROR, emptyList()))
  }

  @Test
  fun unknownCacheValueIsTrial() {
    assertEquals(Entitlement.TRIAL, Entitlement.from(null))
    assertEquals(Entitlement.TRIAL, Entitlement.from("bogus"))
    assertEquals(Entitlement.UNLOCKED, Entitlement.from("unlocked"))
    assertEquals(Entitlement.TRIAL, Entitlement.from("trial"))
  }

  @Test
  fun rawValuesMatchJsEnums() {
    assertEquals("unlocked", Entitlement.UNLOCKED.raw)
    assertEquals("trial", Entitlement.TRIAL.raw)
    assertEquals("purchased", PurchaseResult.PURCHASED.raw)
    assertEquals("cancelled", PurchaseResult.CANCELLED.raw)
    assertEquals("pending", PurchaseResult.PENDING.raw)
    assertEquals("failed", PurchaseResult.FAILED.raw)
  }
}
