import { memo, useEffect, useRef } from 'react';
import { computeCursorFollowAccel, stepSpringFollow } from '../utils/starFollow';

interface InteractiveBackgroundProps {
  theme: 'light' | 'dark';
  paused?: boolean;
}

interface Star {
  x: number;
  y: number;
  vx: number;
  vy: number;
  baseSpeedX: number;
  baseSpeedY: number;
  size: number;
  tint: number; // 0 = cobalt/sky, 1 = rose/coral, 2 = white/slate, 3 = warm starlight
  phase: number;
  twinkleSpeed: number;
  rotation: number;
  rotSpeed: number;
  kind: 0 | 1 | 2; // 0 = dust speck, 1 = 4-point star, 2 = bright hero 4-point star
  alive: boolean;
  respawnTimer: number;
  appear: number; // 0..1 smooth fade-in
  glow: number; // 0..1 hover / follow / drag boost
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  tint: number;
  rot: number;
  rotSpeed: number;
  diamond: boolean;
  twinklePhase: number;
}

interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  tint: number;
}

const TWO_PI = Math.PI * 2;
const WRAP_PAD = 24;
const MAX_PARTICLES = 620;
const MAX_SHOCKWAVES = 16;
const DRAG_THRESHOLD_SQ = 7 * 7;

const LIGHT_RGB = [
  [37, 99, 235],   // Royal Cobalt
  [225, 29, 72],   // Crimson Rose
  [71, 85, 105],   // Slate Ink
  [217, 119, 6],   // Soft Amber
] as const;

