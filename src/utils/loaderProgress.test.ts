import assert from 'node:assert/strict';
import test from 'node:test';
import {
  LOADER_MAX_HOLD_MS,
  computeLoaderTarget,
  estimateMbps,
  formatSpeedLabel,
  getSpeedProfile,
  measureResourceThroughputMbps,
  stepLoaderProgress,
} from './loaderProgress.ts';

test('estimateMbps blends measured throughput with downlink and falls back to effectiveType', () => {
  assert.equal(estimateMbps(10, '4g', 20), 16.5);
  assert.equal(estimateMbps(null, '3g', null), 1.8);
  assert.equal(estimateMbps(null, 'slow-2g', null), 0.2);
  assert.equal(estimateMbps(null, null, null), null);
});

test('getSpeedProfile paces slow connections slower than fast connections', () => {
  const fast = getSpeedProfile(40, '4g', 50);
  const med = getSpeedProfile(4, '3g', 3.5);
  const slow = getSpeedProfile(0.6, '2g', 0.5);

  assert.equal(fast.tier, 'fast');
  assert.equal(med.tier, 'medium');
  assert.equal(slow.tier, 'slow');
  assert.ok(slow.targetDurationMs > med.targetDurationMs);
  assert.ok(med.targetDurationMs > fast.targetDurationMs);
  assert.ok(slow.maxRatePerSec < fast.maxRatePerSec);
});

test('measureResourceThroughputMbps computes realistic Mbps and ignores tiny/instant entries', () => {
  const mbps = measureResourceThroughputMbps([
    { transferSize: 125_000, duration: 100 }, // 1,000,000 bits / 0.1s = 10 Mbps
    { transferSize: 200, duration: 1 }, // ignored
  ]);
  assert.equal(mbps, 10);
  assert.equal(measureResourceThroughputMbps([{ transferSize: 0, duration: 20 }]), null);
});

test('computeLoaderTarget holds below 95% until ready, then reaches 100% or at safety ceiling', () => {
  const waiting = computeLoaderTarget({
    downlinkMbps: 20,
    effectiveType: '4g',
    measuredMbps: 25,
    readyStateComplete: false,
    fontsReady: false,
    imagesReady: false,
    resourceRatio: 0.5,
    elapsedMs: 3000,
  });
  assert.ok(waiting <= 94, `expected <= 94, got ${waiting}`);

  const readyFast = computeLoaderTarget({
    downlinkMbps: 20,
    effectiveType: '4g',
    measuredMbps: 25,
    readyStateComplete: true,
    fontsReady: true,
    imagesReady: true,
    resourceRatio: 1,
    elapsedMs: 1400,
  });
  assert.equal(readyFast, 100);

  const slowNotDoneYet = computeLoaderTarget({
    downlinkMbps: 0.5,
    effectiveType: '2g',
    measuredMbps: 0.4,
    readyStateComplete: true,
    fontsReady: true,
    imagesReady: true,
    resourceRatio: 1,
    elapsedMs: 1400,
  });
  assert.ok(slowNotDoneYet < 100, `expected slow connection < 100 at 1.4s, got ${slowNotDoneYet}`);

  const timedOut = computeLoaderTarget({
    downlinkMbps: 0.2,
    effectiveType: 'slow-2g',
    measuredMbps: null,
    readyStateComplete: false,
    fontsReady: false,
    imagesReady: false,
    resourceRatio: 0,
    elapsedMs: LOADER_MAX_HOLD_MS,
  });
  assert.equal(timedOut, 100);
});

test('stepLoaderProgress advances monotonically and respects speed rate cap', () => {
  const slow = getSpeedProfile(0.5, '2g', 0.4);
  const fast = getSpeedProfile(40, '4g', 40);

  const nextSlow = stepLoaderProgress(10, 100, 0.05, slow);
  const nextFast = stepLoaderProgress(10, 100, 0.05, fast);
  assert.ok(nextSlow > 10);
  assert.ok(nextFast > nextSlow);
  assert.equal(stepLoaderProgress(60, 40, 0.05, fast), 60);
  assert.equal(stepLoaderProgress(99.6, 100, 0.05, fast), 100);
});

test('formatSpeedLabel formats clean minimal labels', () => {
  assert.equal(formatSpeedLabel(getSpeedProfile(25, '4g', null), false), '25 Mbps');
  assert.equal(formatSpeedLabel(getSpeedProfile(2.3, '3g', null), false), '2.3 Mbps');
  assert.equal(formatSpeedLabel(getSpeedProfile(25, '4g', null), true), 'Ready');
  assert.equal(formatSpeedLabel(getSpeedProfile(null, null, null), false), 'Loading');
});
