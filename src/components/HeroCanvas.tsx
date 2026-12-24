import { memo, useEffect, useRef } from 'react';

interface HeroCanvasProps {
  theme: 'light' | 'dark';
  compact?: boolean;
}

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

const CUBE_VERTICES: Vec3[] = [
  { x: -1, y: -1, z: -1 },
  { x: 1, y: -1, z: -1 },
  { x: 1, y: 1, z: -1 },
  { x: -1, y: 1, z: -1 },
  { x: -1, y: -1, z: 1 },
  { x: 1, y: -1, z: 1 },
  { x: 1, y: 1, z: 1 },
  { x: -1, y: 1, z: 1 },
];

const CUBE_EDGES: readonly [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 0],
  [4, 5], [5, 6], [6, 7], [7, 4],
  [0, 4], [1, 5], [2, 6], [3, 7],
];

function createPrism(cx: number, cy: number, cz: number, sx: number, sy: number, sz: number): Vec3[] {
  return CUBE_VERTICES.map((v) => ({
    x: cx + v.x * sx,
    y: cy + v.y * sy,
    z: cz + v.z * sz,
  }));
}

const STRUCTURES = [
  { verts: createPrism(0, 0.28, 0, 1.15, 0.08, 0.85), accent: false }, // Base slab
  { verts: createPrism(-0.35, -0.18, -0.1, 0.62, 0.38, 0.56), accent: true }, // Main wing
  { verts: createPrism(0.45, -0.02, 0.16, 0.44, 0.22, 0.42), accent: false }, // Courtyard pavilion
  { verts: createPrism(-0.35, -0.62, -0.1, 0.72, 0.05, 0.66), accent: false }, // Cantilever roof
];

// Precomputed orbit ring trigonometry lookup table (zero sin/cos calls per frame!)
const RING_RADIUS = 1.48;
const RING_SEGMENTS = 64;
const RING_X = new Float32Array(RING_SEGMENTS + 1);
const RING_Y = new Float32Array(RING_SEGMENTS + 1);
const RING_Z = new Float32Array(RING_SEGMENTS + 1);
for (let i = 0; i <= RING_SEGMENTS; i += 1) {
  const angle = (i / RING_SEGMENTS) * Math.PI * 2;
  RING_X[i] = Math.cos(angle) * RING_RADIUS;
  RING_Y[i] = Math.sin(angle) * 0.18 - 0.12;
  RING_Z[i] = Math.sin(angle) * RING_RADIUS;
}

const GRID_RANGE = 1.6;
const GRID_LINES = 6;
const TWO_PI = Math.PI * 2;

