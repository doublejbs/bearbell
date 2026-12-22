// tools/BuildSite.mjs 가 assets/BellPhysics.js 와 tools/BellWorkletProcessor.js 로 만든 파일. 직접 고치지 않는다.

// 방울의 물리와 소리. 앱의 ClapperModel.swift · ModalBellSynth.swift 를 상수와 식 그대로 옮겼다.
// DOM 과 Web Audio 에 의존하지 않는다. 원본과 같은지는 tools/__tests__/BellPhysics.test.mjs 가 확인한다.
// tools/BuildSite.mjs 가 이 파일로 BellWorklet.js 도 만든다. 그래서 import 와 여러 줄 export 를 쓰지 않는다.

const STANDARD_GRAVITY = 9.80665;
const GRAVITY_TIME_CONSTANT = 0.25;
const MAX_SAMPLE_INTERVAL = 0.05;
// 이보다 오래 끊기거나 시계가 이만큼 되돌아가면 처음 상태로 돌린다
const RESET_SAMPLE_INTERVAL = 0.5;

const NATURAL_FREQUENCY = 4;
const MAX_SUBSTEP = 0.0025;
const MIN_STRIKE_INTERVAL = 0.02;

const OMEGA = 2 * Math.PI * NATURAL_FREQUENCY;
const STIFFNESS = OMEGA * OMEGA;

// 울림 정도: 추와 벽 사이 간격(m), 소리가 나는 최소 충돌 속도(m/s), 감쇠비, 반발계수
const LEVELS = Object.freeze({
  high: Object.freeze({ gap: 0.009, minVelocity: 0.15, dampingRatio: 0.2, restitution: 0.3 }),
  mid: Object.freeze({ gap: 0.013, minVelocity: 0.22, dampingRatio: 0.3, restitution: 0.2 }),
  low: Object.freeze({ gap: 0.017, minVelocity: 0.3, dampingRatio: 0.4, restitution: 0.15 }),
});

const DEFAULT_LEVEL = 'mid';

const REFERENCE_VELOCITY = 0.6;
const MIN_LOUDNESS = 0.12;
const LOUDNESS_EXPONENT = 0.8;

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

// 충돌 속도 → 합성기에 넣는 세기와 밝기
const getStrikeLoudness = (velocity, level) => {
  const { minVelocity } = LEVELS[level];
  const ratio = (velocity - minVelocity) / (REFERENCE_VELOCITY - minVelocity);
  const brightness = Number.isNaN(ratio) ? 0 : clamp(ratio, 0, 1);

  return {
    loudness: MIN_LOUDNESS + (1 - MIN_LOUDNESS) * brightness ** LOUDNESS_EXPONENT,
    brightness,
  };
};

// 폰과 함께 움직이는 방울 안에서 스프링과 감쇠로 매달린 추
class ClapperModel {
  constructor(level = DEFAULT_LEVEL) {
    // 바꾸면 다음 샘플부터 적용되고 추의 상태는 이어진다
    this.level = level;
    this.reset();
  }

  reset() {
    this.hasSample = false;
    this.lastTimestamp = 0;
    this.lastStrikeTimestamp = -Infinity;
    this.gravity = { x: 0, y: 0, z: 0 };
    this.restClapper();
  }

  // 중력이 섞인 가속도(g)와 시각(초). 앱의 process 와 같다.
  process(x, y, z, timestamp) {
    const dt = this.beginSample(x, y, z, timestamp);

    if (dt === 0) {
      return [];
    }

    const { gravity } = this;
    const alpha = 1 - Math.exp(-dt / GRAVITY_TIME_CONSTANT);

    gravity.x += (x - gravity.x) * alpha;
    gravity.y += (y - gravity.y) * alpha;
    gravity.z += (z - gravity.z) * alpha;

    return this.integrate(
      (x - gravity.x) * STANDARD_GRAVITY,
      (y - gravity.y) * STANDARD_GRAVITY,
      (z - gravity.z) * STANDARD_GRAVITY,
      dt,
      timestamp,
    );
  }

  // 원본에 없는 입구: 중력을 이미 뺀 가속도(m/s²)를 받는다. 중력 제거만 건너뛰고 나머지는 process 와 같다.
  processLinear(x, y, z, timestamp) {
    const dt = this.beginSample(x, y, z, timestamp);

    if (dt === 0) {
      return [];
    }

    return this.integrate(x, y, z, dt, timestamp);
  }

