const SECONDS_PER_MINUTE = 60;

// 체험 남은 시간을 m:ss 로 표시한다 (docs/Spec.md §14.5)
export const formatRemainingTime = (totalSeconds: number) => {
  const clampedSeconds = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(clampedSeconds / SECONDS_PER_MINUTE);
  const seconds = clampedSeconds % SECONDS_PER_MINUTE;

  return `${minutes}:${String(seconds).padStart(2, '0')}`;
};
