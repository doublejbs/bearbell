// 앱의 Swift 원본에서 뽑은 기준 벡터와 웹 포팅을 비교한다 (fixtures 는 GenerateFixtures.sh 로 만든다)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createContext, runInContext } from 'node:vm';

import { ClapperModel, LEVELS, ModalBellSynth, getStrikeLoudness } from '../../assets/BellPhysics.js';

const TIME_TOLERANCE = 1e-9;
const VELOCITY_RELATIVE_TOLERANCE = 1e-6;
const SAMPLE_TOLERANCE = 1e-4;

const readFixture = (name) => JSON.parse(readFileSync(new URL(`fixtures/${name}`, import.meta.url), 'utf8'));

const clapper = readFixture('ClapperVectors.json');
const synthesis = readFixture('SynthVectors.json');

const runModel = (samples, level) => {
  const model = new ClapperModel(level);

  return samples.flatMap(([t, x, y, z]) => model.process(x, y, z, t));
};

const getMaxDifference = (actual, expected) => {
  assert.equal(actual.length, expected.length);

  return expected.reduce((max, value, index) => Math.max(max, Math.abs(actual[index] - value)), 0);
};

clapper.cases.forEach(({ name, samples, strikes }) => {
  Object.entries(strikes).forEach(([level, expected]) => {
    test(`추 모델이 Swift 원본과 같다: ${name} / ${level}`, (t) => {
      const actual = runModel(samples, level);

      assert.equal(actual.length, expected.length);

      let maxTime = 0;
      let maxVelocity = 0;

      expected.forEach(([timestamp, velocity, loudness, brightness], index) => {
        const strike = actual[index];
        const mapped = getStrikeLoudness(strike.velocity, level);

        maxTime = Math.max(maxTime, Math.abs(strike.timestamp - timestamp));
        maxVelocity = Math.max(maxVelocity, Math.abs(strike.velocity - velocity) / velocity);
        assert.ok(Math.abs(mapped.loudness - loudness) <= VELOCITY_RELATIVE_TOLERANCE * loudness);
        assert.ok(Math.abs(mapped.brightness - brightness) <= VELOCITY_RELATIVE_TOLERANCE);
      });

      t.diagnostic(`타격 ${expected.length}번, 시각 오차 ${maxTime}, 세기 상대 오차 ${maxVelocity}`);
      assert.ok(maxTime <= TIME_TOLERANCE);
      assert.ok(maxVelocity <= VELOCITY_RELATIVE_TOLERANCE);
    });
  });
});

test('기준 벡터에 실제 타격이 들어 있다', () => {
  const byName = Object.fromEntries(clapper.cases.map((item) => [item.name, item.strikes]));

  assert.ok(byName.walking.high.length > 0);
  assert.ok(byName.walking.mid.length > 0);
  Object.keys(LEVELS).forEach((level) => assert.ok(byName.shaking[level].length > 0));
});

const assertSameStrikes = (actual, expected) => {
  assert.equal(actual.length, expected.length);
  expected.forEach(([timestamp, velocity], index) => {
    assert.ok(Math.abs(actual[index].timestamp - timestamp) <= TIME_TOLERANCE);
    assert.ok(Math.abs(actual[index].velocity - velocity) <= VELOCITY_RELATIVE_TOLERANCE * velocity);
  });
};

Object.entries(clapper.linear.strikes).forEach(([level, expected]) => {
  test(`중력을 뺀 입력(m/s²)도 Swift 원본과 같다: ${level}`, () => {
    const model = new ClapperModel(level);

    assert.ok(expected.length > 0);
    assertSameStrikes(
      clapper.linear.samples.flatMap(([t, x, y, z]) => model.processLinear(x, y, z, t)),
      expected,
    );
  });
});

test('도중에 울림 정도를 바꿔도 Swift 원본과 같다', () => {
  const { samples, changes, strikes } = clapper.levelChange;
  const levels = new Map(changes);
  const model = new ClapperModel();

  const actual = samples.flatMap(([t, x, y, z], index) => {
    model.level = levels.get(index) ?? model.level;

    return model.process(x, y, z, t);
  });

  assert.ok(strikes.length > 0);
  assertSameStrikes(actual, strikes);
});

