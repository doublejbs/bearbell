import { formatRemainingTime } from '../FormatRemainingTime';

// 체험 중 부제의 남은 시간은 m:ss 형식이다 (docs/Spec.md §14.5)
describe('formatRemainingTime', () => {
  it.each([
    [120, '2:00'],
    [119, '1:59'],
    [60, '1:00'],
    [59, '0:59'],
    [5, '0:05'],
    [0, '0:00'],
  ])('%i초 → %s', (seconds, expected) => {
    expect(formatRemainingTime(seconds)).toBe(expected);
  });

  it('음수는 0:00 으로, 소수는 내림으로 표시한다', () => {
    expect(formatRemainingTime(-3)).toBe('0:00');
    expect(formatRemainingTime(4.9)).toBe('0:04');
  });
});
