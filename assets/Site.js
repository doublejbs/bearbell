// 소개 페이지의 곰 버튼: 누르거나 폰을 흔들면 방울 소리를 낸다. 문구는 HTML 의 data-* 에 있다.
(() => {
  const GRAVITY = 9.81;
  const THRESHOLD = 6;
  const COOLDOWN_MS = 300;

  const bell = document.getElementById('bell');
  const sound = document.getElementById('sound');
  const shakeButton = document.getElementById('shake');
  const status = document.getElementById('status');

  if (!bell || !sound || !shakeButton || !status) {
    return;
  }

  let isShaking = false;
  let lastRing = 0;

  const ring = () => {
    try {
      sound.currentTime = 0;
    } catch (e) {
      // 아직 탐색할 수 없으면 현재 위치에서 재생한다
    }

    const played = sound.play();

    if (played && played.catch) {
      played.catch(() => {});
    }

    bell.classList.remove('ring');
    bell.getBoundingClientRect();
    bell.classList.add('ring');
  };

  const handleMotion = (event) => {
    const a = event.accelerationIncludingGravity;

    if (!a || a.x === null) {
      return;
    }

    const magnitude = Math.sqrt(a.x * a.x + a.y * a.y + a.z * a.z);
    const now = performance.now();

    if (Math.abs(magnitude - GRAVITY) >= THRESHOLD && now - lastRing >= COOLDOWN_MS) {
      lastRing = now;
      ring();
    }
  };

  const startShaking = () => {
    isShaking = true;
    window.addEventListener('devicemotion', handleMotion);
    shakeButton.textContent = shakeButton.dataset.on;
    status.textContent = status.dataset.ready;
  };

  const stopShaking = () => {
    isShaking = false;
    window.removeEventListener('devicemotion', handleMotion);
    shakeButton.textContent = shakeButton.dataset.off;
    status.textContent = '';
  };

  // 사용자 동작 안에서 오디오를 한 번 재생해 두어야 나중에 흔들 때 소리를 낼 수 있다
  const unlockAudio = async () => {
    sound.muted = true;

    try {
      await sound.play();
      sound.pause();
    } catch (e) {
      // 재생이 막혀도 곰을 누르면 들을 수 있다
    }

    sound.muted = false;
  };

  const requestMotion = async () => {
    if (typeof DeviceMotionEvent.requestPermission !== 'function') {
      return true;
    }

    try {
      return (await DeviceMotionEvent.requestPermission()) === 'granted';
    } catch (e) {
      return false;
    }
  };

  const handleShakeClick = async () => {
    if (isShaking) {
      stopShaking();

      return;
    }

    unlockAudio();

    if (await requestMotion()) {
      startShaking();
    } else {
      status.textContent = status.dataset.denied;
    }
  };

  bell.disabled = false;
  bell.addEventListener('click', ring);
  bell.addEventListener('animationend', () => bell.classList.remove('ring'));

  if ('DeviceMotionEvent' in window && window.matchMedia('(pointer: coarse)').matches) {
    shakeButton.hidden = false;
    shakeButton.addEventListener('click', handleShakeClick);
  }
})();
