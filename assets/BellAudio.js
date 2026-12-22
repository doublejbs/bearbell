// AudioContext 와 방울 워클릿의 수명을 맡는다. 소리 계산은 BellWorklet.js 에서 한다.
const WORKLET_URL = new URL('./BellWorklet.js', import.meta.url);
const FADE_SECONDS = 0.05;
// 가장 큰 울림도 이 안에 무음(-90dB 아래)이 된다. 그 뒤에는 오디오 스레드를 쉬게 한다.
const IDLE_SUSPEND_MS = 10000;
// resume 은 사용자 동작으로 인정되지 않으면 끝나지 않고 멈춰 있을 수 있다
const START_TIMEOUT_MS = 4000;

export const AudioStart = Object.freeze({
  RUNNING: 'running',
  // 제한 시간 안에 시작하지 못했다. 만들던 것은 남아 있어 다시 start 할 수 있다.
  BLOCKED: 'blocked',
  FAILED: 'failed',
  // 기다리는 사이 stop 되었다
  STOPPED: 'stopped',
});

// AudioWorklet 은 보안 컨텍스트(https·localhost)에서만 보인다
export const isAudioSupported = () =>
  typeof AudioContext === 'function' && typeof AudioWorkletNode === 'function' && 'audioWorklet' in AudioContext.prototype;

const createBellGraph = () => {
  const context = new AudioContext({ latencyHint: 'interactive' });
  const graph = { context, node: null, gain: null, ready: null };

  const load = async () => {
    await context.audioWorklet.addModule(WORKLET_URL);

    graph.gain = new GainNode(context);
    graph.node = new AudioWorkletNode(context, 'bell', { numberOfInputs: 0, outputChannelCount: [1] });
    graph.node.connect(graph.gain).connect(context.destination);
  };

  graph.ready = load();

  return graph;
};

// iPhone 무음 스위치가 켜져 있어도 앱처럼 울리게 한다 (Safari 16.4 이상)
const setAudioSession = (type) => {
  if (navigator.audioSession) {
    navigator.audioSession.type = type;
  }
};

export class BellAudio {
  constructor({ createGraph = createBellGraph } = {}) {
    this.createGraph = createGraph;
    this.graph = null;
    this.idleTimer = 0;
    this.isHeld = false;
  }

  get isRunning() {
    return Boolean(this.graph?.node) && this.graph.context.state === 'running';
  }

  // 사용자 동작 안에서 부른다
  async start() {
    clearTimeout(this.idleTimer);
    setAudioSession('playback');

    try {
      this.graph ??= this.createGraph();
    } catch (error) {
      // 열 수 있는 AudioContext 수를 넘는 등 만들지 못하는 때가 있다
      setAudioSession('auto');

      return AudioStart.FAILED;
    }

    const { graph } = this;
    let timer = 0;

    const timeout = new Promise((resolve) => {
      timer = setTimeout(() => resolve(AudioStart.BLOCKED), START_TIMEOUT_MS);
    });

    const ready = async () => {
      // resume 은 첫 await 보다 먼저 불러야 사용자 동작으로 인정된다
      await Promise.all([graph.context.state === 'running' ? null : graph.context.resume(), graph.ready]);

      return AudioStart.RUNNING;
    };

    try {
      const result = await Promise.race([ready(), timeout]);

      return graph === this.graph ? result : AudioStart.STOPPED;
    } catch (error) {
      if (graph !== this.graph) {
        return AudioStart.STOPPED;
      }

      this.stop();

      return AudioStart.FAILED;
    } finally {
      clearTimeout(timer);
    }
  }

  // 출력이 멈춰 있을 때의 타격은 버린다. 쌓아 두면 다시 켤 때 한꺼번에 울린다. (앱의 BellSynthOutput 과 같다)
  strike(loudness, brightness) {
    if (this.isRunning) {
      this.graph.node.port.postMessage({ loudness, brightness });
    }
  }

  // 권한 창을 기다리는 동안에는 쉬게 하지 않는다. 허용한 뒤에는 사용자 동작이 아니라서 깨우지 못할 수 있다.
  hold() {
    this.isHeld = true;
    clearTimeout(this.idleTimer);
  }

  release() {
    this.isHeld = false;
  }

  suspendWhenIdle() {
    clearTimeout(this.idleTimer);

    if (!this.isHeld) {
      this.idleTimer = setTimeout(() => this.graph?.context.suspend(), IDLE_SUSPEND_MS);
    }
  }

  // 울리던 소리가 다음에 이어지지 않게 컨텍스트를 버리고, 다시 켤 때 새로 만든다
  stop() {
    const { graph } = this;

    clearTimeout(this.idleTimer);
    this.graph = null;

    if (!graph) {
      return;
    }

    graph.ready.catch(() => {});
    graph.gain?.gain.setTargetAtTime(0, graph.context.currentTime, FADE_SECONDS / 4);

    setTimeout(() => {
      graph.context.close();

      // 그사이 다시 켰으면 새 소리가 쓰는 세션이므로 두고, 아니면 원래대로 돌려놓는다
      if (!this.graph) {
        setAudioSession('auto');
      }
    }, FADE_SECONDS * 1000);
  }
}