  // 적분할 시간(초). 이 샘플로 적분할 것이 없으면 0 이다.
  beginSample(x, y, z, timestamp) {
    if (![x, y, z, timestamp].every(Number.isFinite)) {
      return 0;
    }

    const rawInterval = timestamp - this.lastTimestamp;

    if (!this.hasSample || Math.abs(rawInterval) > RESET_SAMPLE_INTERVAL) {
      this.reset();
      this.hasSample = true;
      this.lastTimestamp = timestamp;
      this.gravity = { x, y, z };

      return 0;
    }

    if (rawInterval <= 0) {
      return 0;
    }

    this.lastTimestamp = timestamp;

    return Math.min(rawInterval, MAX_SAMPLE_INTERVAL);
  }

  integrate(endX, endY, endZ, dt, timestamp) {
    const { position, velocity, linear } = this;
    const { gap, minVelocity, dampingRatio, restitution } = LEVELS[this.level];
    const damping = 2 * dampingRatio * OMEGA;
    const bounce = 1 + restitution;
    const steps = Math.max(1, Math.ceil(dt / MAX_SUBSTEP - 1e-9));
    const h = dt / steps;
    const strikes = [];

    for (let step = 1; step <= steps; step += 1) {
      const fraction = step / steps;
      const linX = linear.x + (endX - linear.x) * fraction;
      const linY = linear.y + (endY - linear.y) * fraction;
      const linZ = linear.z + (endZ - linear.z) * fraction;

      velocity.x += (-STIFFNESS * position.x - damping * velocity.x - linX) * h;
      velocity.y += (-STIFFNESS * position.y - damping * velocity.y - linY) * h;
      velocity.z += (-STIFFNESS * position.z - damping * velocity.z - linZ) * h;
      position.x += velocity.x * h;
      position.y += velocity.y * h;
      position.z += velocity.z * h;

      const radius = Math.sqrt(position.x * position.x + position.y * position.y + position.z * position.z);

      if (radius <= gap) {
        continue;
      }

      const nx = position.x / radius;
      const ny = position.y / radius;
      const nz = position.z / radius;
      const normalVelocity = velocity.x * nx + velocity.y * ny + velocity.z * nz;

      position.x = nx * gap;
      position.y = ny * gap;
      position.z = nz * gap;

      if (normalVelocity <= 0) {
        continue;
      }

      const impulse = bounce * normalVelocity;

      velocity.x -= impulse * nx;
      velocity.y -= impulse * ny;
      velocity.z -= impulse * nz;

      const strikeTimestamp = timestamp - (steps - step) * h;

      if (normalVelocity >= minVelocity && strikeTimestamp - this.lastStrikeTimestamp >= MIN_STRIKE_INTERVAL) {
        this.lastStrikeTimestamp = strikeTimestamp;
        strikes.push({ timestamp: strikeTimestamp, velocity: normalVelocity });
      }
    }

    this.linear = { x: endX, y: endY, z: endZ };

    return strikes;
  }

  restClapper() {
    this.linear = { x: 0, y: 0, z: 0 };
    this.position = { x: 0, y: 0, z: 0 };
    this.velocity = { x: 0, y: 0, z: 0 };
  }
}

const FUNDAMENTAL_HZ = 2100;
// 배음: 주파수 비, 진폭, 감쇠 시간(초)
const MODES = [
  { ratio: 1, amplitude: 1, decay: 0.9 },
  { ratio: 1.003, amplitude: 0.35, decay: 0.9 },
  { ratio: 2.76, amplitude: 0.55, decay: 0.45 },
  { ratio: 5.4, amplitude: 0.3, decay: 0.25 },
  { ratio: 8.93, amplitude: 0.15, decay: 0.12 },
];
// 이 배음부터는 세게 부딪힐수록 커진다
const FIRST_BRIGHT_MODE = 2;
const BRIGHT_BASE_WEIGHT = 0.4;
const BRIGHT_GAIN_WEIGHT = 0.6;

const CLICK_DURATION_SECONDS = 0.004;
const CLICK_AMPLITUDE = 0.3;
const CLICK_DECAY_SECONDS = 0.003;
const CLICK_SEED = 0x9e3779b9;

const MASTER = 0.36;
const LIMITER_KNEE = 0.9;
const LIMITER_RANGE = 0.1;
const OUTPUT_CEILING = 0.999;
const SILENCE_ENERGY = 1e-9;
const PENDING_CAPACITY = 64;

