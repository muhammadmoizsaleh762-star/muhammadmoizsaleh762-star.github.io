import test from 'node:test';
import assert from 'node:assert/strict';
import { computeEyeOffset } from './eyeTracking';

test('computeEyeOffset returns zero when pointer is directly at eye center', () => {
  assert.deepEqual(computeEyeOffset(100, 100, 100, 100, 3.2, 2.4), { x: 0, y: 0 });
});

test('computeEyeOffset points eyes toward pointer direction and clamps at max offset', () => {
  const leftUp = computeEyeOffset(1000, 800, 200, 100, 3.2, 2.4, 260);
  assert.ok(leftUp.x < 0 && Math.abs(leftUp.x) <= 3.2);
  assert.ok(leftUp.y < 0 && Math.abs(leftUp.y) <= 2.4);

  const farRight = computeEyeOffset(100, 100, 2500, 100, 3.2, 2.4, 260);
  assert.ok(Math.abs(farRight.x - 3.2) < 0.001);
  assert.ok(Math.abs(farRight.y) < 0.001);
});

test('computeEyeOffset scales smoothly for short pointer distances', () => {
  const half = computeEyeOffset(100, 100, 230, 100, 3.2, 2.4, 260);
  assert.ok(Math.abs(half.x - 1.6) < 0.001);
  assert.ok(Math.abs(half.y) < 0.001);
});