function HeroCanvasImpl({ theme, compact = false }: HeroCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const themeRef = useRef(theme);
  themeRef.current = theme;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    // Cached offscreen static blueprint grid (rebuilt strictly on resize or theme change)
    const gridCanvas = document.createElement('canvas');
    const gridCtx = gridCanvas.getContext('2d');
    let lastGridTheme: 'light' | 'dark' | null = null;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = 320;
    let height = 320;
    let dpr = 1;
    let rectLeft = 0;
    let rectTop = 0;
    let rafId = 0;

    let yaw = 0.65;
    let pitch = 0.38;
    let targetYaw = 0.65;
    let targetPitch = 0.38;
    let isDragging = false;
    let lastX = 0;
    let lastY = 0;
    let pointerOffsetX = 0;
    let pointerOffsetY = 0;
    let lastTs = performance.now();

    // Reusable projection scratch buffers (zero per-frame heap allocations!)
    const projX = new Float32Array(8);
    const projY = new Float32Array(8);
    let outX = 0;
    let outY = 0;
    let cosY = 1;
    let sinY = 0;
    let cosP = 1;
    let sinP = 0;
    let halfW = 160;
    let centerY = 163;
    let scale = 100;

    const projectInto = (x: number, y: number, z: number) => {
      const x1 = x * cosY - z * sinY;
      const z1 = x * sinY + z * cosY;
      const y2 = y * cosP - z1 * sinP;
      const z2 = y * sinP + z1 * cosP;
      const persp = 4.4 / (4.4 + z2);
      outX = halfW + x1 * scale * persp;
      outY = centerY + y2 * scale * persp;
    };

    const rebuildGridCache = (isDark: boolean) => {
      if (!gridCtx) return;
      gridCanvas.width = canvas.width;
      gridCanvas.height = canvas.height;
      gridCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      gridCtx.clearRect(0, 0, width, height);

      const step = 36;
      gridCtx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.04)' : 'rgba(17, 17, 32, 0.05)';
      gridCtx.lineWidth = 1;
      gridCtx.beginPath();
      for (let x = (width % step) / 2; x < width; x += step) {
        gridCtx.moveTo(x, 0);
        gridCtx.lineTo(x, height);
      }
      for (let y = (height % step) / 2; y < height; y += step) {
        gridCtx.moveTo(0, y);
        gridCtx.lineTo(width, y);
      }
      gridCtx.stroke();
      lastGridTheme = isDark ? 'dark' : 'light';
    };

    const updateRect = () => {
      const rect = canvas.getBoundingClientRect();
      rectLeft = rect.left;
      rectTop = rect.top;
      return rect;
    };

    const resize = () => {
      const rect = updateRect();
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = Math.max(240, rect.width);
      height = Math.max(240, rect.height);
      halfW = width * 0.5;
      centerY = height * 0.51;
      scale = Math.min(width, height) * 0.33;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      rebuildGridCache(themeRef.current === 'dark');
    };

    // Smoothly interpolated theme blend (0 = light, 1 = dark)
    let themeBlend = themeRef.current === 'dark' ? 1 : 0;
    const mixRgb = (
      l: readonly [number, number, number],
      d: readonly [number, number, number],
      alpha: number
    ) => {
      const r = Math.round(l[0] + (d[0] - l[0]) * themeBlend);
      const g = Math.round(l[1] + (d[1] - l[1]) * themeBlend);
      const b = Math.round(l[2] + (d[2] - l[2]) * themeBlend);
      return `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
    };

    const draw = (timeSec: number, dt: number) => {
      const isDark = themeRef.current === 'dark';
      const activeTheme = isDark ? 'dark' : 'light';
      if (lastGridTheme !== activeTheme) {
        rebuildGridCache(isDark);
      }

      const themeTarget = isDark ? 1 : 0;
      const themeEase = dt > 0 ? 1 - Math.exp(-7 * dt) : 1;
      themeBlend =
        Math.abs(themeTarget - themeBlend) < 0.002
          ? themeTarget
          : themeBlend + (themeTarget - themeBlend) * themeEase;

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(gridCanvas, 0, 0);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const edgeMain = mixRgb([225, 29, 72], [251, 113, 133], 0.44 + 0.08 * themeBlend);
      const edgeAccent = mixRgb([37, 99, 235], [56, 189, 248], 1);
      const fillAccent = mixRgb([37, 99, 235], [56, 189, 248], 0.14 - 0.02 * themeBlend);
      const fillAccentAlt = mixRgb([225, 29, 72], [251, 113, 133], 0.06 + 0.03 * themeBlend);
      const fillSlab = mixRgb([225, 29, 72], [251, 113, 133], 0.04 + 0.005 * themeBlend);

      // Smooth frame-rate independent orbit interpolation
      if (!isDragging && !reducedMotion) {
        targetYaw += dt * 0.17;
      }
      const ease = dt > 0 ? 1 - Math.exp(-6 * dt) : 1;
      yaw += (targetYaw + pointerOffsetX - yaw) * ease;
      pitch += (targetPitch + pointerOffsetY - pitch) * ease;

      // Compute trigonometry ONCE per frame instead of 120+ times!
      cosY = Math.cos(yaw);
      sinY = Math.sin(yaw);
      cosP = Math.cos(pitch);
      sinP = Math.sin(pitch);

      // Ground plane perspective lattice
      ctx.strokeStyle = mixRgb([37, 99, 235], [56, 189, 248], 0.13 + 0.02 * themeBlend);
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i <= GRID_LINES; i += 1) {
        const t = -GRID_RANGE + (i / GRID_LINES) * GRID_RANGE * 2;
        projectInto(t, 0.42, -GRID_RANGE);
        ctx.moveTo(outX, outY);
        projectInto(t, 0.42, GRID_RANGE);
        ctx.lineTo(outX, outY);

        projectInto(-GRID_RANGE, 0.42, t);
        ctx.moveTo(outX, outY);
        projectInto(GRID_RANGE, 0.42, t);
        ctx.lineTo(outX, outY);
      }
      ctx.stroke();

      // Orbiting geometric ring from precomputed trig table
      ctx.beginPath();
      ctx.strokeStyle = isDark ? 'rgba(251, 113, 133, 0.44)' : 'rgba(225, 29, 72, 0.30)';
      ctx.setLineDash([4, 6]);
      for (let i = 0; i <= RING_SEGMENTS; i += 1) {
        projectInto(RING_X[i], RING_Y[i], RING_Z[i]);
        if (i === 0) ctx.moveTo(outX, outY);
        else ctx.lineTo(outX, outY);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Draw nested architectural volumes using reusable scratch arrays
      for (let s = 0; s < STRUCTURES.length; s += 1) {
        const struct = STRUCTURES[s];
        const verts = struct.verts;
        for (let v = 0; v < 8; v += 1) {
          const p = verts[v];
          projectInto(p.x, p.y, p.z);
          projX[v] = outX;
          projY[v] = outY;
        }

        ctx.beginPath();
        ctx.moveTo(projX[0], projY[0]);
        ctx.lineTo(projX[1], projY[1]);
        ctx.lineTo(projX[2], projY[2]);
        ctx.lineTo(projX[3], projY[3]);
        ctx.closePath();
        ctx.fillStyle = struct.accent ? fillAccent : fillSlab;
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(projX[4], projY[4]);
        ctx.lineTo(projX[5], projY[5]);
        ctx.lineTo(projX[6], projY[6]);
        ctx.lineTo(projX[7], projY[7]);
        ctx.closePath();
        ctx.fillStyle = struct.accent ? fillAccentAlt : fillSlab;
        ctx.fill();

        ctx.strokeStyle = struct.accent ? edgeAccent : edgeMain;
        ctx.lineWidth = struct.accent ? 1.55 : 1.1;
        ctx.beginPath();
        for (let e = 0; e < CUBE_EDGES.length; e += 1) {
          const i = CUBE_EDGES[e][0];
          const j = CUBE_EDGES[e][1];
          ctx.moveTo(projX[i], projY[i]);
          ctx.lineTo(projX[j], projY[j]);
        }
        ctx.stroke();

        if (struct.accent) {
          ctx.fillStyle = edgeAccent;
          ctx.beginPath();
          for (let v = 0; v < 8; v += 1) {
            ctx.moveTo(projX[v] + 2.5, projY[v]);
            ctx.arc(projX[v], projY[v], 2.5, 0, TWO_PI);
          }
          ctx.fill();
        }
      }

      const orbAngle = reducedMotion ? 1.1 : timeSec * 0.72;
      projectInto(
        Math.cos(orbAngle) * RING_RADIUS,
        Math.sin(orbAngle) * 0.18 - 0.12,
        Math.sin(orbAngle) * RING_RADIUS
      );
      ctx.beginPath();
      ctx.arc(outX, outY, 4.5, 0, TWO_PI);
      ctx.fillStyle = edgeAccent;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(outX, outY, 10, 0, TWO_PI);
      ctx.strokeStyle = isDark ? 'rgba(56, 189, 248, 0.45)' : 'rgba(37, 99, 235, 0.35)';
      ctx.lineWidth = 1;
      ctx.stroke();
    };

    let isInView = true;
    const loop = (now: number) => {
      if (!isInView || document.hidden) {
        rafId = 0;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      draw(now / 1000, dt);
      rafId = window.requestAnimationFrame(loop);
    };

    const startLoop = () => {
      if (!reducedMotion && !rafId && isInView && !document.hidden) {
        lastTs = performance.now();
        rafId = window.requestAnimationFrame(loop);
      }
    };

    const onVisibility = () => {
      if (document.hidden && rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      } else {
        startLoop();
      }
    };

    const viewObserver =
      'IntersectionObserver' in window
        ? new IntersectionObserver(
            (entries) => {
              isInView = Boolean(entries[0]?.isIntersecting);
              if (isInView) {
                startLoop();
              } else if (rafId) {
                window.cancelAnimationFrame(rafId);
                rafId = 0;
              }
            },
            { threshold: 0.05 }
          )
        : null;
    viewObserver?.observe(canvas);

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            resize();
            draw(performance.now() / 1000, 0);
          })
        : null;
    resizeObserver?.observe(canvas);

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      updateRect();
      canvas.setPointerCapture(e.pointerId);
      startLoop();
    };

    const onPointerEnter = () => {
      updateRect();
    };

    const onPointerMove = (e: PointerEvent) => {
      if (isDragging) {
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        lastX = e.clientX;
        lastY = e.clientY;
        targetYaw += dx * 0.008;
        targetPitch = Math.max(-0.5, Math.min(1.05, targetPitch + dy * 0.006));
      } else if (width > 0 && height > 0) {
        const nx = (e.clientX - rectLeft) / width - 0.5;
        const ny = (e.clientY - rectTop) / height - 0.5;
        pointerOffsetX = nx * 0.25;
        pointerOffsetY = ny * 0.18;
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      isDragging = false;
      if (canvas.hasPointerCapture(e.pointerId)) {
        canvas.releasePointerCapture(e.pointerId);
      }
    };

    const onPointerLeave = () => {
      isDragging = false;
      pointerOffsetX = 0;
      pointerOffsetY = 0;
    };

    resize();
    draw(0, 0);
    window.addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    canvas.addEventListener('pointerenter', onPointerEnter, { passive: true });
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove, { passive: true });
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointerleave', onPointerLeave);

    startLoop();

    return () => {
      viewObserver?.disconnect();
      resizeObserver?.disconnect();
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
      canvas.removeEventListener('pointerenter', onPointerEnter);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointerleave', onPointerLeave);
    };
  }, []);

  return (
    <div
      data-cursor="canvas"
      className={`relative flex h-full w-full flex-col justify-between overflow-hidden rounded-2xl border border-[#E2E2F0] bg-[#EFEFF8]/75 p-4 transition-colors hover:border-[#2563EB]/50 dark:border-white/[0.08] dark:bg-[#090910]/92 dark:hover:border-[#38BDF8]/45 ${
        compact ? 'min-h-[260px]' : 'min-h-[320px] sm:min-h-[380px] lg:min-h-[430px] p-5'
      }`}
    >
      <div className="pointer-events-none relative z-10 flex items-center justify-between text-[11px] text-[#55556D] dark:text-[#9494AC]">
        <span className="font-display font-bold text-[#111120] dark:text-[#F4F4F8]">3D Wireframe</span>
        <span className="font-mono tabular-nums">Orbit preview</span>
      </div>

      <canvas
        ref={canvasRef}
        data-testid="hero-spatial-canvas"
        aria-label="Interactive rotating 3D architectural wireframe model"
        className="absolute inset-0 h-full w-full touch-none"
      />

      <div className="pointer-events-none relative z-10 flex items-center justify-between text-[11px] text-[#55556D] dark:text-[#9494AC]">
        <span>Unity 6 · R3F · OpenGL</span>
        <span className="font-mono tabular-nums text-[#2563EB] dark:text-[#38BDF8]">WebGL</span>
      </div>
    </div>
  );
}

export const HeroCanvas = memo(HeroCanvasImpl);