const limitSample = (sample) => {
  const magnitude = Math.abs(sample);

  if (magnitude <= LIMITER_KNEE) {
    return sample;
  }

  const limited = Math.min(LIMITER_KNEE + LIMITER_RANGE * Math.tanh((magnitude - LIMITER_KNEE) / LIMITER_RANGE), OUTPUT_CEILING);

  return sample < 0 ? -limited : limited;
};

// 타격마다 다섯 배음에 에너지를 더하는 실시간 합성기.
// 원본의 잠금은 옮기지 않았다. 워클릿에서는 strike 와 render 가 같은 스레드에서 차례로 불린다.
class ModalBellSynth {
  constructor(sampleRate) {
    this.modes = MODES.map(({ ratio, amplitude, decay }, index) => {
      const radius = Math.exp(-1 / (decay * sampleRate));
      const phase = (2 * Math.PI * FUNDAMENTAL_HZ * ratio) / sampleRate;

      return {
        coefficientRe: radius * Math.cos(phase),
        coefficientIm: radius * Math.sin(phase),
        gain: amplitude,
        isBright: index >= FIRST_BRIGHT_MODE,
        re: 0,
        im: 0,
      };
    });
    this.clickFrames = Math.round(CLICK_DURATION_SECONDS * sampleRate);
    this.clickDecay = Math.exp(-1 / (CLICK_DECAY_SECONDS * sampleRate));
    this.clickAmplitude = 0;
    this.clickRemaining = 0;
    this.noiseState = CLICK_SEED;
    this.isRenderSilent = true;
    this.pending = [];
  }

  get isSilent() {
    return this.isRenderSilent && this.pending.length === 0;
  }

  // 다음 render 가 시작될 때 적용된다
  strike(loudness, brightness) {
    if (!Number.isFinite(loudness) || !Number.isFinite(brightness) || this.pending.length >= PENDING_CAPACITY) {
      return;
    }

    this.pending.push({ loudness: Math.max(loudness, 0), brightness: clamp(brightness, 0, 1) });
  }

  render(buffer) {
    this.pending.forEach((strike) => this.excite(strike));
    this.pending.length = 0;

    if (this.isRenderSilent) {
      buffer.fill(0);

      return;
    }

    for (let frame = 0; frame < buffer.length; frame += 1) {
      let sum = 0;

      for (const mode of this.modes) {
        const re = mode.re * mode.coefficientRe - mode.im * mode.coefficientIm;
        const im = mode.re * mode.coefficientIm + mode.im * mode.coefficientRe;

        mode.re = re;
        mode.im = im;
        sum += im;
      }

      let sample = MASTER * sum;

      if (this.clickRemaining > 0) {
        sample += this.clickAmplitude * this.nextNoise();
        this.clickAmplitude *= this.clickDecay;
        this.clickRemaining -= 1;

        if (this.clickRemaining === 0) {
          this.clickAmplitude = 0;
        }
      }

      buffer[frame] = limitSample(sample);
    }

    this.updateSilence();
  }

  excite({ loudness, brightness }) {
    const brightWeight = BRIGHT_BASE_WEIGHT + BRIGHT_GAIN_WEIGHT * brightness;

    this.modes.forEach((mode) => {
      mode.im += loudness * mode.gain * (mode.isBright ? brightWeight : 1);
    });
    this.clickAmplitude += CLICK_AMPLITUDE * loudness;
    this.clickRemaining = this.clickFrames;
    this.isRenderSilent = false;
  }

  updateSilence() {
    if (this.clickRemaining > 0) {
      return;
    }

    const energy = this.modes.reduce((sum, { re, im }) => sum + re * re + im * im, 0);

    if (energy >= SILENCE_ENERGY) {
      return;
    }

    this.modes.forEach((mode) => {
      mode.re = 0;
      mode.im = 0;
    });
    this.clickAmplitude = 0;
    this.isRenderSilent = true;
  }

  // xorshift32 → [-1, 1). 인스턴스마다 같은 순서로 나온다.
  nextNoise() {
    let state = this.noiseState;

    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    this.noiseState = state >>> 0;

    return this.noiseState / 2147483648 - 1;
  }
}

// AudioWorklet 쪽 껍데기. 빌드가 BellPhysics.js 뒤에 붙여 assets/BellWorklet.js 를 만든다.
class BellProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.synth = new ModalBellSynth(sampleRate);
    this.port.onmessage = ({ data }) => this.synth.strike(data.loudness, data.brightness);
  }

  // 출력은 모노 하나다 (BellAudio.js 의 outputChannelCount)
  process(inputs, [channels]) {
    this.synth.render(channels[0]);

    return true;
  }
}

registerProcessor('bell', BellProcessor);
