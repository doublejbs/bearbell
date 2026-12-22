// 오디오의 수명과, 권한 창을 사이에 둔 흔들기 켜기. AudioContext 는 흉내 낸다.
import assert from 'node:assert/strict';
import { beforeEach, mock, test } from 'node:test';

import { AudioStart, BellAudio } from '../../assets/BellAudio.js';
import { ShakeControl, ShakeStart } from '../../assets/ShakeControl.js';

const flush = async () => {
  for (let index = 0; index < 20; index += 1) {
    await Promise.resolve();
  }
};

const tick = async (ms) => {
  await flush();
  mock.timers.tick(ms);
  await flush();
};

const createDeferred = () => {
  const deferred = {};

  deferred.promise = new Promise((resolve, reject) => Object.assign(deferred, { resolve, reject }));

  return deferred;
};

// canResume 이 false 면 resume 이 끝나지 않는다. 실제 브라우저도 사용자 동작 밖에서는 이렇게 멈춰 있는다.
const createAudio = ({ canResume = () => true, load = async () => {} } = {}) => {
  const graphs = [];

  const createGraph = () => {
    const context = {
      state: 'suspended',
      currentTime: 0,
      resume: () => {
        if (!canResume()) {
          return new Promise(() => {});
        }

        context.state = 'running';

        return Promise.resolve();
      },
      suspend: async () => {
        context.state = 'suspended';
      },
      close: async () => {
        context.state = 'closed';
      },
    };

    const graph = { context, node: { port: { postMessage: () => {} } }, gain: { gain: { setTargetAtTime: () => {} } }, ready: load() };

    graphs.push(graph);

    return graph;
  };

  return { audio: new BellAudio({ createGraph }), graphs };
};

const audioSession = { type: 'auto' };

Object.defineProperty(navigator, 'audioSession', { value: audioSession, configurable: true });
mock.timers.enable({ apis: ['setTimeout'] });

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout'] });
  audioSession.type = 'auto';
});

test('방울을 누른 직후 흔들기를 켜고 권한 창에 오래 머물러도 소리가 살아 있다', async () => {
  const { audio } = createAudio();
  const permission = createDeferred();
  const control = new ShakeControl({ audio, requestPermission: () => permission.promise });

  assert.equal(await audio.start(), AudioStart.RUNNING);

  const result = control.turnOn();

  await flush();
  // 누른 방울이 멈추면서 화면 루프가 유휴 정지를 건다
  audio.suspendWhenIdle();
  await tick(60000);
  assert.equal(audio.isRunning, true);

  permission.resolve(true);
  assert.equal(await result, ShakeStart.ON);
  assert.equal(control.isOn, true);
  assert.equal(audio.isRunning, true);
});

test('권한을 거부하면 켜지지 않고 유휴 정지가 다시 걸린다', async () => {
  const { audio } = createAudio();
  const control = new ShakeControl({ audio, requestPermission: async () => false });

  assert.equal(await control.turnOn(), ShakeStart.DENIED);
  assert.equal(control.isOn, false);
  assert.equal(audio.isRunning, true);
  await tick(10000);
  assert.equal(audio.isRunning, false);
});

test('권한 창이 떠 있는 동안 탭이 숨겨졌으면 켜짐이 아니라 다시 누르라고 알린다', async () => {
  const { audio, graphs } = createAudio();
  const permission = createDeferred();
  const control = new ShakeControl({ audio, requestPermission: () => permission.promise });
  const result = control.turnOn();

  await flush();
  control.turnOff();
  audio.stop();
  await tick(100);
  assert.equal(graphs[0].context.state, 'closed');

  permission.resolve(true);
  assert.equal(await result, ShakeStart.RETRY);
  assert.equal(control.isOn, false);
  // 사용자 동작 밖에서 새 오디오를 만들지 않는다
  assert.equal(graphs.length, 1);
});

test('권한 창 때문에 오디오가 멈췄으면 깨우고, 깨우지 못하면 다시 누르라고 알린다', async () => {
  for (const canWake of [true, false]) {
    let canResume = true;
    const { audio, graphs } = createAudio({ canResume: () => canResume });
    const permission = createDeferred();
    const control = new ShakeControl({ audio, requestPermission: () => permission.promise });
    const result = control.turnOn();

    await flush();
    graphs[0].context.state = 'interrupted';
    canResume = canWake;
    permission.resolve(true);
    await tick(10000);
    assert.equal(await result, canWake ? ShakeStart.ON : ShakeStart.RETRY);
    assert.equal(control.isOn, canWake);
  }
});

