// 흔들기·끌기·누르기를 가속도로 바꿔 추 모델 하나에 넣는다. DOM 에 의존하지 않는다. 시각은 초, 화면 거리는 CSS px.
import { ClapperModel, DEFAULT_LEVEL, STANDARD_GRAVITY } from './BellPhysics.js';

// 센서가 없을 때는 앱의 센서 주기(100Hz)로 직접 샘플을 만든다
const SAMPLE_INTERVAL = 0.01;
const MAX_CATCH_UP = 0.5;
// 센서 값이 이보다 오래 안 오면 센서가 없는 것으로 보고 직접 만든 샘플로 돌아간다
const SENSOR_TIMEOUT = 0.5;

// 누르기: 80ms 동안 밀었다 놓는 반파 사인 펄스. '조용히'에서도 한 번은 부딪히는 세기다.
const PRESS_DURATION = 0.08;
const PRESS_PEAK = 2.4 * STANDARD_GRAVITY;

// 끌기: 방울이 손(포인터)에 뻣뻣한 스프링으로 붙어 따라온다고 보고, 따라오는 방울의 가속도를 쓴다.
// 포인터 좌표를 그대로 두 번 미분하면 이벤트 간격의 들쭉날쭉함이 큰 가속도로 튄다.
const HELD_FREQUENCY = 12;
const RELEASED_FREQUENCY = 3;
const HAND_SUBSTEPS = 4;
// CSS 1px = 1/96 인치. 화면에서는 손목만 움직여 폰을 흔들 때보다 이동 거리가 짧으므로 8배로 친다.
const HAND_SCALE = 8;
const METERS_PER_PIXEL = (0.0254 / 96) * HAND_SCALE;
const MAX_OFFSET = 48;

const REST_PIXELS = 0.2;
const REST_PIXELS_PER_SECOND = 2;
const REST_METERS = 0.0001;
const REST_METERS_PER_SECOND = 0.002;

const hasAxes = (value) => Boolean(value) && ['x', 'y', 'z'].every((axis) => Number.isFinite(value[axis]));

export class BellMotion {
  constructor(level = DEFAULT_LEVEL) {
    this.model = new ClapperModel(level);
    this.reset();
  }

  get level() {
    return this.model.level;
  }

  set level(value) {
    this.model.level = value;
  }

  // 방울 중심에서 추까지 (m)
  get position() {
    return this.model.position;
  }

  // 화면에서 방울이 끌려간 거리 (px). 멀리 끌수록 덜 따라간다.
  get offset() {
    const { x, y } = this.hand;
    const distance = Math.hypot(x, y);

    if (distance === 0) {
      return { x: 0, y: 0 };
    }

    const scale = (MAX_OFFSET * Math.tanh(distance / MAX_OFFSET)) / distance;

    return { x: x * scale, y: y * scale };
  }

  get isResting() {
    const { position, velocity } = this.model;

    return (
      !this.isHeld &&
      this.pressTimestamp === null &&
      this.isHandResting() &&
      Math.hypot(position.x, position.y, position.z) < REST_METERS &&
      Math.hypot(velocity.x, velocity.y, velocity.z) < REST_METERS_PER_SECOND
    );
  }

  reset() {
    this.model.reset();
    this.clock = -Infinity;
    this.sensorTimestamp = -Infinity;
    this.hasLinearSensor = null;
    this.pressTimestamp = null;
    this.isHeld = false;
    this.target = { x: 0, y: 0 };
    this.hand = { x: 0, y: 0, velocityX: 0, velocityY: 0 };
  }

  press(timestamp) {
    this.pressTimestamp = timestamp;
  }

  grab() {
    this.isHeld = true;
    this.target = { x: 0, y: 0 };
  }

  // 잡은 자리에서 움직인 거리 (px, 아래쪽이 +y)
  drag(x, y) {
    this.target = { x, y };
  }

  // 놓으면 화면에 보이던 자리에서 가운데로 되돌아간다
  release() {
    this.hand = { ...this.hand, ...this.offset };
    this.isHeld = false;
    this.target = { x: 0, y: 0 };
  }

