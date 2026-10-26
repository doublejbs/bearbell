import { useCallback, useEffect, useState } from 'react';

// 체험 1회 최대 실행 시간 — 표시용이며 실제 정지는 네이티브 단조 시계로 한다 (docs/Spec.md §14.3)
export const TRIAL_LIMIT_SECONDS = 120;

const COUNTDOWN_INTERVAL_MS = 1000;

const MS_PER_SECOND = 1000;

const calculateRemainingSeconds = (startedAtMs: number, nowMs: number) => {
  const elapsedSeconds = Math.floor((nowMs - startedAtMs) / MS_PER_SECOND);

  return Math.min(TRIAL_LIMIT_SECONDS, Math.max(0, TRIAL_LIMIT_SECONDS - elapsedSeconds));
};

// 체험 남은 시간 표시용 카운트다운 — JS 가 직접 시작한 체험에서만 돈다 (docs/Spec.md §14.5)
// 시작 시각을 모르면(복원·환불 등) 남은 시간은 null 이다
const useTrialCountdown = () => {
  const [startedAtMs, setStartedAtMs] = useState<number | null>(null);
  const [nowMs, setNowMs] = useState(0);

  const isCounting = startedAtMs !== null;
  const remainingSeconds =
    startedAtMs === null ? null : calculateRemainingSeconds(startedAtMs, nowMs);

  const startCountdown = useCallback(() => {
    const nextStartedAtMs = Date.now();

    setStartedAtMs(nextStartedAtMs);
    setNowMs(nextStartedAtMs);
  }, []);

  const resetCountdown = useCallback(() => {
    setStartedAtMs(null);
  }, []);

  // 1초마다 현재 시각만 갱신하고 남은 시간은 렌더에서 계산한다 — 0에서 멈춰 네이티브 정지를 기다린다
  useEffect(() => {
    if (!isCounting) {
      return undefined;
    }

    const intervalId = setInterval(() => {
      setNowMs(Date.now());
    }, COUNTDOWN_INTERVAL_MS);

    return () => {
      clearInterval(intervalId);
    };
  }, [isCounting]);

  return { remainingSeconds, startCountdown, resetCountdown };
};

export default useTrialCountdown;
