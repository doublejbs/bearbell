import { act, renderHook } from '@testing-library/react-native';

import useTrialCountdown, { TRIAL_LIMIT_SECONDS } from '../useTrialCountdown';

const MS_PER_SECOND = 1000;

describe('useTrialCountdown', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('시작 전에는 남은 시간이 null 이고 1초 앞으로 가도 그대로다', async () => {
    const { result } = await renderHook(() => useTrialCountdown());

    await act(async () => {
      jest.advanceTimersByTime(MS_PER_SECOND);
    });

    expect(result.current.remainingSeconds).toBeNull();
  });

  it('시작하면 120초부터 1초마다 줄이고, 0에서 멈춰 네이티브 정지를 기다린다', async () => {
    const { result } = await renderHook(() => useTrialCountdown());

    await act(async () => {
      result.current.startCountdown();
    });

    expect(result.current.remainingSeconds).toBe(TRIAL_LIMIT_SECONDS);

    await act(async () => {
      jest.advanceTimersByTime(MS_PER_SECOND);
    });

    expect(result.current.remainingSeconds).toBe(119);

    await act(async () => {
      jest.advanceTimersByTime(114 * MS_PER_SECOND);
    });

    expect(result.current.remainingSeconds).toBe(5);

    await act(async () => {
      jest.advanceTimersByTime(10 * MS_PER_SECOND);
    });

    expect(result.current.remainingSeconds).toBe(0);
  });

  it('초기화하면 남은 시간을 지우고 타이머를 멈춘다', async () => {
    const clearIntervalSpy = jest.spyOn(global, 'clearInterval');
    const { result } = await renderHook(() => useTrialCountdown());

    await act(async () => {
      result.current.startCountdown();
    });
    await act(async () => {
      jest.advanceTimersByTime(3 * MS_PER_SECOND);
    });
    clearIntervalSpy.mockClear();
    await act(async () => {
      result.current.resetCountdown();
    });

    expect(result.current.remainingSeconds).toBeNull();
    expect(clearIntervalSpy).toHaveBeenCalledTimes(1);
    clearIntervalSpy.mockRestore();
  });

  it('다시 시작하면 120초부터 새로 센다', async () => {
    const { result } = await renderHook(() => useTrialCountdown());

    await act(async () => {
      result.current.startCountdown();
    });
    await act(async () => {
      jest.advanceTimersByTime(30 * MS_PER_SECOND);
    });
    await act(async () => {
      result.current.resetCountdown();
    });
    await act(async () => {
      result.current.startCountdown();
    });

    expect(result.current.remainingSeconds).toBe(TRIAL_LIMIT_SECONDS);
  });

  it('언마운트하면 타이머를 정리한다', async () => {
    const clearIntervalSpy = jest.spyOn(global, 'clearInterval');
    const { result, unmount } = await renderHook(() => useTrialCountdown());

    await act(async () => {
      result.current.startCountdown();
    });

    clearIntervalSpy.mockClear();
    await unmount();

    expect(clearIntervalSpy).toHaveBeenCalledTimes(1);
    clearIntervalSpy.mockRestore();
  });
});
