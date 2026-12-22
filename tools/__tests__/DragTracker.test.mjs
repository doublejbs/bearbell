// 포인터 이벤트를 끌기와 누르기로 가르는 규칙
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { DragTracker } from '../../assets/DragTracker.js';

const createEvent = (values) => ({ pointerId: 1, pointerType: 'mouse', isPrimary: true, button: 0, buttons: 1, clientX: 0, clientY: 0, ...values });

const startDrag = (tracker, values) => {
  assert.equal(tracker.begin(createEvent(values)), true);
  assert.equal(tracker.move(createEvent({ ...values, clientX: 3 })), null);
  assert.deepEqual(tracker.move(createEvent({ ...values, clientX: 20, clientY: -5 })), { x: 20, y: -5, isStart: true });
};

test('조금 움직인 것은 누르기, 더 움직이면 끌기다', () => {
  const tracker = new DragTracker();

  tracker.begin(createEvent());
  tracker.move(createEvent({ clientX: 3 }));
  assert.equal(tracker.end(createEvent()), false);
  assert.equal(tracker.shouldIgnoreClick({ detail: 1 }), false);

  startDrag(tracker);
  assert.deepEqual(tracker.move(createEvent({ clientX: 30 })), { x: 30, y: 0, isStart: false });
  assert.equal(tracker.end(createEvent()), true);
});

test('두 번째 손가락은 첫 손가락의 끌기를 움직이거나 끝내지 않는다', () => {
  const tracker = new DragTracker();
  const first = { pointerType: 'touch', pointerId: 1 };
  const second = createEvent({ pointerType: 'touch', pointerId: 2, isPrimary: false, clientX: 300 });

  startDrag(tracker, first);
  assert.equal(tracker.begin(second), false);
  assert.equal(tracker.move(second), null);
  assert.equal(tracker.end(second), false);
  assert.deepEqual(tracker.move(createEvent({ ...first, clientX: 40 })), { x: 40, y: 0, isStart: false });
  assert.equal(tracker.end(createEvent(first)), true);
});

test('마우스로 끄는 중 들어온 터치는 끌기를 지우지 않는다', () => {
  const tracker = new DragTracker();
  const touch = createEvent({ pointerType: 'touch', pointerId: 2, clientX: 300 });

  startDrag(tracker);
  assert.equal(tracker.begin(touch), false);
  assert.equal(tracker.move(touch), null);
  assert.equal(tracker.end(touch), false);
  assert.deepEqual(tracker.move(createEvent({ clientX: 40 })), { x: 40, y: 0, isStart: false });
  assert.equal(tracker.end(createEvent()), true);
});

test('손을 뗀 이벤트를 놓쳤어도 같은 종류의 다음 포인터로 다시 끌 수 있다', () => {
  const tracker = new DragTracker();

  startDrag(tracker, { pointerType: 'touch', pointerId: 1 });
  startDrag(tracker, { pointerType: 'touch', pointerId: 5 });
  assert.equal(tracker.end(createEvent({ pointerType: 'touch', pointerId: 5 })), true);
});

test('끌기 뒤의 click 은 한 번만 거르고 키보드 click 은 거르지 않는다', () => {
  const tracker = new DragTracker();

  startDrag(tracker);
  tracker.end(createEvent());
  assert.equal(tracker.shouldIgnoreClick({ detail: 1 }), true);
  assert.equal(tracker.shouldIgnoreClick({ detail: 1 }), false);

  startDrag(tracker);
  tracker.end(createEvent());
  assert.equal(tracker.shouldIgnoreClick({ detail: 0 }), false);
});

test('마우스 버튼이 떼어진 채 움직이면 끌기가 끝난 것으로 본다', () => {
  const tracker = new DragTracker();

  startDrag(tracker);
  assert.equal(tracker.isReleased(createEvent({ buttons: 0 })), true);
  assert.equal(tracker.isReleased(createEvent({ buttons: 1 })), false);
  assert.equal(tracker.isReleased(createEvent({ pointerType: 'touch', buttons: 0 })), false);
  tracker.end(createEvent());
  assert.equal(tracker.isReleased(createEvent({ buttons: 0 })), false);
});

test('홈에서는 마우스만 끌 수 있어 터치 스크롤이 끌기가 되지 않는다', () => {
  const tracker = new DragTracker({ acceptsTouch: false });

  assert.equal(tracker.begin(createEvent({ pointerType: 'touch' })), false);
  assert.equal(tracker.move(createEvent({ pointerType: 'touch', clientX: 50 })), null);
  assert.equal(tracker.shouldIgnoreClick({ detail: 1 }), false);
  startDrag(tracker);
});
