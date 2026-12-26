import test from 'node:test';
import assert from 'node:assert/strict';
import { getRenderScale, mapPointerToPlayfield } from '../src/game/touchControls';

const rect = { left: 100, top: 50, width: 540, height: 330 };

test('maps a scaled playfield from screen coordinates', () => {
  assert.deepEqual(mapPointerToPlayfield(370, 215, rect, 1080, 660), { x: 540, y: 330 });
});

test('keeps the ship above the finger and inside the arena', () => {
  assert.deepEqual(mapPointerToPlayfield(370, 215, rect, 1080, 660, true), { x: 540, y: 288 });
  assert.deepEqual(mapPointerToPlayfield(-100, 900, rect, 1080, 660), { x: 36, y: 624 });
});

test('ignores an unmeasurable playfield', () => {
  assert.equal(mapPointerToPlayfield(0, 0, { ...rect, width: 0 }, 1080, 660), null);
  assert.equal(mapPointerToPlayfield(0, 0, rect, 0, 660), null);
});

test('caps high-density rendering and handles unavailable sizes', () => {
  assert.equal(getRenderScale(1150, 1.75, 1080), 2);
  assert.equal(getRenderScale(800, 1, 1080), 1);
  assert.equal(getRenderScale(1400, 3, 1080), 2);
  assert.equal(getRenderScale(0, 2, 1080), 1);
});
