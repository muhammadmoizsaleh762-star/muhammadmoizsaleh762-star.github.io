export type NetworkTier = 'fast' | 'medium' | 'slow';

export interface ConnectionSnapshot {
  downlinkMbps: number | null;
  effectiveType: string | null;
  measuredMbps: number | null;
  readyStateComplete: boolean;
  fontsReady: boolean;
  imagesReady: boolean;
  resourceRatio: number; // 0..1
  elapsedMs: number;
}

export interface LoaderSpeedProfile {
  tier: NetworkTier;
  estimatedMbps: number | null;
  /** Minimum visual pacing duration (ms) so the animation stays smooth even when cached */
  targetDurationMs: number;
  /** Maximum percentage/sec climb speed while counting */
  maxRatePerSec: number;
}

export const LOADER_MAX_HOLD_MS = 8000;

/**
 * Derive an effective download speed estimate (Mbps) from real browser
 * Network Information API + ResourceTiming transfer measurements.
 */
export function estimateMbps(
  downlinkMbps: number | null,
  effectiveType: string | null,
  measuredMbps: number | null
): number | null {
  const validMeasured =
    typeof measuredMbps === 'number' && Number.isFinite(measuredMbps) && measuredMbps > 0
      ? measuredMbps
      : null;
  const validDownlink =
    typeof downlinkMbps === 'number' && Number.isFinite(downlinkMbps) && downlinkMbps > 0
      ? downlinkMbps
      : null;

  if (validMeasured !== null && validDownlink !== null) {
    // Prefer real measured throughput while blending slightly with browser downlink estimate
    return Number((validMeasured * 0.65 + validDownlink * 0.35).toFixed(1));
  }
  if (validMeasured !== null) {
    return Number(validMeasured.toFixed(1));
  }
  if (validDownlink !== null) {
    return Number(validDownlink.toFixed(1));
  }

  switch (effectiveType) {
    case 'slow-2g':
      return 0.2;
    case '2g':
      return 0.5;
    case '3g':
      return 1.8;
    case '4g':
      return 12.0;
    default:
      return null;
  }
}

/**
 * Map a connection speed estimate to counter pacing profile.
 */
export function getSpeedProfile(
  downlinkMbps: number | null,
  effectiveType: string | null,
  measuredMbps: number | null
): LoaderSpeedProfile {
  const est = estimateMbps(downlinkMbps, effectiveType, measuredMbps);

  if (effectiveType === 'slow-2g' || effectiveType === '2g' || (est !== null && est < 1.5)) {
    return {
      tier: 'slow',
      estimatedMbps: est,
      targetDurationMs: 2800,
      maxRatePerSec: 36,
    };
  }

  if (effectiveType === '3g' || (est !== null && est < 8)) {
    return {
      tier: 'medium',
      estimatedMbps: est,
      targetDurationMs: 1850,
      maxRatePerSec: 58,
    };
  }

  return {
    tier: 'fast',
    estimatedMbps: est,
    targetDurationMs: 1200,
    maxRatePerSec: 92,
  };
}

/**
 * Compute measured throughput (Mbps) from PerformanceResourceTiming entries.
 */
export function measureResourceThroughputMbps(
  entries: ReadonlyArray<{ transferSize?: number; duration?: number }>
): number | null {
  let totalBytes = 0;
  let totalMs = 0;

  for (let i = 0; i < entries.length; i += 1) {
    const entry = entries[i];
    const bytes = entry.transferSize ?? 0;
    const ms = entry.duration ?? 0;
    if (bytes >= 1024 && ms >= 4) {
      totalBytes += bytes;
      totalMs += ms;
    }
  }

  if (totalBytes < 1024 || totalMs <= 0) return null;
  const bitsPerSec = (totalBytes * 8) / (totalMs / 1000);
  const mbps = bitsPerSec / 1_000_000;
  return Number.isFinite(mbps) && mbps > 0 ? Math.min(250, Number(mbps.toFixed(1))) : null;
}

/**
 * Calculate the target percentage (0..100) based on real document/resource load
 * progress and internet-speed pacing. Strictly clamped and never drops below 0.
 */
export function computeLoaderTarget(snapshot: ConnectionSnapshot): number {
  const profile = getSpeedProfile(
    snapshot.downlinkMbps,
    snapshot.effectiveType,
    snapshot.measuredMbps
  );

  const clampedResource = Math.max(0, Math.min(1, snapshot.resourceRatio));
  const readyScore =
    (snapshot.readyStateComplete ? 0.35 : 0.08) +
    (snapshot.fontsReady ? 0.2 : 0) +
    (snapshot.imagesReady ? 0.15 : 0) +
    clampedResource * 0.3;

  // Ease-out curve against the speed-calibrated target duration
  const timeNorm = Math.max(0, Math.min(1, snapshot.elapsedMs / profile.targetDurationMs));
  const easedTime = 1 - Math.pow(1 - timeNorm, 2.2);

  const allReady =
    snapshot.readyStateComplete && snapshot.fontsReady && snapshot.imagesReady;

  if (snapshot.elapsedMs >= LOADER_MAX_HOLD_MS) {
    return 100;
  }

  if (allReady && timeNorm >= 1) {
    return 100;
  }

  // Blend real readiness with speed-paced time progress, capped at 96 until all assets finish
  const raw = Math.min(easedTime * 100, readyScore * 100 + 8);
  const ceiling = allReady ? 99 : 94;
  return Math.max(0, Math.min(ceiling, Math.round(raw)));
}

/**
 * Advance the displayed percentage monotonically toward target at a smooth,
 * speed-aware rate.
 */
export function stepLoaderProgress(
  current: number,
  target: number,
  dtSec: number,
  profile: LoaderSpeedProfile
): number {
  const safeDt = Math.max(0, Math.min(0.1, dtSec));
  if (target <= current) return current;

  const delta = target - current;
  const easedStep = Math.max(8 * safeDt, delta * Math.min(1, safeDt * 7.5));
  const cappedStep = Math.min(easedStep, profile.maxRatePerSec * safeDt);
  const next = current + Math.min(delta, cappedStep);
  return next >= 99.5 && target >= 100 ? 100 : Math.min(100, next);
}

/**
 * Format the speed label cleanly for the subtle loader readout.
 */
export function formatSpeedLabel(profile: LoaderSpeedProfile, done: boolean): string {
  if (done) return 'Ready';
  if (profile.estimatedMbps !== null) {
    const label =
      profile.estimatedMbps >= 10
        ? `${Math.round(profile.estimatedMbps)} Mbps`
        : `${profile.estimatedMbps.toFixed(1)} Mbps`;
    return label;
  }
  return profile.tier === 'slow' ? 'Syncing' : 'Loading';
}
