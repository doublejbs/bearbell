package expo.modules.bearbellengine

/** `unlock` 상품 구매 하나의 상태 — Play `Purchase.PurchaseState`를 Billing 없이 테스트하려고 옮긴 것. */
internal enum class UnlockPurchaseState {
  PURCHASED,
  PENDING,
  OTHER,
}

/** 스토어 구매 조회 결과. 실패(오프라인·연결 오류)와 "성공했지만 구매 없음"을 구분한다 (Spec §14.2). */
internal sealed class StoreQuery {
  object Failed : StoreQuery()

  data class Succeeded(val states: List<UnlockPurchaseState>) : StoreQuery()
}

/** 구매 시트 결과 코드 — Play `BillingResponseCode`를 줄인 것. */
internal enum class BillingOutcome {
  OK,
  USER_CANCELED,
  ERROR,
}

/** 이용 상태·구매 결과 판정 (순수 함수, Spec §14.2·§14.8). */
internal object EntitlementDecision {
  /**
   * 조회 결과로 새 이용 상태를 정한다.
   * 조회 실패면 캐시를 그대로 둔다(산에서는 오프라인). 성공했는데 PURCHASED 가 없을 때만 trial 로 내린다(환불 반영).
   * PENDING 은 아직 결제 전이므로 trial 이다.
   */
  fun resolve(cached: Entitlement, query: StoreQuery): Entitlement {
    return when (query) {
      is StoreQuery.Failed -> cached
      is StoreQuery.Succeeded -> if (query.states.contains(UnlockPurchaseState.PURCHASED)) {
        Entitlement.UNLOCKED
      } else {
        Entitlement.TRIAL
      }
    }
  }

  /**
   * 조회 결과를 캐시에 반영할 값. [resolve]에 더해, 조회를 시작한 뒤 구매로 잠금 해제됐다면
   * ([startedGeneration] != [currentGeneration]) 그 전에 시작한 조회의 낡은 결과로 trial 로 내리지 않는다
   * (iOS `UnlockStore.swift` unlockGeneration 과 같음).
   */
  fun resolveRefresh(
    cached: Entitlement,
    query: StoreQuery,
    startedGeneration: Int,
    currentGeneration: Int,
  ): Entitlement {
    val resolved = resolve(cached, query)

    if (resolved == Entitlement.TRIAL && startedGeneration != currentGeneration) {
      return cached
    }

    return resolved
  }

  /** 구매 시트가 돌려준 결과를 JS `PurchaseResult`로 바꾼다. */
  fun purchaseResult(outcome: BillingOutcome, states: List<UnlockPurchaseState>): PurchaseResult {
    return when (outcome) {
      BillingOutcome.USER_CANCELED -> PurchaseResult.CANCELLED
      BillingOutcome.ERROR -> PurchaseResult.FAILED
      BillingOutcome.OK -> when {
        states.contains(UnlockPurchaseState.PURCHASED) -> PurchaseResult.PURCHASED
        states.contains(UnlockPurchaseState.PENDING) -> PurchaseResult.PENDING
        else -> PurchaseResult.FAILED
      }
    }
  }
}
