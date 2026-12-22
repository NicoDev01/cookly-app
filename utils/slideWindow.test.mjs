import test from 'node:test';
import assert from 'node:assert/strict';
import { trackSlideWindow } from './slideWindow.ts';

function fakeCarousel() {
  const handlers = {};
  return {
    index: 0,
    selectedScrollSnap() { return this.index; },
    on(event, handler) { (handlers[event] ??= new Set()).add(handler); },
    off(event, handler) { handlers[event]?.delete(handler); },
    emit(event) { handlers[event]?.forEach((handler) => handler()); },
  };
}

test('während des Gleitens wird nichts aufgebaut, erst wenn das Karussell steht', () => {
  const carousel = fakeCarousel();
  const seen = [];
  trackSlideWindow(carousel, (index) => seen.push(index));
  carousel.index = 1;
  carousel.emit('select');
  assert.deepEqual(seen, [0]);
  carousel.emit('settle');
  assert.deepEqual(seen, [0, 1]);
});

test('erneutes Anfassen vor dem Stillstand zieht die Nachbarn sofort nach', () => {
  const carousel = fakeCarousel();
  const seen = [];
  trackSlideWindow(carousel, (index) => seen.push(index));
  carousel.index = 1;
  carousel.emit('select');
  carousel.emit('pointerDown');
  assert.deepEqual(seen, [0, 1]);
});

test('nach dem Abmelden kommt nichts mehr an', () => {
  const carousel = fakeCarousel();
  const seen = [];
  const stop = trackSlideWindow(carousel, (index) => seen.push(index));
  stop();
  carousel.index = 2;
  carousel.emit('settle');
  carousel.emit('pointerDown');
  assert.deepEqual(seen, [0]);
});
