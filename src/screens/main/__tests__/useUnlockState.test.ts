import { act, renderHook } from '@testing-library/react-native';

import { Entitlement } from '../../../../modules/bearbell-engine/src/Entitlement';
import { PurchaseResult } from '../../../../modules/bearbell-engine/src/PurchaseResult';
import * as Engine from '../../../engine/BearbellEngine';
import { UnlockMessage } from '../UnlockMessage';
import useUnlockState from '../useUnlockState';

type EntitlementChangeListener = (event: { entitlement: Entitlement }) => void;

const mockRemoveSubscription = jest.fn();
let mockEntitlementChangeListener: EntitlementChangeListener = () => {};

jest.mock('../../../engine/BearbellEngine', () => ({
  getEntitlement: jest.fn(() => 'trial'),
  refreshEntitlement: jest.fn(() => Promise.resolve('trial')),
  getUnlockProduct: jest.fn(() => Promise.resolve({ displayPrice: '₩1,100' })),
  purchaseUnlock: jest.fn(() => Promise.resolve('purchased')),
  restorePurchases: jest.fn(() => Promise.resolve('unlocked')),
  addEntitlementChangeListener: jest.fn((listener: EntitlementChangeListener) => {
    mockEntitlementChangeListener = listener;

    return { remove: mockRemoveSubscription };
  }),
}));

const mockedEngine = Engine as jest.Mocked<typeof Engine>;

// 마운트 시 refreshEntitlement·가격 로드가 끝날 때까지 기다린다
const renderUnlockState = async () => {
  const rendered = await renderHook(() => useUnlockState());

  await act(async () => {});

  return rendered;
};

const createDeferred = <T>() => {
  let resolve: (value: T) => void = () => {};
  const promise = new Promise<T>((innerResolve) => {
    resolve = innerResolve;
  });

  return { promise, resolve };
};

