// 소개 페이지의 곰 버튼과 체험 페이지의 방울. 누르기·끌기·흔들기를 추 모델에 넣고, 추가 벽에 부딪힐 때 소리를 낸다.
// 문구는 HTML 의 data-* 에 있다. 센서 값은 이 페이지 안에서만 쓰고 저장하거나 보내지 않는다.
import { AudioStart, BellAudio, isAudioSupported } from './BellAudio.js';
import { BellMotion } from './BellMotion.js';
import { DEFAULT_LEVEL, LEVELS, getStrikeLoudness } from './BellPhysics.js';
import { DragTracker } from './DragTracker.js';
import { ShakeControl, ShakeStart } from './ShakeControl.js';

const WAVE_INTERVAL = 0.3;
const SENSOR_WAIT_MS = 1500;
// 방울 그림: 안쪽 벽의 반지름과, 가장 넓은 간격(조용히)이 44 가 되는 배율
const WALL_RADIUS = 64;
const DRAWING_SCALE = 44 / LEVELS.low.gap;
// 끌 때 방울 그림이 판의 글씨와 테두리를 덮지 않게 줄여 그린다. 소리 계산에 쓰는 움직임은 그대로다.
const SWING_SCALE = 0.4;
const BELL_CENTER = { x: 140, y: 172 };
const STILL = { position: { x: 0, y: 0 }, offset: { x: 0, y: 0 } };

const bell = document.getElementById('bell');
const controls = document.getElementById('controls');
const guide = document.getElementById('guide');
const shakeButton = document.getElementById('shake');
const status = document.getElementById('status');
// 체험 페이지에만 있다
const swing = document.getElementById('swing');
const clapper = document.getElementById('clapper');
const cord = document.getElementById('cord');
const levelInputs = [...document.querySelectorAll('input[name="level"]')];

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const audio = new BellAudio();
const motion = new BellMotion(levelInputs.find((input) => input.checked)?.value ?? DEFAULT_LEVEL);

// 홈의 곰은 화면을 거의 채워서 터치로 끌면 스크롤이어야 한다. 끌기는 방울이 있는 체험 페이지에서만 터치로도 받는다.
const tracker = new DragTracker({ acceptsTouch: Boolean(swing) });

let hasSensorValue = false;
let sensorTimer = 0;
let frameRequest = 0;
let lastWave = -Infinity;

const getNow = () => performance.now() / 1000;

const showStatus = (key) => {
  status.dataset.shown = key;
  status.textContent = key ? status.dataset[key] : '';
};

