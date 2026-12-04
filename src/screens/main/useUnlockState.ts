import { useCallback, useEffect, useRef, useState } from 'react';

import { type EntitlementChangeEvent } from '../../../modules/bearbell-engine/src/BearbellEngineModule';
import { Entitlement } from '../../../modules/bearbell-engine/src/Entitlement';
import { PurchaseResult } from '../../../modules/bearbell-engine/src/PurchaseResult';
import {
  addEntitlementChangeListener,
  getEntitlement,
  getUnlockProduct,
  purchaseUnlock,
  refreshEntitlement,
  restorePurchases,
} from '../../engine/BearbellEngine';
import { UnlockMessage } from './UnlockMessage';

// 구매 결과별 안내 — purchased 는 시트를 닫고, cancelled 는 안내 없이 시트를 유지한다 (docs/Spec.md §14.5)
const PURCHASE_RESULT_MESSAGES: Record<PurchaseResult, UnlockMessage | null> = {
  [PurchaseResult.Purchased]: null,
  [PurchaseResult.Cancelled]: null,
  [PurchaseResult.Pending]: UnlockMessage.Pending,
  [PurchaseResult.Failed]: UnlockMessage.Failed,
};

// 이용 상태 구독, 가격 로드, 구매·복원 처리 (docs/Spec.md §14.5)
const useUnlockState = () => {
  // 첫 렌더부터 캐시 값을 써서 체험 문구가 깜빡이지 않게 한다 (docs/Spec.md §14.4)
  const [entitlement, setEntitlement] = useState<Entitlement>(() => getEntitlement());
  const [displayPrice, setDisplayPrice] = useState<string | null>(null);
  const [isSheetVisible, setIsSheetVisible] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [message, setMessage] = useState<UnlockMessage | null>(null);
  // 구매 시트 버튼 중복 탭을 렌더 전에도 막기 위한 ref (docs/Spec.md §14.5)
  const isProcessingRef = useRef(false);
  const entitlementRef = useRef(entitlement);
  // 시트를 열고 닫을 때마다 바뀌는 번호 — 닫힌 뒤 늦게 도착한 구매·복원 결과 안내를 버리기 위해 쓴다 (docs/Spec.md §14.5)
  const sheetSessionRef = useRef(0);
  // 진행 중인 가격 로드 재시도를 취소하기 위한 ref (docs/Spec.md §14.5)
  const priceLoadAbortRef = useRef<(() => void) | null>(null);

  const isTrial = entitlement === Entitlement.Trial;

  const updateEntitlement = useCallback((nextEntitlement: Entitlement) => {
    entitlementRef.current = nextEntitlement;
    setEntitlement(nextEntitlement);

    // 대기 결제 승인·다른 기기 구매 등으로 풀리면 시트를 닫는다
    if (nextEntitlement === Entitlement.Unlocked) {
      setIsSheetVisible(false);
      setMessage(null);
    }
  }, []);

  useEffect(() => {
    const handleEntitlementChange = (event: EntitlementChangeEvent) => {
      updateEntitlement(event.entitlement);
    };

    const subscription = addEntitlementChangeListener(handleEntitlementChange);

    return () => {
      subscription.remove();
    };
  }, [updateEntitlement]);

  // 앱 실행 때마다 스토어와 다시 확인한다 — 실패하면 캐시 값을 유지한다 (docs/Spec.md §14.2)
  useEffect(() => {
    const refresh = async () => {
      try {
        updateEntitlement(await refreshEntitlement());
      } catch (error) {
        console.warn('bearbell 이용 상태 확인 실패', error);
      }
    };

    void refresh();
  }, [updateEntitlement]);

  // 이용권 버튼이 보일 때만 가격을 불러온다. 못 불러오면 가격 없이 표시한다 (docs/Spec.md §14.5)
  // 언마운트되거나 이용 상태가 바뀐 뒤 도착한 결과는 버린다
  useEffect(() => {
    if (!isTrial) {
      return undefined;
    }

    let isCancelled = false;

    const loadPrice = async () => {
      try {
        const product = await getUnlockProduct();

        if (isCancelled) {
          return;
        }

        setDisplayPrice(product?.displayPrice ?? null);
      } catch (error) {
        console.warn('bearbell 이용권 가격 로드 실패', error);
      }
    };

    void loadPrice();

    return () => {
      isCancelled = true;
    };
  }, [isTrial]);

  const handleOpenSheet = useCallback(() => {
    if (entitlementRef.current !== Entitlement.Trial) {
      return;
    }

    // 시트가 이미 열려있으면 아무것도 하지 않는다 (docs/Spec.md §14.5)
    if (isSheetVisible) {
      return;
    }

    sheetSessionRef.current += 1;
    setMessage(null);
    setIsSheetVisible(true);

    // displayPrice 가 null 이면 가격 로드를 다시 시도한다 (docs/Spec.md §14.5)
    if (displayPrice === null) {
      // 이전 재시도가 있으면 취소
      priceLoadAbortRef.current?.();

      let isCancelled = false;
      priceLoadAbortRef.current = () => {
        isCancelled = true;
      };

      const retryLoadPrice = async () => {
        try {
          const product = await getUnlockProduct();

          if (isCancelled) {
            return;
          }

          setDisplayPrice(product?.displayPrice ?? null);
        } catch (error) {
          console.warn('bearbell 이용권 가격 로드 재시도 실패', error);
        }
      };

      void retryLoadPrice();
    }
  }, [isSheetVisible, displayPrice]);

  // 구매·복원 처리 중에도 닫을 수 있다 — 스토어 응답이 오지 않아도 시트에 갇히지 않게 한다 (docs/Spec.md §14.5)
  // 처리 중인 작업은 계속 진행되며, 늦게 온 결과는 이용 상태만 반영하고 안내는 버린다
  const handleCloseSheet = useCallback(() => {
    sheetSessionRef.current += 1;
    setIsSheetVisible(false);
    setMessage(null);

    // 진행 중인 가격 로드 재시도를 취소한다 (docs/Spec.md §14.5)
    priceLoadAbortRef.current?.();
  }, []);

  // 구매·복원을 하나씩만 처리한다 — 처리 중 탭은 무시한다 (docs/Spec.md §14.5)
  // 작업에는 결과 안내를 지금 열린 시트에만 보여주는 함수를 넘긴다
  const runExclusive = useCallback(
    async (operation: (showMessage: (nextMessage: UnlockMessage) => void) => Promise<void>) => {
      if (isProcessingRef.current) {
        return;
      }

      const sheetSession = sheetSessionRef.current;

      const showMessage = (nextMessage: UnlockMessage) => {
        if (sheetSessionRef.current !== sheetSession) {
          return;
        }

        setMessage(nextMessage);
      };

      isProcessingRef.current = true;
      setIsProcessing(true);
      setMessage(null);

      try {
        await operation(showMessage);
      } finally {
        isProcessingRef.current = false;
        setIsProcessing(false);
      }
    },
    [],
  );

  const handlePurchase = useCallback(
    () =>
      runExclusive(async (showMessage) => {
        try {
          const result = await purchaseUnlock();

          if (result === PurchaseResult.Purchased) {
            updateEntitlement(Entitlement.Unlocked);

            return;
          }

          const resultMessage = PURCHASE_RESULT_MESSAGES[result] ?? null;

          if (resultMessage !== null) {
            showMessage(resultMessage);
          }
        } catch (error) {
          console.warn('bearbell 이용권 구매 실패', error);
          showMessage(UnlockMessage.Failed);
        }
      }),
    [runExclusive, updateEntitlement],
  );

  const handleRestore = useCallback(
    () =>
      runExclusive(async (showMessage) => {
        try {
          const restoredEntitlement = await restorePurchases();

          updateEntitlement(restoredEntitlement);

          if (restoredEntitlement === Entitlement.Trial) {
            showMessage(UnlockMessage.NothingToRestore);
          }
        } catch (error) {
          console.warn('bearbell 구매 복원 실패', error);
          showMessage(UnlockMessage.Failed);
        }
      }),
    [runExclusive, updateEntitlement],
  );

  return {
    entitlement,
    isTrial,
    displayPrice,
    isSheetVisible,
    isProcessing,
    message,
    handleOpenSheet,
    handleCloseSheet,
    handlePurchase,
    handleRestore,
  };
};

export default useUnlockState;