const DARK_RGB = [
  [56, 189, 248],  // Sky Blue
  [251, 113, 133], // Sunset Coral
  [244, 244, 248], // Soft White
  [254, 240, 199], // Warm Starlight
] as const;

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function mixRgbString(
  light: readonly [number, number, number],
  dark: readonly [number, number, number],
  themeBlend: number,
  alpha: number
): string {
  const r = Math.round(lerp(light[0], dark[0], themeBlend));
  const g = Math.round(lerp(light[1], dark[1], themeBlend));
  const b = Math.round(lerp(light[2], dark[2], themeBlend));
  return `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
}

/** Draw a crisp concave 4-point star centered at (0,0) inside the current transform. */
function traceFourPointStar(ctx: CanvasRenderingContext2D, outerR: number, innerRatio: number) {
  const innerR = outerR * innerRatio;
  ctx.beginPath();
  ctx.moveTo(0, -outerR);
  ctx.quadraticCurveTo(innerR * 0.45, -innerR * 0.45, outerR, 0);
  ctx.quadraticCurveTo(innerR * 0.45, innerR * 0.45, 0, outerR);
  ctx.quadraticCurveTo(-innerR * 0.45, innerR * 0.45, -outerR, 0);
  ctx.quadraticCurveTo(-innerR * 0.45, -innerR * 0.45, 0, -outerR);
  ctx.closePath();
}

function isInteractiveTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(
    target.closest(
      'button, a, input, textarea, select, label, [role="dialog"], [role="button"], [role="tab"], [data-cursor="canvas"], canvas'
    )
  );
}

function InteractiveBackgroundImpl({ theme, paused = false }: InteractiveBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const themeRef = useRef(theme);
  const pausedRef = useRef(paused);
  const resumeRef = useRef<(() => void) | null>(null);
  themeRef.current = theme;
  pausedRef.current = paused;

  useEffect(() => {
    if (!paused) {
      resumeRef.current?.();
    }
  }, [paused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true, desynchronized: true });
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let rafId = 0;
    let resizeRaf = 0;
    let lastTs = performance.now();
    let elapsedSec = 0;
    let themeBlend = themeRef.current === 'dark' ? 1 : 0;

    let stars: Star[] = [];
    const particles: BurstParticle[] = [];
    const shockwaves: Shockwave[] = [];

    // Raw & smoothed pointer state for silky, non-attached star following
    let pointerX = -9999;
    let pointerY = -9999;
    let smoothCursorX = -9999;
    let smoothCursorY = -9999;
    let cursorVx = 0;
    let cursorVy = 0;
    let pointerInside = false;
    let hasCursorSeed = false;

    // Click-to-burst + smooth spring drag state
    let activePointerId: number | null = null;
    let grabbedStarIdx = -1;
    let downX = 0;
    let downY = 0;
    let isDragging = false;
    let trailAccum = 0;

    const makeStar = (x: number, y: number, appearImmediate: boolean): Star => {
      const roll = Math.random();
      const kind: 0 | 1 | 2 = roll < 0.34 ? 0 : roll < 0.86 ? 1 : 2;
      const size =
        kind === 0
          ? 1.1 + Math.random() * 1.15
          : kind === 1
            ? 3.8 + Math.random() * 3.8
            : 7.2 + Math.random() * 4.4;
      const angle = Math.random() * TWO_PI;
      const speed = kind === 0 ? 5 + Math.random() * 8 : 7 + Math.random() * 13;
      const tintRoll = Math.random();
      const tint =
        tintRoll < 0.42 ? 2 : tintRoll < 0.66 ? 0 : tintRoll < 0.84 ? 1 : 3;

      return {
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        baseSpeedX: Math.cos(angle) * speed,
        baseSpeedY: Math.sin(angle) * speed,
        size,
        tint,
        phase: Math.random() * TWO_PI,
        twinkleSpeed: 1.1 + Math.random() * 2.1,
        rotation: kind === 2 ? Math.random() * 0.4 - 0.2 : (Math.random() - 0.5) * 0.5,
        rotSpeed: (Math.random() - 0.5) * (kind === 0 ? 0 : 0.22),
        kind,
        alive: true,
        respawnTimer: 0,
        appear: appearImmediate ? 1 : 0,
        glow: 0,
      };
    };

    const initStars = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      const area = width * height;
      const targetCount = Math.max(54, Math.min(108, Math.round(area / 13500)));
      stars = Array.from({ length: targetCount }, () =>
        makeStar(Math.random() * width, Math.random() * height, true)
      );
      grabbedStarIdx = -1;
      isDragging = false;
      activePointerId = null;
    };

    const spawnParticles = (
      cx: number,
      cy: number,
      baseTint: number,
      amount: number,
      minSpeed: number,
      maxSpeed: number,
      minLife: number,
      maxLife: number,
      maxSize: number
    ) => {
      for (let i = 0; i < amount; i += 1) {
        if (particles.length >= MAX_PARTICLES) {
          particles.shift();
        }
        const angle = (i / amount) * TWO_PI + (Math.random() - 0.5) * 0.48;
        const speed = minSpeed + Math.random() * (maxSpeed - minSpeed);
        const life = minLife + Math.random() * (maxLife - minLife);
        const tintRoll = Math.random();
        const tint = tintRoll < 0.52 ? baseTint : tintRoll < 0.8 ? 2 : tintRoll < 0.92 ? 0 : 1;

        particles.push({
          x: cx + (Math.random() - 0.5) * 4,
          y: cy + (Math.random() - 0.5) * 4,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 0.9 + Math.random() * maxSize,
          life,
          maxLife: life,
          tint,
          rot: Math.random() * TWO_PI,
          rotSpeed: (Math.random() - 0.5) * 5.5,
          diamond: Math.random() < 0.48,
          twinklePhase: Math.random() * TWO_PI,
        });
      }
    };

    const burstStar = (idx: number) => {
      const star = stars[idx];
      if (!star || !star.alive) return;
      const count = star.kind === 2 ? 48 : star.kind === 1 ? 38 : 26;
      const maxSpd = star.kind === 2 ? 255 : star.kind === 1 ? 215 : 165;

      spawnParticles(star.x, star.y, star.tint, count, 36, maxSpd, 0.55, 1.35, star.kind === 2 ? 3.2 : 2.5);

      if (shockwaves.length >= MAX_SHOCKWAVES) shockwaves.shift();
      shockwaves.push({
        x: star.x,
        y: star.y,
        radius: Math.max(4, star.size * 0.8),
        maxRadius: star.kind === 2 ? 64 : star.kind === 1 ? 48 : 34,
        life: 0.46,
        maxLife: 0.46,
        tint: star.tint,
      });

      star.alive = false;
      star.glow = 0;
      star.appear = 0;
      star.respawnTimer = 2.0 + Math.random() * 2.1;
    };

    const findNearestStar = (x: number, y: number, maxRadius: number): number => {
      const maxSq = maxRadius * maxRadius;
      let bestIdx = -1;
      let bestDistSq = maxSq;
      for (let i = 0; i < stars.length; i += 1) {
        const s = stars[i];
        if (!s.alive) continue;
        const dx = s.x - x;
        const dy = s.y - y;
        const dSq = dx * dx + dy * dy;
        const effectiveBias = Math.max(0, dSq - s.size * s.size * 2);
        if (dSq < maxSq && effectiveBias < bestDistSq) {
          bestDistSq = effectiveBias;
          bestIdx = i;
        }
      }
      return bestIdx;
    };

    const draw = (dt: number) => {
      elapsedSec += dt;

      const themeTarget = themeRef.current === 'dark' ? 1 : 0;
      const themeEase = dt > 0 ? 1 - Math.exp(-7 * dt) : 1;
      themeBlend =
        Math.abs(themeTarget - themeBlend) < 0.002
          ? themeTarget
          : lerp(themeBlend, themeTarget, themeEase);

      // Smooth virtual cursor + velocity ONLY while dragging so idle hover does zero work
      if (activePointerId !== null && isDragging) {
        if (!hasCursorSeed) {
          smoothCursorX = pointerX;
          smoothCursorY = pointerY;
          cursorVx = 0;
          cursorVy = 0;
          hasCursorSeed = true;
        } else if (dt > 0) {
          const prevX = smoothCursorX;
          const prevY = smoothCursorY;
          const cursorEase = 1 - Math.exp(-9.5 * dt);
          smoothCursorX = lerp(smoothCursorX, pointerX, cursorEase);
          smoothCursorY = lerp(smoothCursorY, pointerY, cursorEase);
          const rawVx = (smoothCursorX - prevX) / dt;
          const rawVy = (smoothCursorY - prevY) / dt;
          const clampSpeed = 420;
          const rawSpeed = Math.hypot(rawVx, rawVy);
          const scale = rawSpeed > clampSpeed ? clampSpeed / rawSpeed : 1;
          const velEase = 1 - Math.exp(-8 * dt);
          cursorVx = lerp(cursorVx, rawVx * scale, velEase);
          cursorVy = lerp(cursorVy, rawVy * scale, velEase);
        }
      } else if (dt > 0) {
        const decay = Math.exp(-5 * dt);
        cursorVx *= decay;
        cursorVy *= decay;
      }

      const hoverStarIdx =
        pointerInside && grabbedStarIdx === -1 ? findNearestStar(pointerX, pointerY, 58) : -1;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const dragDamp = dt > 0 ? Math.exp(-2.8 * dt) : 1;
      const glowEase = dt > 0 ? 1 - Math.exp(-9 * dt) : 1;
      const appearEase = dt > 0 ? 1 - Math.exp(-2.6 * dt) : 1;
      const wrapW = width + WRAP_PAD;
      const wrapH = height + WRAP_PAD;

      // 1. Update & render stars
      for (let i = 0; i < stars.length; i += 1) {
        const s = stars[i];
        if (!s.alive) {
          s.respawnTimer -= dt;
          if (s.respawnTimer <= 0) {
            stars[i] = makeStar(Math.random() * width, Math.random() * height, false);
          }
          continue;
        }

        s.appear = lerp(s.appear, 1, appearEase);

        const isGrabbed = i === grabbedStarIdx && isDragging;
        const dragActive = activePointerId !== null && isDragging;
        let followInfluence = 0;

        if (!reducedMotion && isGrabbed) {
          // Smooth spring follow toward pointer — glides organically instead of snapping 1:1
          const prevX = s.x;
          const prevY = s.y;
          const next = stepSpringFollow(
            s.x,
            s.y,
            s.vx,
            s.vy,
            pointerX,
            pointerY,
            dt,
            34,
            6.2,
            560
          );
          s.x = next.x;
          s.y = next.y;
          s.vx = next.vx;
          s.vy = next.vy;
          s.rotation += (s.rotSpeed + Math.hypot(s.vx, s.vy) * 0.0025) * dt;
          followInfluence = 1;

          // Emit sparkling stardust trail along the star's real curved path
          trailAccum += Math.hypot(s.x - prevX, s.y - prevY);
          if (trailAccum >= 11) {
            trailAccum = 0;
            spawnParticles(s.x, s.y, s.tint, 3, 10, 44, 0.35, 0.72, 2.0);
          }
        } else if (!reducedMotion) {
          // When not dragging (or after releasing), smoothly return to each star's own cosmic flow
          const blendBack = dt > 0 ? 1 - Math.exp(-2.2 * dt) : 0;
          s.vx = lerp(s.vx, s.baseSpeedX, blendBack);
          s.vy = lerp(s.vy, s.baseSpeedY, blendBack);

          // Nearby stars follow the cursor ONLY while clicking/tapping and dragging
          if (dragActive && hasCursorSeed) {
            const influenceR = s.kind === 2 ? 340 : s.kind === 1 ? 285 : 225;
            const followStr = s.kind === 2 ? 340 : s.kind === 1 ? 275 : 165;
            const deadZone = s.kind === 2 ? 52 : s.kind === 1 ? 44 : 34;
            const wakeStr = s.kind === 2 ? 1.2 : s.kind === 1 ? 1.0 : 0.65;
            const acc = computeCursorFollowAccel(
              s.x,
              s.y,
              smoothCursorX,
              smoothCursorY,
              cursorVx,
              cursorVy,
              influenceR,
              followStr,
              deadZone,
              wakeStr
            );
            if (acc.influence > 0) {
              followInfluence = acc.influence;
              s.vx += acc.ax * dt;
              s.vy += acc.ay * dt;
              const maxDragSpd = s.kind === 2 ? 260 : s.kind === 1 ? 210 : 140;
              const spd = Math.hypot(s.vx, s.vy);
              if (spd > maxDragSpd) {
                const scale = maxDragSpd / spd;
                s.vx *= scale;
                s.vy *= scale;
              }
            }
          }

          s.x += s.vx * dt;
          s.y += s.vy * dt;
          s.rotation += (s.rotSpeed + followInfluence * 0.28) * dt;

          if (s.x < -WRAP_PAD) s.x = wrapW;
          else if (s.x > wrapW) s.x = -WRAP_PAD;
          if (s.y < -WRAP_PAD) s.y = wrapH;
          else if (s.y > wrapH) s.y = -WRAP_PAD;
        }

        const isHovered = i === hoverStarIdx || (i === grabbedStarIdx && !isDragging);
        const targetGlow = isGrabbed
          ? 1
          : isHovered
            ? 0.82
            : Math.min(0.42, followInfluence * 0.48);
        s.glow = lerp(s.glow, targetGlow, glowEase);

        const twinkle = reducedMotion
          ? 0.85
          : 0.58 + 0.42 * Math.sin(elapsedSec * s.twinkleSpeed + s.phase);
        const scale = (0.35 + 0.65 * s.appear) * (1 + s.glow * 0.42);
        const drawR = s.size * scale;

        const baseAlpha =
          s.kind === 0
            ? lerp(0.32, 0.46, themeBlend)
            : s.kind === 1
              ? lerp(0.46, 0.72, themeBlend)
              : lerp(0.62, 0.9, themeBlend);
        const alpha = Math.min(1, baseAlpha * twinkle * s.appear + s.glow * 0.35);

        if (s.kind === 2 || s.glow > 0.08) {
          const haloR = drawR * (s.glow > 0.08 ? 2.55 : 1.9);
          const grad = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, haloR);
          const auraAlpha = (s.kind === 2 ? 0.2 : 0) * twinkle * s.appear + s.glow * 0.34;
          grad.addColorStop(0, mixRgbString(LIGHT_RGB[s.tint], DARK_RGB[s.tint], themeBlend, auraAlpha));
          grad.addColorStop(1, mixRgbString(LIGHT_RGB[s.tint], DARK_RGB[s.tint], themeBlend, 0));
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(s.x, s.y, haloR, 0, TWO_PI);
          ctx.fill();
        }

        if (s.kind === 0) {
          ctx.beginPath();
          ctx.arc(s.x, s.y, drawR, 0, TWO_PI);
          ctx.fillStyle = mixRgbString(LIGHT_RGB[s.tint], DARK_RGB[s.tint], themeBlend, alpha);
          ctx.fill();
        } else {
          ctx.save();
          ctx.translate(s.x, s.y);
          ctx.rotate(s.rotation + s.glow * 0.32);
          traceFourPointStar(ctx, drawR, s.kind === 2 ? 0.24 : 0.28);
          ctx.fillStyle = mixRgbString(LIGHT_RGB[s.tint], DARK_RGB[s.tint], themeBlend, alpha);
          ctx.fill();

          if (s.kind === 2 || s.glow > 0.15) {
            ctx.beginPath();
            ctx.arc(0, 0, Math.max(1.1, drawR * 0.18), 0, TWO_PI);
            ctx.fillStyle = mixRgbString(
              LIGHT_RGB[s.tint],
              DARK_RGB[2],
              themeBlend,
              Math.min(1, alpha * 1.1)
            );
            ctx.fill();
          }
          ctx.restore();
        }
      }

      // 2. Render expanding burst shockwave rings
      let swWrite = 0;
      for (let i = 0; i < shockwaves.length; i += 1) {
        const sw = shockwaves[i];
        sw.life -= dt;
        if (sw.life <= 0) continue;
        const t = 1 - sw.life / sw.maxLife;
        const eased = 1 - Math.pow(1 - t, 3);
        const r = lerp(sw.radius, sw.maxRadius, eased);
        const a = (1 - t) * lerp(0.32, 0.52, themeBlend);
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, r, 0, TWO_PI);
        ctx.lineWidth = Math.max(0.6, (1 - t) * 1.8);
        ctx.strokeStyle = mixRgbString(LIGHT_RGB[sw.tint], DARK_RGB[sw.tint], themeBlend, a);
        ctx.stroke();
        shockwaves[swWrite++] = sw;
      }
      shockwaves.length = swWrite;

      // 3. Update & render burst stardust particles (in-place compact for zero GC)
      let pWrite = 0;
      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        p.life -= dt;
        if (p.life <= 0) continue;

        p.vx *= dragDamp;
        p.vy *= dragDamp;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.rotSpeed * dt;

        const lifeFrac = p.life / p.maxLife;
        const sparkTwinkle = 0.68 + 0.32 * Math.sin(elapsedSec * 14 + p.twinklePhase);
        const alpha = Math.pow(lifeFrac, 0.85) * sparkTwinkle * lerp(0.85, 1, themeBlend);
        const pr = p.size * (0.35 + 0.65 * lifeFrac);

        ctx.fillStyle = mixRgbString(LIGHT_RGB[p.tint], DARK_RGB[p.tint], themeBlend, alpha);
        if (p.diamond && pr > 1.05) {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          traceFourPointStar(ctx, pr * 1.35, 0.32);
          ctx.fill();
          ctx.restore();
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, pr, 0, TWO_PI);
          ctx.fill();
        }
        particles[pWrite++] = p;
      }
      particles.length = pWrite;
    };

    const loop = (now: number) => {
      if (document.hidden || pausedRef.current) {
        rafId = 0;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      draw(dt);
      rafId = window.requestAnimationFrame(loop);
    };

    const startLoop = () => {
      if (!rafId && !document.hidden && !pausedRef.current) {
        lastTs = performance.now();
        rafId = window.requestAnimationFrame(loop);
      }
    };
    resumeRef.current = startLoop;

    const onPointerDown = (e: PointerEvent) => {
      if (pausedRef.current) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (isInteractiveTarget(e.target)) return;

      const grabRadius = e.pointerType === 'touch' ? 68 : 54;
      const hitIdx = findNearestStar(e.clientX, e.clientY, grabRadius);

      activePointerId = e.pointerId;
      downX = e.clientX;
      downY = e.clientY;
      trailAccum = 0;
      isDragging = false;
      grabbedStarIdx = hitIdx;
      pointerX = e.clientX;
      pointerY = e.clientY;
      smoothCursorX = e.clientX;
      smoothCursorY = e.clientY;
      cursorVx = 0;
      cursorVy = 0;
      hasCursorSeed = true;
      pointerInside = true;
    };

    const onPointerMove = (e: PointerEvent) => {
      pointerX = e.clientX;
      pointerY = e.clientY;
      pointerInside = true;

      if (activePointerId !== e.pointerId) return;
      if (grabbedStarIdx !== -1 && !stars[grabbedStarIdx]?.alive) {
        grabbedStarIdx = -1;
      }

      const ddx = e.clientX - downX;
      const ddy = e.clientY - downY;
      if (!isDragging && ddx * ddx + ddy * ddy > DRAG_THRESHOLD_SQ) {
        isDragging = true;
      }
    };

    const finishPointer = (e: PointerEvent, cancelled: boolean) => {
      if (activePointerId !== e.pointerId) return;

      const idx = grabbedStarIdx;
      const wasDragging = isDragging;
      activePointerId = null;
      grabbedStarIdx = -1;
      isDragging = false;
      hasCursorSeed = false;
      cursorVx = 0;
      cursorVy = 0;

      if (cancelled) return;

      if (wasDragging) {
        // Release cleanly — let the stars smoothly settle back into their own cosmic flow
        if (idx !== -1 && stars[idx]?.alive) {
          const maxThrow = 220;
          const speed = Math.hypot(stars[idx].vx, stars[idx].vy);
          if (speed > maxThrow) {
            const scale = maxThrow / speed;
            stars[idx].vx *= scale;
            stars[idx].vy *= scale;
          }
          if (!reducedMotion) {
            spawnParticles(stars[idx].x, stars[idx].y, stars[idx].tint, 6, 16, 62, 0.32, 0.68, 2.0);
          }
        }
        return;
      }

      if (idx !== -1 && stars[idx]?.alive) {
        burstStar(idx);
      } else if (!reducedMotion) {
        spawnParticles(e.clientX, e.clientY, Math.random() < 0.5 ? 0 : 1, 22, 28, 150, 0.45, 0.95, 2.1);
        if (shockwaves.length >= MAX_SHOCKWAVES) shockwaves.shift();
        shockwaves.push({
          x: e.clientX,
          y: e.clientY,
          radius: 3,
          maxRadius: 32,
          life: 0.36,
          maxLife: 0.36,
          tint: 0,
        });
      }
    };

    const onPointerUp = (e: PointerEvent) => finishPointer(e, false);
    const onPointerCancel = (e: PointerEvent) => finishPointer(e, true);
    const onPointerLeave = () => {
      pointerInside = false;
    };
    const onBlur = () => {
      pointerInside = false;
      activePointerId = null;
      grabbedStarIdx = -1;
      isDragging = false;
      hasCursorSeed = false;
      cursorVx = 0;
      cursorVy = 0;
    };

    const onVisibility = () => {
      if (document.hidden && rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      } else {
        startLoop();
      }
    };

    const onResize = () => {
      if (resizeRaf) return;
      resizeRaf = window.requestAnimationFrame(() => {
        resizeRaf = 0;
        initStars();
        draw(0);
      });
    };

    initStars();
    draw(0);

    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    window.addEventListener('pointercancel', onPointerCancel, { passive: true });
    window.addEventListener('blur', onBlur);
    document.addEventListener('pointerleave', onPointerLeave);
    document.addEventListener('mouseleave', onPointerLeave);
    document.addEventListener('visibilitychange', onVisibility);

    startLoop();

    return () => {
      resumeRef.current = null;
      if (rafId) window.cancelAnimationFrame(rafId);
      if (resizeRaf) window.cancelAnimationFrame(resizeRaf);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerCancel);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('pointerleave', onPointerLeave);
      document.removeEventListener('mouseleave', onPointerLeave);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="dusk-washes pointer-events-none fixed inset-0 z-0 overflow-hidden contain-strict"
    >
      <canvas
        ref={canvasRef}
        data-testid="interactive-background"
        className="h-full w-full"
      />
    </div>
  );
}

export const InteractiveBackground = memo(InteractiveBackgroundImpl);
