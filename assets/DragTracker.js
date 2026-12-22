// 포인터 이벤트를 끌기와 누르기로 가른다. DOM 에 의존하지 않는다.
const DRAG_THRESHOLD = 6;

export class DragTracker {
  // acceptsTouch 가 false 면 마우스만 끌 수 있다. 터치와 펜은 화면 스크롤로 남겨 둔다.
  constructor({ acceptsTouch = true } = {}) {
    this.acceptsTouch = acceptsTouch;
    this.reset();
  }

  reset() {
    this.start = null;
    this.hasDragged = false;
  }

  // 이 포인터를 따라가기 시작하면 true
  begin({ pointerId, pointerType, isPrimary, button, clientX, clientY }) {
    if (!isPrimary || button !== 0) {
      return false;
    }

    // 마우스로 끄는 중 들어온 터치처럼 종류가 다른 포인터는 무시한다.
    // 종류가 같은데 새로 눌렸다면 앞의 것이 끝난 이벤트를 놓친 것이므로 새로 시작한다.
    if (this.start && this.start.pointerId !== pointerId && this.start.pointerType !== pointerType) {
      return false;
    }

    this.reset();

    if (!this.acceptsTouch && pointerType !== 'mouse') {
      return false;
    }

    this.start = { pointerId, pointerType, x: clientX, y: clientY };

    return true;
  }

  // 끄는 중이면 잡은 자리에서 움직인 거리(px), 아니면 null
  move({ pointerId, clientX, clientY }) {
    if (this.start?.pointerId !== pointerId) {
      return null;
    }

    const x = clientX - this.start.x;
    const y = clientY - this.start.y;
    const isStart = !this.hasDragged;

    if (isStart && Math.hypot(x, y) < DRAG_THRESHOLD) {
      return null;
    }

    this.hasDragged = true;

    return { x, y, isStart };
  }

  // 창 밖에서 버튼을 떼면 pointerup 이 오지 않을 수 있다
  isReleased({ pointerId, pointerType, buttons }) {
    return this.start?.pointerId === pointerId && pointerType === 'mouse' && buttons === 0;
  }

  // 끌던 것을 놓았으면 true
  end({ pointerId }) {
    if (this.start?.pointerId !== pointerId) {
      return false;
    }

    this.start = null;

    return this.hasDragged;
  }

  // 끌고 놓을 때 따라오는 click 하나를 거른다. 키보드 click 은 detail 이 0 이다.
  shouldIgnoreClick({ detail }) {
    const { hasDragged } = this;

    this.hasDragged = false;

    return hasDragged && detail !== 0;
  }
}