test('resume 이 끝나지 않아도 버튼이 먹통이 되지 않는다', async () => {
  let canResume = false;
  const { audio } = createAudio({ canResume: () => canResume });
  const control = new ShakeControl({ audio, requestPermission: async () => true });
  const result = control.turnOn();

  assert.equal(await control.turnOn(), ShakeStart.IGNORED);
  await tick(5000);
  await tick(5000);
  assert.equal(await result, ShakeStart.RETRY);

  canResume = true;
  assert.equal(await control.turnOn(), ShakeStart.ON);
});

test('권한 응답이 오지 않은 요청은 끄면 버려지고, 늦게 온 답이 새 요청을 방해하지 않는다', async () => {
  const { audio } = createAudio();
  const permissions = [createDeferred(), createDeferred()];
  let index = 0;
  const control = new ShakeControl({ audio, requestPermission: () => permissions[index++].promise });
  const first = control.turnOn();

  control.turnOff();
  audio.stop();

  const second = control.turnOn();

  await flush();
  permissions[0].resolve(true);
  assert.equal(await first, ShakeStart.IGNORED);
  assert.equal(control.isOn, false);
  permissions[1].resolve(true);
  assert.equal(await second, ShakeStart.ON);
});

test('준비에 한 번 실패해도 다음 시도에서 새로 만든다', async () => {
  let isBroken = true;
  const { audio, graphs } = createAudio({
    load: async () => {
      if (isBroken) {
        throw new Error('네트워크 오류');
      }
    },
  });

  assert.equal(await audio.start(), AudioStart.FAILED);
  isBroken = false;
  assert.equal(await audio.start(), AudioStart.RUNNING);
  assert.equal(graphs.length, 2);
});

test('AudioContext 를 만들다 예외가 나도 버튼이 먹통이 되지 않는다', async () => {
  const { audio } = createAudio();
  const { createGraph } = audio;
  const control = new ShakeControl({ audio, requestPermission: async () => true });

  audio.createGraph = () => {
    throw new Error('만들 수 있는 AudioContext 수를 넘음');
  };
  assert.equal(await audio.start(), AudioStart.FAILED);
  assert.equal(audioSession.type, 'auto');
  assert.equal(await control.turnOn(), ShakeStart.RETRY);
  assert.equal(audio.isHeld, false);

  audio.createGraph = createGraph;
  assert.equal(await control.turnOn(), ShakeStart.ON);
});

test('켜는 도중 예외가 나면 상태를 풀고 다시 누르라고 알린다', async () => {
  const { audio } = createAudio();
  const { start } = audio;

  const throwError = async () => {
    throw new Error('예상하지 못한 오류');
  };

  const control = new ShakeControl({ audio, requestPermission: throwError });

  assert.equal(await control.turnOn(), ShakeStart.RETRY);
  assert.equal(audio.isHeld, false);

  control.requestPermission = async () => true;
  audio.start = throwError;
  assert.equal(await control.turnOn(), ShakeStart.RETRY);
  assert.equal(audio.isHeld, false);

  audio.start = start;
  assert.equal(await control.turnOn(), ShakeStart.ON);
});

test('준비에 실패해 오디오가 없으면 권한 응답 뒤(사용자 동작 밖)에 새로 만들지 않는다', async () => {
  let isBroken = true;
  const { audio, graphs } = createAudio({
    load: async () => {
      if (isBroken) {
        isBroken = false;

        throw new Error('네트워크 오류');
      }
    },
  });
  const permission = createDeferred();
  const control = new ShakeControl({ audio, requestPermission: () => permission.promise });
  const result = control.turnOn();

  await flush();
  permission.resolve(true);
  assert.equal(await result, ShakeStart.RETRY);
  assert.equal(graphs.length, 1);
});

test('소리를 끄면 오디오 세션을 되돌리되, 바로 다시 켠 세션은 건드리지 않는다', async () => {
  const { audio } = createAudio();

  await audio.start();
  assert.equal(audioSession.type, 'playback');
  audio.stop();
  await tick(100);
  assert.equal(audioSession.type, 'auto');

  await audio.start();
  audio.stop();
  await audio.start();
  await tick(100);
  assert.equal(audioSession.type, 'playback');
});
