// "흔들어 보기"를 켜는 순서: 오디오 시작 → 움직임 권한 요청 → 오디오가 아직 살아 있는지 확인.
export const ShakeStart = Object.freeze({
  ON: 'on',
  DENIED: 'denied',
  // 소리를 준비하지 못했다. 다시 누르면 새로 시작한다.
  RETRY: 'retry',
  // 이미 켜져 있거나 요청 중이거나, 다른 요청으로 바뀌었다
  IGNORED: 'ignored',
});

export class ShakeControl {
  constructor({ audio, requestPermission }) {
    this.audio = audio;
    this.requestPermission = requestPermission;
    this.isOn = false;
    this.request = null;
  }

  // 사용자 동작 안에서 부른다
  async turnOn() {
    if (this.isOn || this.request) {
      return ShakeStart.IGNORED;
    }

    const { audio } = this;
    const request = {};

    this.request = request;
    audio.hold();

    let isGranted = false;
    let hasFailed = false;

    try {
      // 둘 다 이 동작 안에서 불러야 한다. 그래서 하나를 기다리지 않고 바로 다음을 부른다.
      const audioReady = audio.start();

      [isGranted] = await Promise.all([this.requestPermission(), audioReady]);

      // 권한 창이 오디오를 멈췄을 수 있다. 남아 있는 것만 깨우고, 사용자 동작 밖에서 새로 만들지는 않는다.
      if (request === this.request && isGranted && audio.graph && !audio.isRunning) {
        await audio.start();
      }
    } catch (error) {
      // 무엇이 실패했든 아래에서 상태를 풀고 다시 누르게 한다
      hasFailed = true;
    }

    if (request !== this.request) {
      // 기다리는 사이 꺼졌다(탭 숨김 등)
      return (isGranted || hasFailed) && !this.request && !this.isOn ? ShakeStart.RETRY : ShakeStart.IGNORED;
    }

    this.request = null;
    audio.release();

    if (!isGranted && !hasFailed) {
      audio.suspendWhenIdle();

      return ShakeStart.DENIED;
    }

    if (hasFailed || !audio.isRunning) {
      audio.stop();

      return ShakeStart.RETRY;
    }

    this.isOn = true;

    return ShakeStart.ON;
  }

  turnOff() {
    this.isOn = false;
    this.request = null;
    this.audio.release();
  }
}