[...synthesis.runs, { ...synthesis.overflow, note: ' (대기열 초과)' }].forEach(({ sampleRate, strikes, samples, silentBlock, note = '' }) => {
  test(`합성기가 Swift 원본과 같다: ${sampleRate}Hz${note}`, (t) => {
    const synth = new ModalBellSynth(sampleRate);
    const block = new Float32Array(synthesis.blockFrames);
    const actual = [];

    for (let index = 0; index <= silentBlock; index += 1) {
      strikes.filter(([at]) => at === index).forEach(([, loudness, brightness]) => synth.strike(loudness, brightness));
      assert.equal(index > 0 && synth.isSilent, false);
      synth.render(block);

      if (actual.length < samples.length) {
        actual.push(...block);
      }
    }

    const difference = getMaxDifference(actual, samples);

    t.diagnostic(`샘플 ${samples.length}개, 절대 오차 최댓값 ${difference}`);
    assert.ok(difference <= SAMPLE_TOLERANCE);
    assert.equal(synth.isSilent, true);
  });
});

// 워클릿 파일은 빌드가 BellPhysics.js 로부터 만든다. 브라우저 없이 전역만 흉내 내어 같은 소리인지 본다.
test('워클릿이 메시지로 받은 타격을 같은 샘플로 만든다', () => {
  const [run] = synthesis.runs;
  const registered = new Map();

  class AudioWorkletProcessor {
    port = { onmessage: null };
  }

  const context = createContext({
    AudioWorkletProcessor,
    sampleRate: run.sampleRate,
    registerProcessor: (name, processor) => registered.set(name, processor),
  });

  runInContext(readFileSync(new URL('../../assets/BellWorklet.js', import.meta.url), 'utf8'), context);

  const Processor = registered.get('bell');
  const processor = new Processor();
  const actual = [];

  for (let index = 0; actual.length < run.samples.length; index += 1) {
    const channel = new Float32Array(synthesis.blockFrames);

    run.strikes
      .filter(([at]) => at === index)
      .forEach(([, loudness, brightness]) => processor.port.onmessage({ data: { loudness, brightness } }));

    assert.equal(processor.process([], [[channel]]), true);
    actual.push(...channel);
  }

  assert.ok(getMaxDifference(actual, run.samples) <= SAMPLE_TOLERANCE);
});

test('합성기는 유한수가 아닌 타격을 무시하고 출력은 1을 넘지 않는다', () => {
  const synth = new ModalBellSynth(48000);
  const block = new Float32Array(4096);

  synth.strike(NaN, 0.5);
  synth.strike(1, Infinity);
  assert.equal(synth.isSilent, true);

  Array.from({ length: 100 }).forEach(() => synth.strike(5, 3));
  synth.render(block);
  assert.ok(block.every((sample) => Math.abs(sample) < 1));
  assert.ok(block.some((sample) => Math.abs(sample) > 0.9));
});

test('정지 입력에서는 타격이 없다', () => {
  Object.keys(LEVELS).forEach((level) => {
    const gravityModel = new ClapperModel(level);
    const linearModel = new ClapperModel(level);

    for (let index = 0; index < 1000; index += 1) {
      assert.deepEqual(gravityModel.process(0.6, 0, -0.8, index / 60), []);
      assert.deepEqual(linearModel.processLinear(0, 0, 0, index / 60), []);
    }
  });
});

[60, 30, 15, 4].forEach((rate) => {
  test(`센서 간격이 길어도 값이 발산하지 않는다: ${rate}Hz`, () => {
    Object.entries(LEVELS).forEach(([level, { gap }]) => {
      ['process', 'processLinear'].forEach((method) => {
        const model = new ClapperModel(level);

        for (let index = 0; index < rate * 20; index += 1) {
          const t = index / rate;
          const strikes = model[method](80 * Math.sin(23 * t), index % 2 ? 60 : -60, 40 * Math.cos(9 * t), t);
          const { x, y, z } = model.position;

          assert.ok(Math.hypot(x, y, z) <= gap * (1 + 1e-9));
          assert.ok(strikes.every(({ timestamp, velocity }) => Number.isFinite(timestamp) && Number.isFinite(velocity)));
        }
      });
    });
  });
});

test('유한수가 아닌 센서 값은 무시한다', () => {
  const model = new ClapperModel('mid');

  model.process(0, 0, 1, 0);
  assert.deepEqual(model.process(NaN, 0, 1, 0.01), []);
  assert.deepEqual(model.process(0, 0, 1, Infinity), []);
  assert.deepEqual(model.position, { x: 0, y: 0, z: 0 });
});
