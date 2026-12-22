// 흔들기·끌기·누르기를 같은 추 모델에 넣는 입력 계층
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { BellMotion } from '../../assets/BellMotion.js';
import { ClapperModel, LEVELS, STANDARD_GRAVITY } from '../../assets/BellPhysics.js';

const FRAME = 1 / 60;
const LEVEL_NAMES = Object.keys(LEVELS);

const runFrames = (motion, start, duration, handleFrame = () => {}) => {
  const strikes = [];

  for (let t = start; t < start + duration; t += FRAME) {
    handleFrame(t - start);
    strikes.push(...motion.advance(t));
  }

  return strikes;
};

LEVEL_NAMES.forEach((level) => {
  test(`한 번 누르면 울리고 곧 멈춘다: ${level}`, () => {
    const motion = new BellMotion(level);

    motion.press(10);

    const strikes = runFrames(motion, 10, 2);

    assert.ok(strikes.length >= 1);
    assert.ok(strikes[0].timestamp - 10 < 0.15);
    assert.equal(motion.isResting, true);
  });
});

test('누르지 않으면 울리지 않는다', () => {
  const motion = new BellMotion('high');

  assert.equal(motion.isResting, true);
  assert.deepEqual(runFrames(motion, 0, 2), []);
});

test('방울을 잡고 빠르게 흔들면 여러 번 울리고, 천천히 끌면 울리지 않는다', () => {
  const quick = new BellMotion('mid');
  const slow = new BellMotion('mid');

  quick.grab();
  slow.grab();

  const quickStrikes = runFrames(quick, 5, 2, (t) => quick.drag(80 * Math.sin(2 * Math.PI * 4 * t), 0));
  const slowStrikes = runFrames(slow, 5, 2, (t) => slow.drag(80 * Math.sin(2 * Math.PI * 0.4 * t), 0));

  assert.ok(quickStrikes.length >= 8);
  assert.deepEqual(slowStrikes, []);
  assert.equal(quick.isResting, false);
  quick.release();
  runFrames(quick, 7, 3);
  assert.equal(quick.isResting, true);
  assert.deepEqual(quick.offset, { x: 0, y: 0 });
});

test('마우스로 보통 빠르기(2Hz)로 흔들어도 울린다', () => {
  LEVEL_NAMES.forEach((level) => {
    const motion = new BellMotion(level);

    motion.grab();

    const strikes = runFrames(motion, 1, 2, (t) => motion.drag(100 * Math.sin(2 * Math.PI * 2 * t), 0));

    assert.ok(strikes.length >= 4, `${level}: ${strikes.length}`);
  });
});

test('편하게 흔드는 빠르기(80~100px, 1.5~2Hz)면 방향을 바꿀 때마다 한 번 넘게 울린다', () => {
  [
    [1.5, 80],
    [1.5, 100],
    [2, 80],
    [2, 100],
  ].forEach(([rate, distance]) => {
    const motion = new BellMotion('mid');
    const duration = 3;

    motion.grab();

    const strikes = runFrames(motion, 1, duration, (t) => motion.drag(distance * Math.sin(2 * Math.PI * rate * t), 0));

    assert.ok(strikes.length >= rate * 2 * duration, `${rate}Hz ${distance}px: ${strikes.length}`);
  });
});

test('센서 값(m/s²)은 g 로 바꿔 앱의 process 에 넣은 것과 같다', () => {
  LEVEL_NAMES.forEach((level) => {
    const motion = new BellMotion(level);
    const model = new ClapperModel(level);
    let count = 0;

    for (let t = 0; t < 3; t += FRAME) {
      const g = { x: 1.8 * Math.sin(2 * Math.PI * 3.5 * t), y: 0.3 * Math.cos(9 * t), z: 1 };
      const accelerationIncludingGravity = { x: g.x * STANDARD_GRAVITY, y: g.y * STANDARD_GRAVITY, z: g.z * STANDARD_GRAVITY };
      const actual = motion.sense({ acceleration: null, accelerationIncludingGravity }, t);
      const expected = model.process(g.x, g.y, g.z, t);

      assert.equal(actual.length, expected.length);
      expected.forEach((strike, index) => {
        assert.ok(Math.abs(actual[index].timestamp - strike.timestamp) < 1e-9);
        assert.ok(Math.abs(actual[index].velocity - strike.velocity) < 1e-9);
      });
      count += expected.length;
    }

    assert.ok(count > 0);
  });
});

test('중력을 뺀 센서 값은 그대로 processLinear 에 넣은 것과 같다', () => {
  LEVEL_NAMES.forEach((level) => {
    const motion = new BellMotion(level);
    const model = new ClapperModel(level);
    let count = 0;

    for (let t = 0; t < 3; t += FRAME) {
      const acceleration = { x: 15 * Math.sin(2 * Math.PI * 3.5 * t), y: 9 * Math.cos(11 * t), z: 12 * Math.sin(17 * t) };
      const expected = model.processLinear(acceleration.x, acceleration.y, acceleration.z, t);

      assert.deepEqual(motion.sense({ acceleration }, t), expected);
      assert.deepEqual(motion.position, model.position);
      count += expected.length;
    }

    assert.ok(count > 0);
  });
});

test('60Hz 폰 센서: 중력을 뺀 값이 있든 없든 흔들면 울리고 가만히 두면 조용하다', () => {
  const shake = (t) => 2 * STANDARD_GRAVITY * Math.sin(2 * Math.PI * 3.5 * t);

  const inputs = [
    { read: (t) => ({ acceleration: { x: shake(t), y: 0, z: 0 } }), rest: { acceleration: { x: 0, y: 0, z: 0 } } },
    {
      read: (t) => ({ acceleration: { x: null, y: null, z: null }, accelerationIncludingGravity: { x: shake(t), y: 0, z: STANDARD_GRAVITY } }),
      rest: { acceleration: null, accelerationIncludingGravity: { x: 0, y: 0, z: STANDARD_GRAVITY } },
    },
  ];

  inputs.forEach(({ read, rest }) => {
    LEVEL_NAMES.forEach((level) => {
      const shaken = new BellMotion(level);
      const still = new BellMotion(level);
      const strikes = [];

      for (let t = 0; t < 3; t += FRAME) {
        strikes.push(...shaken.sense(read(t), t));
        assert.deepEqual(still.sense(rest, t), []);
      }

      assert.ok(strikes.length >= 6);
    });
  });
});

test('센서 값이 비어 있으면 null 을 돌려주고, 센서가 들어오는 동안에는 가상 시계가 끼어들지 않는다', () => {
  const motion = new BellMotion('mid');

  assert.equal(motion.sense({ acceleration: null, accelerationIncludingGravity: null }, 1), null);
  motion.press(1);

  const strikes = [];

  for (let t = 1; t < 1.5; t += FRAME) {
    strikes.push(...motion.sense({ acceleration: { x: 0, y: 0, z: 0 } }, t));
    assert.deepEqual(motion.advance(t + 0.005), []);
  }

  assert.ok(strikes.length >= 1);
});