describe('useUnlockState', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedEngine.getEntitlement.mockReturnValue(Entitlement.Trial);
    mockedEngine.refreshEntitlement.mockResolvedValue(Entitlement.Trial);
    mockedEngine.getUnlockProduct.mockResolvedValue({ displayPrice: '₩1,100' });
  });

  it('첫 렌더부터 캐시된 이용 상태를 동기로 쓴다 (깜빡임 방지)', async () => {
    mockedEngine.getEntitlement.mockReturnValue(Entitlement.Unlocked);
    mockedEngine.refreshEntitlement.mockResolvedValue(Entitlement.Unlocked);

    const { result } = await renderHook(() => useUnlockState());

    expect(result.current.entitlement).toBe(Entitlement.Unlocked);
    expect(result.current.isTrial).toBe(false);
  });

  it('마운트하면 스토어와 다시 확인해 결과를 따른다', async () => {
    mockedEngine.refreshEntitlement.mockResolvedValue(Entitlement.Unlocked);

    const { result } = await renderUnlockState();

    expect(mockedEngine.refreshEntitlement).toHaveBeenCalledTimes(1);
    expect(result.current.entitlement).toBe(Entitlement.Unlocked);
  });

  it('스토어 확인이 실패해도 캐시 값을 유지한다', async () => {
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});

    mockedEngine.refreshEntitlement.mockRejectedValue(new Error('offline'));

    const { result } = await renderUnlockState();

    expect(result.current.entitlement).toBe(Entitlement.Trial);
    warnSpy.mockRestore();
  });

  it('체험 중이면 가격을 불러오고, 못 불러오면 null 로 둔다', async () => {
    const { result } = await renderUnlockState();

    expect(result.current.displayPrice).toBe('₩1,100');

    mockedEngine.getUnlockProduct.mockResolvedValue(null);

    const { result: failedResult } = await renderUnlockState();

    expect(failedResult.current.displayPrice).toBeNull();
  });

  it('onEntitlementChange 이벤트로 이용 상태를 갱신하고, Unlocked 가 되면 시트를 닫는다', async () => {
    const { result } = await renderUnlockState();

    await act(async () => {
      result.current.handleOpenSheet();
    });

    expect(result.current.isSheetVisible).toBe(true);

    await act(async () => {
      mockEntitlementChangeListener({ entitlement: Entitlement.Unlocked });
    });

    expect(result.current.entitlement).toBe(Entitlement.Unlocked);
    expect(result.current.isSheetVisible).toBe(false);

    await act(async () => {
      mockEntitlementChangeListener({ entitlement: Entitlement.Trial });
    });

    expect(result.current.entitlement).toBe(Entitlement.Trial);
  });

  it('언마운트하면 이용 상태 구독을 해제한다', async () => {
    const { unmount } = await renderUnlockState();

    await unmount();

    expect(mockRemoveSubscription).toHaveBeenCalledTimes(1);
  });

  it('이미 Unlocked 면 시트를 열지 않는다', async () => {
    mockedEngine.getEntitlement.mockReturnValue(Entitlement.Unlocked);
    mockedEngine.refreshEntitlement.mockResolvedValue(Entitlement.Unlocked);

    const { result } = await renderUnlockState();

    await act(async () => {
      result.current.handleOpenSheet();
    });

    expect(result.current.isSheetVisible).toBe(false);
  });

  describe('구매 결과', () => {
    const openSheetAndPurchase = async (purchaseResult: PurchaseResult) => {
      mockedEngine.purchaseUnlock.mockResolvedValue(purchaseResult);

      const rendered = await renderUnlockState();

      await act(async () => {
        rendered.result.current.handleOpenSheet();
      });
      await act(async () => {
        await rendered.result.current.handlePurchase();
      });

      return rendered;
    };

    it('purchased → 시트를 닫고 Unlocked 로 바꾼다', async () => {
      const { result } = await openSheetAndPurchase(PurchaseResult.Purchased);

      expect(result.current.isSheetVisible).toBe(false);
      expect(result.current.entitlement).toBe(Entitlement.Unlocked);
      expect(result.current.message).toBeNull();
    });

    it('cancelled → 시트를 유지하고 안내하지 않는다', async () => {
      const { result } = await openSheetAndPurchase(PurchaseResult.Cancelled);

      expect(result.current.isSheetVisible).toBe(true);
      expect(result.current.entitlement).toBe(Entitlement.Trial);
      expect(result.current.message).toBeNull();
    });

    it('pending → 승인 대기 안내를 보여준다', async () => {
      const { result } = await openSheetAndPurchase(PurchaseResult.Pending);

      expect(result.current.isSheetVisible).toBe(true);
      expect(result.current.entitlement).toBe(Entitlement.Trial);
      expect(result.current.message).toBe(UnlockMessage.Pending);
    });

    it('failed → 실패 안내를 보여준다', async () => {
      const { result } = await openSheetAndPurchase(PurchaseResult.Failed);

      expect(result.current.isSheetVisible).toBe(true);
      expect(result.current.message).toBe(UnlockMessage.Failed);
    });

    it('purchaseUnlock 이 예외를 던지면 실패 안내를 보여준다', async () => {
      const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});

      mockedEngine.purchaseUnlock.mockRejectedValue(new Error('billing unavailable'));

      const { result } = await renderUnlockState();

      await act(async () => {
        result.current.handleOpenSheet();
      });
      await act(async () => {
        await result.current.handlePurchase();
      });

      expect(result.current.message).toBe(UnlockMessage.Failed);
      expect(result.current.isProcessing).toBe(false);
      warnSpy.mockRestore();
    });

    it('시트를 다시 열면 이전 안내를 지운다', async () => {
      const { result } = await openSheetAndPurchase(PurchaseResult.Failed);

      await act(async () => {
        result.current.handleCloseSheet();
      });
      await act(async () => {
        result.current.handleOpenSheet();
      });

      expect(result.current.message).toBeNull();
    });
  });

  it('구매 처리 중에는 구매·복원 중복 탭을 무시한다', async () => {
    const deferred = createDeferred<PurchaseResult>();

    mockedEngine.purchaseUnlock.mockReturnValue(deferred.promise);

    const { result } = await renderUnlockState();

    await act(async () => {
      result.current.handleOpenSheet();
    });

    let pendingPurchase: Promise<void> = Promise.resolve();

    await act(async () => {
      pendingPurchase = result.current.handlePurchase();
    });

    expect(result.current.isProcessing).toBe(true);

    await act(async () => {
      await result.current.handlePurchase();
      await result.current.handleRestore();
    });

    expect(mockedEngine.purchaseUnlock).toHaveBeenCalledTimes(1);
    expect(mockedEngine.restorePurchases).not.toHaveBeenCalled();
    expect(result.current.isSheetVisible).toBe(true);

    await act(async () => {
      deferred.resolve(PurchaseResult.Cancelled);
      await pendingPurchase;
    });

    expect(result.current.isProcessing).toBe(false);
  });

  describe('처리 중 닫기 (스토어 응답이 오지 않을 때 대비)', () => {
    const startPendingPurchase = async () => {
      const deferred = createDeferred<PurchaseResult>();

      mockedEngine.purchaseUnlock.mockReturnValue(deferred.promise);

      const rendered = await renderUnlockState();

      await act(async () => {
        rendered.result.current.handleOpenSheet();
      });

      let pendingPurchase: Promise<void> = Promise.resolve();

      await act(async () => {
        pendingPurchase = rendered.result.current.handlePurchase();
      });

      return { ...rendered, deferred, getPendingPurchase: () => pendingPurchase };
    };

    it('구매 처리 중에도 시트를 닫을 수 있다', async () => {
      const { result } = await startPendingPurchase();

      expect(result.current.isProcessing).toBe(true);

      await act(async () => {
        result.current.handleCloseSheet();
      });

      expect(result.current.isSheetVisible).toBe(false);
    });

    it('닫은 뒤 늦게 온 실패 결과는 안내하지 않는다', async () => {
      const { result, deferred, getPendingPurchase } = await startPendingPurchase();

      await act(async () => {
        result.current.handleCloseSheet();
      });
      await act(async () => {
        deferred.resolve(PurchaseResult.Failed);
        await getPendingPurchase();
      });

      expect(result.current.isSheetVisible).toBe(false);
      expect(result.current.message).toBeNull();
      expect(result.current.isProcessing).toBe(false);
    });

    it('닫은 뒤 다시 연 시트에도 이전 작업의 안내를 보여주지 않는다', async () => {
      const { result, deferred, getPendingPurchase } = await startPendingPurchase();

      await act(async () => {
        result.current.handleCloseSheet();
      });
      await act(async () => {
        result.current.handleOpenSheet();
      });

      // 이전 작업이 아직 진행 중이므로 중복 구매는 계속 막는다
      await act(async () => {
        await result.current.handlePurchase();
      });

      expect(mockedEngine.purchaseUnlock).toHaveBeenCalledTimes(1);

      await act(async () => {
        deferred.resolve(PurchaseResult.Pending);
        await getPendingPurchase();
      });

      expect(result.current.isSheetVisible).toBe(true);
      expect(result.current.message).toBeNull();
    });

    it('닫은 뒤 늦게 온 구매 완료는 이용 상태에 반영한다', async () => {
      const { result, deferred, getPendingPurchase } = await startPendingPurchase();

      await act(async () => {
        result.current.handleCloseSheet();
      });
      await act(async () => {
        deferred.resolve(PurchaseResult.Purchased);
        await getPendingPurchase();
      });

      expect(result.current.entitlement).toBe(Entitlement.Unlocked);
      expect(result.current.isSheetVisible).toBe(false);
    });

    it('복원 중 닫은 뒤 늦게 온 결과는 이용 상태만 반영하고 안내하지 않는다', async () => {
      const deferred = createDeferred<Entitlement>();

      mockedEngine.restorePurchases.mockReturnValue(deferred.promise);

      const { result } = await renderUnlockState();

      await act(async () => {
        result.current.handleOpenSheet();
      });

      let pendingRestore: Promise<void> = Promise.resolve();

      await act(async () => {
        pendingRestore = result.current.handleRestore();
      });
      await act(async () => {
        result.current.handleCloseSheet();
      });
      await act(async () => {
        deferred.resolve(Entitlement.Trial);
        await pendingRestore;
      });

      expect(result.current.entitlement).toBe(Entitlement.Trial);
      expect(result.current.message).toBeNull();
      expect(result.current.isProcessing).toBe(false);
    });
  });

  describe('가격 로드 취소', () => {
    it('가격이 오기 전에 Unlocked 로 바뀌면 늦게 온 가격을 버린다', async () => {
      const deferred = createDeferred<{ displayPrice: string } | null>();

      mockedEngine.getUnlockProduct.mockReturnValue(deferred.promise);

      const { result } = await renderUnlockState();

      await act(async () => {
        mockEntitlementChangeListener({ entitlement: Entitlement.Unlocked });
      });
      await act(async () => {
        deferred.resolve({ displayPrice: '₩1,100' });
      });

      expect(result.current.displayPrice).toBeNull();
    });

    it('시트가 이미 열려있으면 다시 호출해도 메시지를 지우지 않는다 (docs/Spec.md §14.5)', async () => {
      const deferred = createDeferred<PurchaseResult>();
      mockedEngine.purchaseUnlock.mockReturnValue(deferred.promise);

      const { result } = await renderUnlockState();

      await act(async () => {
        result.current.handleOpenSheet();
      });

      expect(result.current.isSheetVisible).toBe(true);

      // 구매 시작
      let pendingPurchase: Promise<void> = Promise.resolve();
      await act(async () => {
        pendingPurchase = result.current.handlePurchase();
      });

      // 구매 결과를 Failed 로 설정
      await act(async () => {
        deferred.resolve(PurchaseResult.Failed);
        await pendingPurchase;
      });

      expect(result.current.message).toBe(UnlockMessage.Failed);

      // 시트가 이미 열려있는데 다시 handleOpenSheet 호출
      const messageBefore = result.current.message;
      await act(async () => {
        result.current.handleOpenSheet();
      });

      // 메시지가 유지되어야 함 (지워지지 않아야 함)
      expect(result.current.message).toBe(messageBefore);
      expect(result.current.message).toBe(UnlockMessage.Failed);
    });

    it('displayPrice 가 null 이고 시트를 열면 가격 로드를 다시 시도한다 (docs/Spec.md §14.5)', async () => {
      const priceDeferred = createDeferred<{ displayPrice: string } | null>();
      mockedEngine.getUnlockProduct.mockReturnValue(priceDeferred.promise);

      const { result } = await renderUnlockState();

      // 첫 번째 가격 로드가 대기 중
      expect(result.current.displayPrice).toBeNull();
      expect(mockedEngine.getUnlockProduct).toHaveBeenCalledTimes(1);

      // 시트를 열면 가격 로드를 다시 시도해야 함
      await act(async () => {
        result.current.handleOpenSheet();
      });

      // 두 번째 호출이 발생했어야 함
      expect(mockedEngine.getUnlockProduct).toHaveBeenCalledTimes(2);

      // 두 번째 로드가 완료되면 displayPrice 가 설정되어야 함
      await act(async () => {
        priceDeferred.resolve({ displayPrice: '₩1,100' });
      });

      expect(result.current.displayPrice).toBe('₩1,100');
    });
  });

  describe('구매 복원', () => {
    const openSheetAndRestore = async () => {
      const rendered = await renderUnlockState();

      await act(async () => {
        rendered.result.current.handleOpenSheet();
      });
      await act(async () => {
        await rendered.result.current.handleRestore();
      });

      return rendered;
    };

    it('복원 후 Unlocked 면 시트를 닫는다', async () => {
      mockedEngine.restorePurchases.mockResolvedValue(Entitlement.Unlocked);

      const { result } = await openSheetAndRestore();

      expect(result.current.entitlement).toBe(Entitlement.Unlocked);
      expect(result.current.isSheetVisible).toBe(false);
    });

    it('복원 후에도 Trial 이면 복원할 구매 내역이 없다고 안내한다', async () => {
      mockedEngine.restorePurchases.mockResolvedValue(Entitlement.Trial);

      const { result } = await openSheetAndRestore();

      expect(result.current.entitlement).toBe(Entitlement.Trial);
      expect(result.current.isSheetVisible).toBe(true);
      expect(result.current.message).toBe(UnlockMessage.NothingToRestore);
    });

    it('복원이 예외를 던지면 실패 안내를 보여준다', async () => {
      const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});

      mockedEngine.restorePurchases.mockRejectedValue(new Error('sync failed'));

      const { result } = await openSheetAndRestore();

      expect(result.current.message).toBe(UnlockMessage.Failed);
      expect(result.current.isProcessing).toBe(false);
      warnSpy.mockRestore();
    });
  });
});
