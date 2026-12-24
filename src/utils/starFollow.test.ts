import test from 'node:test';
import assert from 'node:assert/strict';
import { computeCursorFollowAccel, stepSpringFollow } from './starFollow';

test('computeCursorFollowAccel ignores stars outside influence radius', () => {
  const res = computeCursorFollowAccel(0, 0, 500, 0, 100, 0, 300, 260);
  assert.equal(res.influence, 0);
  assert.equal(res.ax, 0);
  assert.equal(res.ay, 0);
});

test('computeCursorFollowAccel pulls nearby stars gently toward cursor outside dead zone', () => {
  const res = computeCursorFollowAccel(100, 100, 260, 100, 0, 0, 300, 260, 42);
  assert.ok(res.influence > 0 && res.influence < 1);
  assert.ok(res.ax > 0, 'star to the left should accelerate rightward toward cursor');
  assert.equal(res.ay, 0);
});

test('computeCursorFollowAccel cushions stars inside dead zone instead of attaching to pointer', () => {
  const res = computeCursorFollowAccel(190, 100, 200, 100, 0, 0, 300, 260, 42);
  assert.ok(res.ax < 0, 'star inside dead zone should gently cushion away from exact pointer center');
});

test('computeCursorFollowAccel adds slipstream drift matching moving cursor direction', () => {
  const still = computeCursorFollowAccel(100, 100, 220, 100, 0, 0, 300, 220, 42);
  const moving = computeCursorFollowAccel(100, 100, 220, 100, 120, -80, 300, 220, 42);
  assert.ok(moving.ax > still.ax);
  assert.ok(moving.ay < still.ay);
});

test('stepSpringFollow trails smoothly behind target without snapping 1:1', () => {
  const next = stepSpringFollow(0, 0, 0, 0, 200, 0, 0.016, 34, 6.2, 560);
  assert.ok(next.x > 0, 'star should move toward target');
  assert.ok(next.x < 200, 'star must lag smoothly behind target instead of snapping onto it');
  assert.ok(next.vx > 0);
});

test('stepSpringFollow converges smoothly toward a stationary target over time', () => {
  let state = { x: 0, y: 0, vx: 0, vy: 0 };
  for (let i = 0; i < 120; i += 1) {
    state = stepSpringFollow(state.x, state.y, state.vx, state.vy, 180, -90, 0.016, 34, 6.2, 560);
  }
  assert.ok(Math.abs(state.x - 180) < 2);
  assert.ok(Math.abs(state.y + 90) < 2);
});
