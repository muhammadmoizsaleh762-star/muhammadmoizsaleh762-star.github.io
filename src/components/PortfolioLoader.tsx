import { useEffect, useId, useRef, useState } from 'react';
import {
  computeLoaderTarget,
  formatSpeedLabel,
  getSpeedProfile,
  measureResourceThroughputMbps,
  stepLoaderProgress,
  type NetworkTier,
} from '../utils/loaderProgress';

interface NetworkInformationLike {
  downlink?: number;
  effectiveType?: string;
}

interface PortfolioLoaderProps {
  onRevealStart?: () => void;
  onDone: () => void;
}

interface OrbitalParticle {
  angle: number;
  dist: number;
  maxDist: number;
  speed: number;
  radialSpeed: number;
  size: number;
  tint: 'sky' | 'rose' | 'white';
  alpha: number;
}

interface Shockwave {
  radius: number;
  alpha: number;
  color: 'sky' | 'rose';
}

interface BurstSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

const RING_RADIUS = 94;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
const TICK_COUNT = 36;
const WAVE_BARS = [
  { delay: '0s', factor: 1.0 },
  { delay: '0.16s', factor: 0.85 },
  { delay: '0.32s', factor: 1.1 },
  { delay: '0.48s', factor: 0.92 },
  { delay: '0.24s', factor: 1.04 },
] as const;

const TWO_PI = Math.PI * 2;

function readNavigatorConnection(): { downlinkMbps: number | null; effectiveType: string | null } {
  const nav = navigator as Navigator & {
    connection?: NetworkInformationLike;
    mozConnection?: NetworkInformationLike;
    webkitConnection?: NetworkInformationLike;
  };
  const conn = nav.connection || nav.mozConnection || nav.webkitConnection;
  return {
    downlinkMbps: typeof conn?.downlink === 'number' ? conn.downlink : null,
    effectiveType: typeof conn?.effectiveType === 'string' ? conn.effectiveType : null,
  };
}

function readResourceStats(): { ratio: number; measuredMbps: number | null } {
  if (typeof performance === 'undefined' || typeof performance.getEntriesByType !== 'function') {
    return { ratio: document.readyState === 'complete' ? 1 : 0.4, measuredMbps: null };
  }
  const entries = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
  const measuredMbps = measureResourceThroughputMbps(entries);
  if (entries.length === 0) {
    return { ratio: document.readyState === 'complete' ? 1 : 0.35, measuredMbps };
  }
  let finished = 0;
  for (let i = 0; i < entries.length; i += 1) {
    if (entries[i].responseEnd > 0) finished += 1;
  }
  return { ratio: finished / entries.length, measuredMbps };
}