  // devicemotion 값 하나. 쓸 수 있는 값이 없으면 null, 있으면 이 샘플에서 난 타격을 돌려준다.
  // iOS 와 Android 는 부호가 반대지만 추 모델은 방향에 대칭이라 소리는 같다.
  sense({ acceleration, accelerationIncludingGravity }, timestamp) {
    const hasLinearSensor = hasAxes(acceleration);

    if (!hasLinearSensor && !hasAxes(accelerationIncludingGravity)) {
      return null;
    }

    if (hasLinearSensor !== this.hasLinearSensor) {
      this.model.reset();
      this.hasLinearSensor = hasLinearSensor;
    }

    const input = this.advanceInput(timestamp);

    this.sensorTimestamp = timestamp;

    if (hasLinearSensor) {
      return this.model.processLinear(acceleration.x + input.x, acceleration.y + input.y, acceleration.z, timestamp);
    }

    // 웹은 m/s², 앱의 입력은 g
    return this.model.process(
      (accelerationIncludingGravity.x + input.x) / STANDARD_GRAVITY,
      (accelerationIncludingGravity.y + input.y) / STANDARD_GRAVITY,
      accelerationIncludingGravity.z / STANDARD_GRAVITY,
      timestamp,
    );
  }

  // 화면 프레임마다 부른다. 센서가 들어오는 동안에는 센서가 시계 역할을 하므로 아무것도 하지 않는다.
  advance(timestamp) {
    if (timestamp - this.sensorTimestamp < SENSOR_TIMEOUT) {
      return [];
    }

    if (this.hasLinearSensor !== null) {
      this.model.reset();
      this.hasLinearSensor = null;
    }

    const strikes = [];

    if (timestamp - this.clock > MAX_CATCH_UP) {
      this.clock = timestamp - SAMPLE_INTERVAL;
    }

    while (this.clock + SAMPLE_INTERVAL <= timestamp) {
      const next = this.clock + SAMPLE_INTERVAL;
      const input = this.advanceInput(next);

      strikes.push(...this.model.processLinear(input.x, input.y, 0, next));
    }

    return strikes;
  }

  // 손과 누르기가 방울에 주는 가속도 (m/s², 위쪽이 +y)
  advanceInput(timestamp) {
    const elapsed = Math.min(Math.max(timestamp - this.clock, 0), SAMPLE_INTERVAL * 5);

    this.clock = timestamp;

    const hand = this.advanceHand(elapsed);

    return { x: hand.x + this.getPressAcceleration(timestamp), y: -hand.y };
  }

  getPressAcceleration(timestamp) {
    if (this.pressTimestamp === null) {
      return 0;
    }

    const progress = (timestamp - this.pressTimestamp) / PRESS_DURATION;

    if (progress >= 1) {
      this.pressTimestamp = null;

      return 0;
    }

    return progress > 0 ? PRESS_PEAK * Math.sin(Math.PI * progress) : 0;
  }

  // 임계 감쇠 스프링으로 손을 따라가고, 이 구간의 평균 가속도를 돌려준다
  advanceHand(elapsed) {
    if (elapsed === 0 || (!this.isHeld && this.isHandResting())) {
      if (!this.isHeld) {
        this.hand = { x: 0, y: 0, velocityX: 0, velocityY: 0 };
      }

      return { x: 0, y: 0 };
    }

    const { hand, target } = this;
    const omega = 2 * Math.PI * (this.isHeld ? HELD_FREQUENCY : RELEASED_FREQUENCY);
    const steps = HAND_SUBSTEPS * Math.ceil(elapsed / SAMPLE_INTERVAL - 1e-9);
    const h = elapsed / steps;
    const { velocityX, velocityY } = hand;

    for (let step = 0; step < steps; step += 1) {
      hand.velocityX += (omega * omega * (target.x - hand.x) - 2 * omega * hand.velocityX) * h;
      hand.velocityY += (omega * omega * (target.y - hand.y) - 2 * omega * hand.velocityY) * h;
      hand.x += hand.velocityX * h;
      hand.y += hand.velocityY * h;
    }

    return {
      x: ((hand.velocityX - velocityX) / elapsed) * METERS_PER_PIXEL,
      y: ((hand.velocityY - velocityY) / elapsed) * METERS_PER_PIXEL,
    };
  }

  isHandResting() {
    const { x, y, velocityX, velocityY } = this.hand;

    return Math.hypot(x, y) < REST_PIXELS && Math.hypot(velocityX, velocityY) < REST_PIXELS_PER_SECOND;
  }
}