const draw = () => {
  if (!clapper) {
    return;
  }

  const { gap } = LEVELS[motion.level];

  // 간격이 넓을수록 추를 작게 그린다. 실제 계산의 간격과 같은 비율이다.
  clapper.setAttribute('r', WALL_RADIUS - gap * DRAWING_SCALE);

  // 움직임을 줄이는 설정이면 가운데에 멈춘 그림만 두고 소리만 낸다
  const { position, offset } = reducedMotion.matches ? STILL : motion;
  const x = position.x * DRAWING_SCALE;
  const y = -position.y * DRAWING_SCALE;

  swing.setAttribute('transform', `translate(${(offset.x * SWING_SCALE).toFixed(2)} ${(offset.y * SWING_SCALE).toFixed(2)})`);
  clapper.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)})`);
  cord.setAttribute('x2', (BELL_CENTER.x + x).toFixed(2));
  cord.setAttribute('y2', (BELL_CENTER.y + y).toFixed(2));
};

const playStrikes = (strikes) => {
  strikes.forEach(({ velocity }) => {
    const { loudness, brightness } = getStrikeLoudness(velocity, motion.level);

    audio.strike(loudness, brightness);
  });

  const now = getNow();

  if (strikes.length === 0 || now - lastWave < WAVE_INTERVAL) {
    return;
  }

  lastWave = now;
  bell.classList.remove('ring');
  bell.getBoundingClientRect();
  bell.classList.add('ring');
};

const handleFrame = () => {
  playStrikes(motion.advance(getNow()));
  draw();

  if (shakeControl.isOn || !motion.isResting) {
    frameRequest = requestAnimationFrame(handleFrame);

    return;
  }

  frameRequest = 0;
  audio.suspendWhenIdle();
};

const startFrames = () => {
  if (frameRequest === 0) {
    frameRequest = requestAnimationFrame(handleFrame);
  }
};

const handleMotion = (event) => {
  const strikes = motion.sense(event, event.timeStamp / 1000);

  if (strikes === null) {
    return;
  }

  if (!hasSensorValue) {
    hasSensorValue = true;
    showStatus('ready');
  }

  playStrikes(strikes);
};

const requestMotion = async () => {
  if (typeof DeviceMotionEvent.requestPermission !== 'function') {
    return true;
  }

  try {
    return (await DeviceMotionEvent.requestPermission()) === 'granted';
  } catch (error) {
    return false;
  }
};

const shakeControl = new ShakeControl({ audio, requestPermission: requestMotion });

const startShaking = () => {
  hasSensorValue = false;
  window.addEventListener('devicemotion', handleMotion);
  shakeButton.textContent = shakeButton.dataset.on;
  showStatus('ready');
  startFrames();

  sensorTimer = setTimeout(() => {
    if (!hasSensorValue) {
      showStatus('nosensor');
    }
  }, SENSOR_WAIT_MS);
};

const stopAll = () => {
  shakeControl.turnOff();
  tracker.reset();
  clearTimeout(sensorTimer);
  window.removeEventListener('devicemotion', handleMotion);
  cancelAnimationFrame(frameRequest);
  frameRequest = 0;
  audio.stop();
  motion.reset();
  draw();
  shakeButton.textContent = shakeButton.dataset.off;
  showStatus('');
};

// 소리를 낼 수 있으면 true. 준비하지 못하면 모두 멈추고 다시 눌러 달라고 알린다.
// canWait: 끌기 도중처럼 아직 사용자 동작으로 치지 않을 수 있는 때. 시작이 늦어도 실패로 보지 않는다.
const startAudio = async ({ canWait = false } = {}) => {
  const result = await audio.start();

  if (result === AudioStart.RUNNING) {
    if (status.dataset.shown === 'retry') {
      showStatus('');
    }

    return true;
  }

  if (result === AudioStart.FAILED || (result === AudioStart.BLOCKED && !canWait)) {
    stopAll();
    showStatus('retry');
  }

  return false;
};

const handleShakeClick = async () => {
  if (shakeControl.isOn) {
    stopAll();

    return;
  }

  const result = await shakeControl.turnOn();

  if (result === ShakeStart.ON) {
    startShaking();
  }

  if (result === ShakeStart.DENIED) {
    showStatus('denied');
  }

  if (result === ShakeStart.RETRY) {
    showStatus('retry');
  }
};

// 마우스·터치·키보드(Enter·Space) 모두 click 으로 온다
const handleBellClick = async (event) => {
  if (tracker.shouldIgnoreClick(event)) {
    return;
  }

  if (await startAudio()) {
    motion.press(getNow());
    startFrames();
  }
};

const handlePointerDown = (event) => {
  if (!tracker.begin(event)) {
    return;
  }

  // 앞의 끌기가 끝난 이벤트를 놓쳤으면 방울이 잡힌 채로 남아 있다
  motion.release();
  bell.setPointerCapture(event.pointerId);

  // 끌기 시작부터 들리게 미리 준비한다. 터치는 이때 사용자 동작으로 치지 않으므로 끌기 시작 뒤에 준비한다.
  if (event.pointerType === 'mouse') {
    startAudio({ canWait: true });
  }
};

const releaseBell = (event) => {
  if (!tracker.end(event)) {
    return false;
  }

  motion.release();
  startFrames();

  return true;
};

const handlePointerMove = (event) => {
  if (tracker.isReleased(event)) {
    releaseBell(event);

    return;
  }

  const drag = tracker.move(event);

  if (!drag) {
    return;
  }

  if (drag.isStart) {
    // 터치는 손을 떼기 전까지 사용자 동작으로 치지 않는 브라우저가 있어, 첫 끌기는 손을 뗀 뒤부터 들릴 수 있다
    startAudio({ canWait: true });
    motion.grab();
    startFrames();
  }

  motion.drag(drag.x, drag.y);
};

const handlePointerUp = (event) => {
  if (releaseBell(event)) {
    startAudio();
  }
};

const handleLevelChange = (event) => {
  motion.level = event.target.value;
  draw();
};

const handleVisibilityChange = () => {
  if (document.hidden) {
    stopAll();
  }
};

const handleWaveEnd = () => bell.classList.remove('ring');

const initialize = () => {
  if (!isAudioSupported()) {
    controls.hidden = true;

    if (guide) {
      guide.hidden = true;
    }

    showStatus('unsupported');

    return;
  }

  bell.disabled = false;
  bell.addEventListener('click', handleBellClick);
  bell.addEventListener('pointerdown', handlePointerDown);
  bell.addEventListener('pointermove', handlePointerMove);
  bell.addEventListener('pointerup', handlePointerUp);
  bell.addEventListener('pointercancel', releaseBell);
  bell.addEventListener('animationend', handleWaveEnd);
  levelInputs.forEach((input) => input.addEventListener('change', handleLevelChange));
  reducedMotion.addEventListener('change', draw);

  document.addEventListener('visibilitychange', handleVisibilityChange);

  if ('DeviceMotionEvent' in window && window.matchMedia('(pointer: coarse)').matches) {
    shakeButton.hidden = false;
    shakeButton.addEventListener('click', handleShakeClick);
  }

  draw();
};

initialize();