export function PortfolioLoader({ onRevealStart, onDone }: PortfolioLoaderProps) {
  const gradId = useId().replace(/:/g, '');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ringWrapRef = useRef<HTMLDivElement | null>(null);
  const [percent, setPercent] = useState(0);
  const [speedText, setSpeedText] = useState('Loading');
  const [speedTier, setSpeedTier] = useState<NetworkTier>('fast');
  const [bursting, setBursting] = useState(false);
  const [exiting, setExiting] = useState(false);
  const onDoneRef = useRef(onDone);
  const onRevealStartRef = useRef(onRevealStart);
  onDoneRef.current = onDone;
  onRevealStartRef.current = onRevealStart;

  // Shared animation refs updated inside the rAF loop without re-renders
  const progressRef = useRef(0);
  const tierRef = useRef<NetworkTier>('fast');
  const burstSignalRef = useRef(false);

  // Full-viewport 60fps kinetic vortex, constellation web, sonar waves & radial burst canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let rafId = 0;
    let w = window.innerWidth;
    let h = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let lastTs = performance.now();
    let waveTimer = 0.25;
    let waveFlip = false;
    let sparksSpawned = false;

    const isDark = () => document.documentElement.classList.contains('dark');

    const getPalette = () => {
      const dark = isDark();
      return {
        sky: dark ? '#38BDF8' : '#2563EB',
        rose: dark ? '#FB7185' : '#E11D48',
        white: dark ? '#F4F4F8' : '#111120',
        skyRgb: dark ? '56, 189, 248' : '37, 99, 235',
        roseRgb: dark ? '251, 113, 133' : '225, 29, 72',
      };
    };

    const spawnParticle = (initial = false): OrbitalParticle => {
      const maxDist = Math.hypot(w, h) * 0.56;
      const dist = initial ? 90 + Math.random() * (maxDist - 90) : maxDist * (0.72 + Math.random() * 0.28);
      const roll = Math.random();
      return {
        angle: Math.random() * TWO_PI,
        dist,
        maxDist,
        speed: (0.28 + Math.random() * 0.65) * (Math.random() < 0.25 ? -1 : 1),
        radialSpeed: 38 + Math.random() * 88,
        size: 1.2 + Math.random() * 2.2,
        tint: roll < 0.44 ? 'sky' : roll < 0.86 ? 'rose' : 'white',
        alpha: 0.35 + Math.random() * 0.55,
      };
    };

    let particles: OrbitalParticle[] = Array.from({ length: 64 }, () => spawnParticle(true));
    const shockwaves: Shockwave[] = [{ radius: 85, alpha: 0.42, color: 'sky' }];
    const sparks: BurstSpark[] = [];
    const streakAngles = Array.from({ length: 18 }, (_, idx) => ({
      angle: (idx / 18) * TWO_PI + (idx % 2) * 0.08,
      offset: Math.random(),
      speed: 0.7 + Math.random() * 0.9,
      tint: idx % 2 === 0 ? 'sky' : 'rose',
    }));

    const px = new Float32Array(particles.length);
    const py = new Float32Array(particles.length);

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
    };

    resize();
    window.addEventListener('resize', resize);

    const draw = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      const palette = getPalette();
      const ringRect = ringWrapRef.current?.getBoundingClientRect();
      const cx = ringRect ? ringRect.left + ringRect.width * 0.5 : w * 0.5;
      const cy = ringRect ? ringRect.top + ringRect.height * 0.5 : h * 0.46;
      const pct = progressRef.current / 100;
      const tierBoost =
        tierRef.current === 'fast' ? 1.3 : tierRef.current === 'medium' ? 1.0 : 0.72;
      const energy = (0.75 + pct * 1.45) * tierBoost;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // 1. Subtle radial warp streaks converging / accelerating with load progress
      const maxR = Math.hypot(w, h) * 0.54;
      ctx.lineWidth = 1.1;
      for (let i = 0; i < streakAngles.length; i += 1) {
        const s = streakAngles[i];
        s.offset = (s.offset + dt * s.speed * (0.28 + pct * 0.85) * tierBoost) % 1;
        const head = maxR * (1 - s.offset);
        if (head < 118) continue;
        const tail = Math.min(maxR, head + 26 + pct * 44);
        const ca = Math.cos(s.angle);
        const sa = Math.sin(s.angle);
        const fade = Math.sin(s.offset * Math.PI) * (0.14 + pct * 0.24);
        ctx.strokeStyle =
          s.tint === 'sky'
            ? `rgba(${palette.skyRgb}, ${fade.toFixed(3)})`
            : `rgba(${palette.roseRgb}, ${fade.toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(cx + ca * tail, cy + sa * tail);
        ctx.lineTo(cx + ca * head, cy + sa * head);
        ctx.stroke();
      }

      // 2. Pulsing concentric sonar shockwaves radiating from the core
      waveTimer -= dt;
      if (waveTimer <= 0 && !burstSignalRef.current) {
        waveFlip = !waveFlip;
        shockwaves.push({ radius: 96, alpha: 0.36 + pct * 0.2, color: waveFlip ? 'sky' : 'rose' });
        waveTimer = Math.max(0.55, 1.15 - pct * 0.45) / tierBoost;
      }
      let swWrite = 0;
      for (let i = 0; i < shockwaves.length; i += 1) {
        const sw = shockwaves[i];
        sw.radius += dt * (115 + pct * 120) * tierBoost;
        sw.alpha -= dt * 0.42;
        if (sw.alpha <= 0.01) continue;
        ctx.strokeStyle =
          sw.color === 'sky'
            ? `rgba(${palette.skyRgb}, ${sw.alpha.toFixed(3)})`
            : `rgba(${palette.roseRgb}, ${sw.alpha.toFixed(3)})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(cx, cy, sw.radius, 0, TWO_PI);
        ctx.stroke();
        shockwaves[swWrite++] = sw;
      }
      shockwaves.length = swWrite;

      // 3. Spiraling energy particles + delicate constellation links
      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        p.angle += p.speed * energy * dt;
        p.dist -= p.radialSpeed * energy * dt * (burstSignalRef.current ? -2.2 : 1);

        if (p.dist < 88 || p.dist > p.maxDist * 1.1) {
          particles[i] = spawnParticle(false);
        }
        const cur = particles[i];
        px[i] = cx + Math.cos(cur.angle) * cur.dist;
        py[i] = cy + Math.sin(cur.angle) * cur.dist;
      }

      // Connect nearby drifting particles with soft constellation filaments
      ctx.lineWidth = 0.7;
      const linkDistSq = 108 * 108;
      for (let i = 0; i < particles.length; i += 1) {
        for (let j = i + 1; j < particles.length; j += 1) {
          const dx = px[i] - px[j];
          const dy = py[i] - py[j];
          const d2 = dx * dx + dy * dy;
          if (d2 < linkDistSq) {
            const a = (1 - d2 / linkDistSq) * 0.16;
            ctx.strokeStyle =
              i % 2 === 0
                ? `rgba(${palette.skyRgb}, ${a.toFixed(3)})`
                : `rgba(${palette.roseRgb}, ${a.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(px[i], py[i]);
            ctx.lineTo(px[j], py[j]);
            ctx.stroke();
          }
        }
      }

      // Render glowing particles with short tangential motion tails
      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        const edgeFade = Math.min(1, (p.dist - 88) / 70);
        const alpha = Math.max(0, p.alpha * edgeFade);
        const color =
          p.tint === 'sky' ? palette.sky : p.tint === 'rose' ? palette.rose : palette.white;

        const tailAngle = p.angle - p.speed * 0.08 * energy;
        const tx = cx + Math.cos(tailAngle) * (p.dist + 8);
        const ty = cy + Math.sin(tailAngle) * (p.dist + 8);

        ctx.globalAlpha = alpha * 0.45;
        ctx.strokeStyle = color;
        ctx.lineWidth = p.size * 0.65;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(px[i], py[i]);
        ctx.stroke();

        ctx.globalAlpha = alpha;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(px[i], py[i], p.size, 0, TWO_PI);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 4. Completion radial spark explosion at 100%
      if (burstSignalRef.current && !sparksSpawned) {
        sparksSpawned = true;
        for (let i = 0; i < 42; i += 1) {
          const angle = (i / 42) * TWO_PI + Math.random() * 0.2;
          const spd = 160 + Math.random() * 340;
          sparks.push({
            x: cx + Math.cos(angle) * 92,
            y: cy + Math.sin(angle) * 92,
            vx: Math.cos(angle) * spd,
            vy: Math.sin(angle) * spd,
            life: 0.72 + Math.random() * 0.25,
            maxLife: 0.85,
            size: 1.8 + Math.random() * 2.8,
            color: i % 2 === 0 ? palette.sky : palette.rose,
          });
        }
      }

      let spWrite = 0;
      for (let i = 0; i < sparks.length; i += 1) {
        const sp = sparks[i];
        sp.life -= dt;
        if (sp.life <= 0) continue;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vx *= 0.96;
        sp.vy *= 0.96;
        const a = Math.max(0, sp.life / sp.maxLife);
        ctx.globalAlpha = a;
        ctx.fillStyle = sp.color;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.size * (0.4 + a * 0.6), 0, TWO_PI);
        ctx.fill();
        sparks[spWrite++] = sp;
      }
      sparks.length = spWrite;
      ctx.globalAlpha = 1;

      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);

    return () => {
      window.removeEventListener('resize', resize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  // Real internet-speed-driven progress engine
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const prefersReduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let holdTimer = 0;
    let exitTimer = 0;
    let cancelled = false;
    const startedAt = performance.now();
    let lastFrameAt = startedAt;
    let displayPercent = 0;
    let lastRounded = -1;
    let lastSpeedLabel = '';
    let lastTier: NetworkTier = 'fast';
    let completed = false;

    let readyStateComplete = document.readyState === 'complete';
    let fontsReady = !('fonts' in document);
    let imagesReady = false;

    const checkImages = () => {
      const imgs = Array.from(document.querySelectorAll('img'));
      if (imgs.length === 0) {
        imagesReady = true;
        return;
      }
      const pending = imgs.filter((img) => !img.complete);
      if (pending.length === 0) {
        imagesReady = true;
        return;
      }
      let remaining = pending.length;
      const doneOne = () => {
        remaining -= 1;
        if (remaining <= 0) imagesReady = true;
      };
      pending.forEach((img) => {
        img.addEventListener('load', doneOne, { once: true });
        img.addEventListener('error', doneOne, { once: true });
      });
    };

    const onWindowLoad = () => {
      readyStateComplete = true;
      checkImages();
    };

    if (!readyStateComplete) {
      window.addEventListener('load', onWindowLoad, { once: true });
    }
    checkImages();

    if ('fonts' in document && document.fonts?.ready) {
      document.fonts.ready
        .then(() => {
          fontsReady = true;
        })
        .catch(() => {
          fontsReady = true;
        });
    }

    const triggerExit = () => {
      if (cancelled || completed) return;
      completed = true;
      progressRef.current = 100;
      burstSignalRef.current = true;
      setPercent(100);
      setSpeedText('Ready');
      setBursting(true);

      const holdMs = prefersReduced ? 60 : 300;
      const exitMs = prefersReduced ? 120 : 940;

      holdTimer = window.setTimeout(() => {
        if (cancelled) return;
        document.body.style.overflow = prevOverflow;
        setExiting(true);
        onRevealStartRef.current?.();
        exitTimer = window.setTimeout(() => {
          if (!cancelled) onDoneRef.current();
        }, exitMs);
      }, holdMs);
    };

    if (prefersReduced) {
      const { downlinkMbps, effectiveType } = readNavigatorConnection();
      const { measuredMbps } = readResourceStats();
      const profile = getSpeedProfile(downlinkMbps, effectiveType, measuredMbps);
      setSpeedText(formatSpeedLabel(profile, false));
      const t = window.setTimeout(triggerExit, 220);
      return () => {
        cancelled = true;
        window.clearTimeout(t);
        window.clearTimeout(holdTimer);
        window.clearTimeout(exitTimer);
        window.removeEventListener('load', onWindowLoad);
        document.body.style.overflow = prevOverflow;
      };
    }

    const tick = (now: number) => {
      if (cancelled || completed) return;
      const dtSec = Math.min(0.05, Math.max(0.001, (now - lastFrameAt) / 1000));
      lastFrameAt = now;
      const elapsedMs = now - startedAt;

      const { downlinkMbps, effectiveType } = readNavigatorConnection();
      const { ratio: resourceRatio, measuredMbps } = readResourceStats();
      const profile = getSpeedProfile(downlinkMbps, effectiveType, measuredMbps);

      if (profile.tier !== lastTier) {
        lastTier = profile.tier;
        tierRef.current = profile.tier;
        setSpeedTier(profile.tier);
      }

      const target = computeLoaderTarget({
        downlinkMbps,
        effectiveType,
        measuredMbps,
        readyStateComplete,
        fontsReady,
        imagesReady,
        resourceRatio,
        elapsedMs,
      });

      displayPercent = stepLoaderProgress(displayPercent, target, dtSec, profile);
      progressRef.current = displayPercent;
      const rounded = Math.round(displayPercent);

      if (rounded !== lastRounded) {
        lastRounded = rounded;
        setPercent(rounded);
      }

      const nextSpeed = formatSpeedLabel(profile, rounded >= 100);
      if (nextSpeed !== lastSpeedLabel) {
        lastSpeedLabel = nextSpeed;
        setSpeedText(nextSpeed);
      }

      if (rounded >= 100) {
        triggerExit();
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      window.clearTimeout(holdTimer);
      window.clearTimeout(exitTimer);
      window.removeEventListener('load', onWindowLoad);
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  const strokeOffset = RING_CIRCUMFERENCE * (1 - percent / 100);
  const activeTicks = Math.round((percent / 100) * TICK_COUNT);
  const waveBaseDuration = speedTier === 'fast' ? 0.58 : speedTier === 'medium' ? 0.92 : 1.35;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={`Loading Muhammad Moiz portfolio, ${percent}%`}
      data-testid="portfolio-loader"
      data-state={exiting ? 'exiting' : bursting ? 'bursting' : 'loading'}
      className={`fixed inset-0 z-[150] flex flex-col items-center justify-center overflow-hidden px-6 text-[#111120] dark:text-[#F4F4F8] ${
        exiting ? 'pointer-events-none' : ''
      }`}
    >
      {/* Top & bottom dusk split shutters that part vertically to unveil the portfolio */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-0 h-[calc(50%+1px)] overflow-hidden bg-[#F7F7FC] transition-transform duration-[840ms] ease-[cubic-bezier(0.76,0,0.24,1)] dark:bg-[#090910] ${
          exiting ? '-translate-y-full' : 'translate-y-0'
        }`}
      >
        <div className="loader-aura-a absolute -right-24 -top-24 h-[380px] w-[380px] rounded-full bg-[#2563EB]/24 blur-[110px] sm:h-[560px] sm:w-[560px] dark:bg-[#38BDF8]/20" />
      </div>
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 bottom-0 h-[calc(50%+1px)] overflow-hidden bg-[#F7F7FC] transition-transform duration-[840ms] ease-[cubic-bezier(0.76,0,0.24,1)] dark:bg-[#090910] ${
          exiting ? 'translate-y-full' : 'translate-y-0'
        }`}
      >
        <div className="loader-aura-b absolute -bottom-24 -left-24 h-[360px] w-[360px] rounded-full bg-[#E11D48]/22 blur-[110px] sm:h-[540px] sm:w-[540px] dark:bg-[#FB7185]/18" />
      </div>

      {/* Luminous dusk horizon seam flash right as the shutters split open */}
      {exiting && (
        <span
          aria-hidden="true"
          className="loader-seam-sweep dusk-bg pointer-events-none absolute left-0 right-0 top-1/2 z-20 h-[2px] -translate-y-1/2 shadow-[0_0_24px_rgba(56,189,248,0.85),0_0_48px_rgba(251,113,133,0.65)]"
        />
      )}

      {/* Full-viewport kinetic particle vortex, constellation web, sonar waves & warp streaks */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 z-[5] h-full w-full transition-[transform,opacity] duration-[620ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
          exiting ? 'scale-125 opacity-0' : 'scale-100 opacity-100'
        }`}
      />

      {/* Centerpiece Gyroscopic Orbital Sculpture + Counter */}
      <div
        className={`relative z-10 flex flex-col items-center transition-[transform,opacity,filter] duration-[540ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
          exiting ? 'scale-[1.18] opacity-0 blur-[6px]' : 'scale-100 opacity-100 blur-0'
        }`}
      >
        <div
          ref={ringWrapRef}
          className={`relative flex h-64 w-64 items-center justify-center transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:h-76 sm:w-76 ${
            bursting ? 'scale-105' : 'scale-100'
          }`}
        >
          {/* Dual completion shockwave bursts */}
          {bursting && (
            <>
              <span
                aria-hidden="true"
                className="loader-ring-burst pointer-events-none absolute inset-0 rounded-full border-2 border-[#2563EB] dark:border-[#38BDF8]"
              />
              <span
                aria-hidden="true"
                className="loader-ring-burst-slow pointer-events-none absolute inset-0 rounded-full border border-[#E11D48] dark:border-[#FB7185]"
              />
            </>
          )}

          {/* Multi-axis SVG orbital rings, sequential turbine ticks & live progress arc */}
          <svg
            viewBox="0 0 240 240"
            className="loader-glow-pulse h-full w-full overflow-visible"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id={`duskArc-${gradId}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="var(--sky)" />
                <stop offset="55%" stopColor="var(--coral)" />
                <stop offset="100%" stopColor="var(--sky)" />
              </linearGradient>
              <linearGradient id={`duskTrail-${gradId}`} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="var(--sky)" stopOpacity="0" />
                <stop offset="100%" stopColor="var(--sky)" stopOpacity="0.95" />
              </linearGradient>
            </defs>

            {/* 36 sequential chronograph tick marks lighting up with progress */}
            <g transform="translate(120 120)">
              {Array.from({ length: TICK_COUNT }, (_, i) => {
                const angle = (i / TICK_COUNT) * 360 - 90;
                const lit = i < activeTicks;
                const major = i % 3 === 0;
                return (
                  <line
                    key={i}
                    x1={major ? 108 : 110}
                    y1="0"
                    x2={major ? 116 : 114}
                    y2="0"
                    transform={`rotate(${angle})`}
                    stroke={lit ? (i % 2 === 0 ? 'var(--sky)' : 'var(--coral)') : 'currentColor'}
                    strokeOpacity={lit ? 0.92 : 0.14}
                    strokeWidth={major ? 2.1 : 1.25}
                    strokeLinecap="round"
                  />
                );
              })}
            </g>

            {/* Outer dashed orbital ring rotating CCW with dual satellites */}
            <g className="loader-spin-ccw" style={{ transformOrigin: '120px 120px' }}>
              <circle
                cx="120"
                cy="120"
                r="102"
                fill="none"
                stroke="currentColor"
                strokeOpacity="0.14"
                strokeWidth="1"
                strokeDasharray="4 10"
              />
              <circle cx="120" cy="18" r="2.8" fill="var(--sky)" />
              <circle cx="120" cy="222" r="2.2" fill="var(--coral)" />
            </g>

            {/* Track circle */}
            <circle
              cx="120"
              cy="120"
              r={RING_RADIUS}
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.1"
              strokeWidth="2.5"
            />

            {/* Speed-synced dusk gradient progress arc */}
            <circle
              cx="120"
              cy="120"
              r={RING_RADIUS}
              fill="none"
              stroke={`url(#duskArc-${gradId})`}
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={strokeOffset}
              transform="rotate(-90 120 120)"
            />

            {/* Tilted orbital plane 1 (coral) */}
            <g className="loader-spin-cw" style={{ transformOrigin: '120px 120px' }}>
              <ellipse
                cx="120"
                cy="120"
                rx="82"
                ry="34"
                fill="none"
                stroke="var(--coral)"
                strokeOpacity="0.34"
                strokeWidth="1.2"
                transform="rotate(-28 120 120)"
              />
              <circle
                cx="202"
                cy="120"
                r="3.4"
                fill="var(--coral)"
                transform="rotate(-28 120 120)"
              />
            </g>

            {/* Tilted orbital plane 2 (sky) */}
            <g className="loader-spin-fast" style={{ transformOrigin: '120px 120px' }}>
              <ellipse
                cx="120"
                cy="120"
                rx="78"
                ry="26"
                fill="none"
                stroke="var(--sky)"
                strokeOpacity="0.3"
                strokeWidth="1.15"
                transform="rotate(32 120 120)"
              />
              <circle
                cx="42"
                cy="120"
                r="2.9"
                fill="var(--sky)"
                transform="rotate(32 120 120)"
              />
            </g>

            {/* Tilted orbital plane 3 (subtle fast inner halo) */}
            <g className="loader-spin-med-ccw" style={{ transformOrigin: '120px 120px' }}>
              <ellipse
                cx="120"
                cy="120"
                rx="64"
                ry="54"
                fill="none"
                stroke={`url(#duskTrail-${gradId})`}
                strokeWidth="1.4"
                strokeDasharray="34 260"
                strokeLinecap="round"
                transform="rotate(14 120 120)"
              />
            </g>
          </svg>

          {/* Center floating numeric counter & dual counter-spinning diamond crest */}
          <div className="loader-core-float pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <div className="relative mb-2 flex h-9 w-9 items-center justify-center">
              <svg
                viewBox="0 0 36 36"
                className="loader-crest-spin absolute inset-0 h-full w-full"
                aria-hidden="true"
              >
                <polygon
                  points="18,2 34,18 18,34 2,18"
                  fill="none"
                  stroke={`url(#duskArc-${gradId})`}
                  strokeWidth="1.8"
                />
              </svg>
              <svg
                viewBox="0 0 36 36"
                className="loader-crest-spin-rev h-5 w-5"
                aria-hidden="true"
              >
                <polygon
                  points="18,4 32,18 18,32 4,18"
                  fill={`url(#duskArc-${gradId})`}
                  opacity="0.9"
                />
              </svg>
            </div>

            <div className="flex items-baseline gap-0.5">
              <span
                data-testid="loader-percent"
                className="font-display dusk-text text-5xl font-bold tracking-[-0.04em] tabular-nums sm:text-6xl"
              >
                {String(percent).padStart(2, '0')}
              </span>
              <span className="font-mono text-sm font-bold text-[#55556D] dark:text-[#9494AC]">
                %
              </span>
            </div>
          </div>
        </div>

        {/* Hairline Dusk Progress Bar + Minimal Brand / Kinetic Signal Wave / Speed Readout */}
        <div className="mt-7 w-60 sm:w-76">
          <div className="relative h-[4px] w-full overflow-hidden rounded-full bg-[#111120]/10 dark:bg-white/10">
            <div
              className="dusk-bg relative h-full overflow-hidden rounded-full"
              style={{ width: `${percent}%` }}
            >
              <span
                aria-hidden="true"
                className="loader-shimmer absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/85 to-transparent"
              />
            </div>
          </div>

          <div className="mt-3.5 flex items-center justify-between gap-4 font-mono text-[11px] tracking-[0.1em] text-[#55556D] dark:text-[#9494AC]">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#111120] dark:text-[#F4F4F8]">
              <span className="h-1.5 w-1.5 rounded-full bg-gradient-to-br from-[#2563EB] to-[#E11D48] dark:from-[#38BDF8] dark:to-[#FB7185]" />
              <span>moiz.dev</span>
            </span>

            <span className="inline-flex items-center gap-2">
              <span aria-hidden="true" className="inline-flex h-3 items-end gap-[2px]">
                {WAVE_BARS.map((bar, idx) => (
                  <span
                    key={idx}
                    className={`loader-wave-bar w-[2px] rounded-full ${
                      idx % 2 === 0
                        ? 'bg-[#2563EB] dark:bg-[#38BDF8]'
                        : 'bg-[#E11D48] dark:bg-[#FB7185]'
                    }`}
                    style={{
                      height: '12px',
                      animationDelay: bar.delay,
                      animationDuration: `${(waveBaseDuration * bar.factor).toFixed(2)}s`,
                    }}
                  />
                ))}
              </span>
              <span data-testid="loader-speed" className="tabular-nums">
                {speedText}
              </span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
