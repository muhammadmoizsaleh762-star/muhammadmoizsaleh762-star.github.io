import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { resolveRunnerHit, type RunnerObstacle } from '../../utils/portfolioLogic';
import { insertionSortByZDesc } from '../../utils/spatialDsa';

// Reuse a single AudioContext across all synth effects (avoids browser 6-context hardware limit & stutter)
let sharedAudioCtx: AudioContext | null = null;

function getSharedAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!sharedAudioCtx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      sharedAudioCtx = new AudioCtx();
    } catch {
      return null;
    }
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

function playSynthTone(freq: number, duration = 0.08, type: OscillatorType = 'triangle') {
  const ctx = getSharedAudioContext();
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.075, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch {
    // AudioContext blocked or unavailable
  }
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
}

const BEST_SCORE_KEY = 'moiz-runner-best';
// Unified symmetric track coordinates:
// Outer left rail = -1.5, Lane 0 = -1.0, Divider = -0.5, Lane 1 = 0.0, Divider = +0.5, Lane 2 = +1.0, Outer right rail = +1.5
const PLAYER_Z = 0.06;
const HIT_MIN_Z = 0.0;
const HIT_MAX_Z = 0.12;
const TWO_PI = Math.PI * 2;

export function RunnerDemo() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [status, setStatus] = useState<'ready' | 'playing' | 'gameover'>('ready');
  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem(BEST_SCORE_KEY) || '0');
      return Number.isFinite(saved) && saved > 0 ? saved : 0;
    } catch {
      return 0;
    }
  });
  const [soundOn, setSoundOn] = useState(false);

  const laneRef = useRef<0 | 1 | 2>(1);
  const laneXRef = useRef(1); // Continuous lane index [0..2], always clamped strictly inside track
  const statusRef = useRef(status);
  const soundRef = useRef(soundOn);
  const scoreRef = useRef(0);
  const bestScoreRef = useRef(bestScore);
  const obstaclesRef = useRef<RunnerObstacle[]>([]);
  const sparksRef = useRef<Spark[]>([]);
  const nextIdRef = useRef(1);
  const spawnTimerRef = useRef(0);
  const shakeRef = useRef(0);
  const flashRef = useRef(0);
  const lastBarrierLaneRef = useRef<number>(-1);
  const swipeStartXRef = useRef<number | null>(null);

  statusRef.current = status;
  soundRef.current = soundOn;
  bestScoreRef.current = bestScore;

  const shiftLane = useCallback((delta: -1 | 1) => {
    if (statusRef.current !== 'playing') return;
    const next = Math.max(0, Math.min(2, laneRef.current + delta)) as 0 | 1 | 2;
    if (next !== laneRef.current) {
      laneRef.current = next;
      if (soundRef.current) playSynthTone(260 + next * 85, 0.055);
    }
  }, []);

  const startGame = useCallback(() => {
    laneRef.current = 1;
    laneXRef.current = 1;
    obstaclesRef.current = [
      { id: nextIdRef.current++, lane: 0, z: 0.62, kind: 'orb' },
      { id: nextIdRef.current++, lane: 2, z: 0.94, kind: 'barrier' },
    ];
    sparksRef.current = [];
    scoreRef.current = 0;
    spawnTimerRef.current = 0.55;
    shakeRef.current = 0;
    flashRef.current = 0;
    lastBarrierLaneRef.current = 2;
    setScore(0);
    setStatus('playing');
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        if (statusRef.current === 'playing') {
          e.preventDefault();
          shiftLane(-1);
        }
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        if (statusRef.current === 'playing') {
          e.preventDefault();
          shiftLane(1);
        }
      } else if (
        (e.key === ' ' || e.key === 'Enter') &&
        statusRef.current !== 'playing' &&
        target?.tagName !== 'BUTTON' &&
        target?.tagName !== 'A'
      ) {
        e.preventDefault();
        startGame();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [shiftLane, startGame]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    let rafId = 0;
    let lastTime = performance.now();
    let elapsedSec = 0;
    let roadOffset = 0;
    let w = 480;
    let h = 280;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let skyGrad: CanvasGradient | null = null;
    let roadGrad: CanvasGradient | null = null;
    let sunGrad: CanvasGradient | null = null;

    // Reusable lane projection scratch output
    let px = 0;
    let py = 0;
    let pScale = 1;
    let pHalfWidth = 100;

    // Deterministic pseudo-random starfield coordinates (avoids linear modulo striping)
    const stars = Array.from({ length: 34 }, (_, idx) => {
      const h1 = Math.sin(idx * 127.1 + 311.7) * 43758.5453;
      const h2 = Math.sin(idx * 269.5 + 183.3) * 43758.5453;
      return {
        x: h1 - Math.floor(h1),
        y: (h2 - Math.floor(h2)) * 0.23 + 0.015,
        r: idx % 5 === 0 ? 1.45 : idx % 2 === 0 ? 1.05 : 0.75,
        a: 0.25 + ((idx * 37) % 10) * 0.045,
      };
    });

    /**
     * Unified symmetric track projection:
     * trackX ∈ [-1.5, +1.5] maps EXACTLY to [center - halfWidth, center + halfWidth].
     *   - Outer left rail:  -1.5
     *   - Lane 0 center:    -1.0
     *   - Divider 0|1:      -0.5
     *   - Lane 1 center:     0.0
     *   - Divider 1|2:      +0.5
     *   - Lane 2 center:    +1.0
     *   - Outer right rail: +1.5
     */
    const projectTrack = (trackX: number, z: number) => {
      const clampedZ = Math.max(0, Math.min(1, z));
      const horizonY = h * 0.27;
      const bottomY = h * 0.95;
      const base = 1 - clampedZ;
      const t = base * Math.pow(base, 0.7);
      py = horizonY + (bottomY - horizonY) * t;
      // Keep outer road edges comfortably inside canvas even on narrow mobile screens
      const topHalf = w * 0.085;
      const botHalf = Math.min(w * 0.41, h * 0.85);
      pHalfWidth = topHalf + (botHalf - topHalf) * t;
      px = w * 0.5 + trackX * (pHalfWidth / 1.5);
      pScale = 0.24 + t * 0.86;
    };

    const spawnBurst = (cx: number, cy: number, color: string, amount: number) => {
      const sparks = sparksRef.current;
      for (let i = 0; i < amount; i += 1) {
        const angle = (i / amount) * TWO_PI + Math.random() * 0.4;
        const spd = 60 + Math.random() * 140;
        sparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd - 35,
          life: 0.45,
          maxLife: 0.45,
          color,
        });
      }
    };

    const rebuildSizeAndGradients = () => {
      // Use layout dimensions (clientWidth/clientHeight) so CSS scale animations never distort the buffer
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = Math.max(260, canvas.clientWidth || canvas.getBoundingClientRect().width);
      h = Math.max(220, canvas.clientHeight || canvas.getBoundingClientRect().height);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);

      skyGrad = ctx.createLinearGradient(0, 0, 0, h);
      skyGrad.addColorStop(0, '#070711');
      skyGrad.addColorStop(0.28, '#1B1430');
      skyGrad.addColorStop(0.3, '#0B0C18');
      skyGrad.addColorStop(1, '#07070E');

      roadGrad = ctx.createLinearGradient(0, h * 0.27, 0, h * 0.95);
      roadGrad.addColorStop(0, 'rgba(251, 113, 133, 0.14)');
      roadGrad.addColorStop(0.45, 'rgba(56, 189, 248, 0.10)');
      roadGrad.addColorStop(1, 'rgba(56, 189, 248, 0.20)');

      sunGrad = ctx.createRadialGradient(w * 0.5, h * 0.26, 6, w * 0.5, h * 0.26, 56);
      sunGrad.addColorStop(0, 'rgba(56, 189, 248, 0.42)');
      sunGrad.addColorStop(0.48, 'rgba(251, 113, 133, 0.24)');
      sunGrad.addColorStop(1, 'rgba(251, 113, 133, 0)');
    };

    const spawnWave = () => {
      const obstacles = obstaclesRef.current;
      // Avoid overlapping with anything freshly spawned near the horizon
      for (let i = 0; i < obstacles.length; i += 1) {
        if (obstacles[i].z > 0.84) return;
      }

      const roll = Math.random();
      if (roll < 0.35) {
        // Friendly collectible orb lane
        const orbLane = Math.floor(Math.random() * 3) as 0 | 1 | 2;
        obstacles.push({ id: nextIdRef.current++, lane: orbLane, z: 1.0, kind: 'orb' });
      } else if (roll < 0.72) {
        // Single barrier (rotate away from immediate repeat lane) + optional orb in an open lane
        let bLane = Math.floor(Math.random() * 3) as 0 | 1 | 2;
        if (bLane === lastBarrierLaneRef.current && Math.random() < 0.7) {
          bLane = ((bLane + (Math.random() < 0.5 ? 1 : 2)) % 3) as 0 | 1 | 2;
        }
        obstacles.push({ id: nextIdRef.current++, lane: bLane, z: 1.0, kind: 'barrier' });
        lastBarrierLaneRef.current = bLane;
        if (Math.random() < 0.65) {
          const openLane = ((bLane + (Math.random() < 0.5 ? 1 : 2)) % 3) as 0 | 1 | 2;
          obstacles.push({ id: nextIdRef.current++, lane: openLane, z: 1.0, kind: 'orb' });
        }
      } else {
        // Double barrier with ALWAYS 1 guaranteed open lane (never an impossible 3-lane wall!)
        const safeLane = Math.floor(Math.random() * 3) as 0 | 1 | 2;
        for (let lane = 0; lane < 3; lane += 1) {
          if (lane === safeLane) {
            if (Math.random() < 0.75) {
              obstacles.push({ id: nextIdRef.current++, lane: lane as 0 | 1 | 2, z: 1.0, kind: 'orb' });
            }
          } else {
            obstacles.push({ id: nextIdRef.current++, lane: lane as 0 | 1 | 2, z: 1.0, kind: 'barrier' });
          }
        }
        lastBarrierLaneRef.current = safeLane;
      }
    };

    const drawFrame = (dt: number) => {
      elapsedSec += dt;

      // Subtle screen shake decay on impact
      let sx = 0;
      let sy = 0;
      if (shakeRef.current > 0.01) {
        sx = (Math.random() - 0.5) * shakeRef.current * 12;
        sy = (Math.random() - 0.5) * shakeRef.current * 9;
        shakeRef.current = Math.max(0, shakeRef.current - dt * 3.8);
      }
      if (flashRef.current > 0.01) {
        flashRef.current = Math.max(0, flashRef.current - dt * 3.2);
      }

      ctx.setTransform(dpr, 0, 0, dpr, sx * dpr, sy * dpr);

      // Cached sky & ground backdrop
      ctx.fillStyle = skyGrad ?? '#090910';
      ctx.fillRect(-16, -16, w + 32, h + 32);

      // Natural scattered stars above horizon
      for (let i = 0; i < stars.length; i += 1) {
        const st = stars[i];
        ctx.fillStyle = `rgba(244, 244, 248, ${st.a.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(st.x * w, st.y * h, st.r, 0, TWO_PI);
        ctx.fill();
      }

      // Glowing horizon sun
      if (sunGrad) {
        ctx.fillStyle = sunGrad;
        ctx.beginPath();
        ctx.arc(w * 0.5, h * 0.26, 56, 0, TWO_PI);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.27);
      ctx.lineTo(w, h * 0.27);
      ctx.stroke();

      // Update game logic with in-place array compaction
      const obstacles = obstaclesRef.current;
      if (statusRef.current === 'playing') {
        const speed = 0.52 + Math.min(scoreRef.current * 0.0085, 0.42);
        roadOffset = (roadOffset + dt * speed * 4.5) % 1;
        spawnTimerRef.current -= dt;

        if (spawnTimerRef.current <= 0) {
          spawnWave();
          spawnTimerRef.current = Math.max(0.58, 0.96 - scoreRef.current * 0.006);
        }

        let writeIdx = 0;
        let hitOrb = false;
        let hitBarrier = false;

        for (let i = 0; i < obstacles.length; i += 1) {
          const obs = obstacles[i];
          obs.z -= dt * speed;

          const hit = resolveRunnerHit(laneRef.current, obs, HIT_MIN_Z, HIT_MAX_Z);
          if (hit === 'orb') {
            scoreRef.current += 10;
            hitOrb = true;
            projectTrack(obs.lane - 1, Math.max(0, obs.z));
            spawnBurst(px, py - 10 * pScale, '#38BDF8', 10);
            continue;
          }
          if (hit === 'barrier') {
            hitBarrier = true;
            projectTrack(obs.lane - 1, Math.max(0, obs.z));
            spawnBurst(px, py - 12 * pScale, '#FB7185', 16);
            obstacles[writeIdx++] = obs;
            continue;
          }
          if (obs.z > -0.06) {
            obstacles[writeIdx++] = obs;
          }
        }
        obstacles.length = writeIdx;

        if (hitOrb) {
          setScore(scoreRef.current);
          if (scoreRef.current > bestScoreRef.current) {
            bestScoreRef.current = scoreRef.current;
            setBestScore(scoreRef.current);
            try {
              localStorage.setItem(BEST_SCORE_KEY, String(scoreRef.current));
            } catch {
              // Ignore storage quota errors
            }
          }
          if (soundRef.current) playSynthTone(640, 0.085, 'sine');
        }
        if (hitBarrier) {
          shakeRef.current = 1;
          flashRef.current = 0.45;
          if (soundRef.current) playSynthTone(125, 0.24, 'sawtooth');
          setStatus('gameover');
        }
      } else if (statusRef.current === 'ready') {
        // Gentle idle road glide on the start preview screen
        roadOffset = (roadOffset + dt * 0.65) % 1;
      }

      // Smooth clamped lane glide strictly inside [0, 2]
      const glideEase = 1 - Math.exp(-18 * dt);
      laneXRef.current = Math.max(
        0,
        Math.min(2, laneXRef.current + (laneRef.current - laneXRef.current) * glideEase)
      );
      const trackPlayerX = laneXRef.current - 1; // Strictly in [-1.0, +1.0]

      // Draw symmetric 3-lane track polygon (-1.5 to +1.5)
      projectTrack(-1.5, 1);
      const tlx = px, tly = py;
      projectTrack(1.5, 1);
      const trx = px, try_ = py;
      projectTrack(1.5, 0);
      const brx = px, bry = py;
      projectTrack(-1.5, 0);
      const blx = px, bly = py;

      ctx.beginPath();
      ctx.moveTo(tlx, tly);
      ctx.lineTo(trx, try_);
      ctx.lineTo(brx, bry);
      ctx.lineTo(blx, bly);
      ctx.closePath();
      ctx.fillStyle = roadGrad ?? 'rgba(56, 189, 248, 0.14)';
      ctx.fill();

      // Track horizontal crossbars strictly within z ∈ [0, 1]
      ctx.strokeStyle = 'rgba(244, 244, 248, 0.15)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < 6; i += 1) {
        const z = ((i + (1 - roadOffset)) / 6);
        if (z < 0 || z > 1) continue;
        projectTrack(-1.5, z);
        ctx.moveTo(px, py);
        projectTrack(1.5, z);
        ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Active lane highlight strip underneath player
      const activeLeft = trackPlayerX - 0.5;
      const activeRight = trackPlayerX + 0.5;
      ctx.beginPath();
      projectTrack(activeLeft, 1);
      ctx.moveTo(px, py);
      projectTrack(activeRight, 1);
      ctx.lineTo(px, py);
      projectTrack(activeRight, 0);
      ctx.lineTo(px, py);
      projectTrack(activeLeft, 0);
      ctx.lineTo(px, py);
      ctx.closePath();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
      ctx.fill();

      // Outer luminous rails (-1.5 and +1.5)
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.9)';
      ctx.beginPath();
      projectTrack(-1.5, 1);
      ctx.moveTo(px, py);
      projectTrack(-1.5, 0);
      ctx.lineTo(px, py);
      projectTrack(1.5, 1);
      ctx.moveTo(px, py);
      projectTrack(1.5, 0);
      ctx.lineTo(px, py);
      ctx.stroke();

      // Inner lane divider lines (-0.5 and +0.5)
      ctx.lineWidth = 1.25;
      ctx.strokeStyle = 'rgba(244, 244, 248, 0.30)';
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      projectTrack(-0.5, 1);
      ctx.moveTo(px, py);
      projectTrack(-0.5, 0);
      ctx.lineTo(px, py);
      projectTrack(0.5, 1);
      ctx.moveTo(px, py);
      projectTrack(0.5, 0);
      ctx.lineTo(px, py);
      ctx.stroke();
      ctx.setLineDash([]);

      // Back-to-front depth sort obstacles (O(n) insertion sort)
      insertionSortByZDesc(obstacles);
      for (let i = 0; i < obstacles.length; i += 1) {
        const obs = obstacles[i];
        if (obs.z < -0.05) continue;
        const alpha = obs.z < 0 ? Math.max(0, 1 + obs.z * 20) : 1;
        // Convert discrete lane index (0, 1, 2) -> centered track coordinate (-1, 0, +1)
        const trackX = obs.lane - 1;
        projectTrack(trackX, Math.max(0, obs.z));
        // Scale barrier width proportional to single lane width at this depth so it ALWAYS fits cleanly inside its lane
        const laneWidthAtZ = pHalfWidth / 1.5;

        ctx.globalAlpha = alpha;
        if (obs.kind === 'orb') {
          const bob = Math.sin(elapsedSec * 5 + obs.id) * 2.5 * pScale;
          const r = Math.min(laneWidthAtZ * 0.22, 12 * pScale);
          const cy = py - r * 1.15 + bob;
          // Ground shadow
          ctx.fillStyle = 'rgba(56, 189, 248, 0.26)';
          ctx.beginPath();
          ctx.ellipse(px, py, r * 0.85, Math.max(1.5, r * 0.28), 0, 0, TWO_PI);
          ctx.fill();
          // Glowing aura ring
          ctx.beginPath();
          ctx.arc(px, cy, r * 1.42, 0, TWO_PI);
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.48)';
          ctx.lineWidth = 1.35;
          ctx.stroke();
          // Core orb
          ctx.beginPath();
          ctx.arc(px, cy, r, 0, TWO_PI);
          ctx.fillStyle = '#38BDF8';
          ctx.fill();
          ctx.beginPath();
          ctx.arc(px - r * 0.28, cy - r * 0.28, r * 0.28, 0, TWO_PI);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
          ctx.fill();
        } else {
          // Keep barrier cleanly inside lane boundaries at all depths (front width + subtle vanishing-point taper)
          const bw = laneWidthAtZ * 0.62;
          const bh = Math.max(7, 25 * pScale);
          const depthLift = Math.max(2.5, 6.5 * pScale);
          const left = px - bw * 0.5;
          const top = py - bh;
          const taper = bw * 0.11;

          // Contact shadow
          ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
          ctx.fillRect(left - 1, py - 1, bw + 2, 3.5);
          // Front barrier wall
          ctx.fillStyle = '#E11D48';
          ctx.fillRect(left, top, bw, bh);
          // Top beveled cap tapered toward horizon vanishing point
          ctx.fillStyle = '#FB7185';
          ctx.beginPath();
          ctx.moveTo(left, top);
          ctx.lineTo(left + taper, top - depthLift);
          ctx.lineTo(left + bw - taper, top - depthLift);
          ctx.lineTo(left + bw, top);
          ctx.closePath();
          ctx.fill();
          // High-contrast warning stripe
          ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
          ctx.fillRect(left + bw * 0.14, top + bh * 0.35, bw * 0.72, Math.max(2, bh * 0.16));
          // Crisp edge outline
          ctx.strokeStyle = '#FDA4AF';
          ctx.lineWidth = 1;
          ctx.strokeRect(left, top, bw, bh);
        }
        ctx.globalAlpha = 1;
      }

      // Draw player glider chevron centered strictly inside trackPlayerX ∈ [-1, +1]
      projectTrack(trackPlayerX, PLAYER_Z);
      const tilt = (laneRef.current - laneXRef.current) * 0.34;
      const laneWidthAtPlayer = pHalfWidth / 1.5;
      const wingHalf = Math.min(laneWidthAtPlayer * 0.32, 20);

      // Soft ground shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.beginPath();
      ctx.ellipse(px, py + 4, wingHalf * 0.9, 5, 0, 0, TWO_PI);
      ctx.fill();

      ctx.save();
      ctx.translate(px, py - 6);
      ctx.rotate(tilt);

      // Thruster glow tail
      const flameLen = 10 + Math.sin(elapsedSec * 28) * 3.5;
      ctx.fillStyle = 'rgba(56, 189, 248, 0.75)';
      ctx.beginPath();
      ctx.moveTo(-5, 3);
      ctx.lineTo(0, 3 + flameLen);
      ctx.lineTo(5, 3);
      ctx.closePath();
      ctx.fill();

      // Glider left wing
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(-wingHalf, 6);
      ctx.lineTo(0, -1);
      ctx.closePath();
      ctx.fillStyle = '#F4F4F8';
      ctx.fill();

      // Glider right wing (shaded for crisp 3D read)
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(wingHalf, 6);
      ctx.lineTo(0, -1);
      ctx.closePath();
      ctx.fillStyle = '#38BDF8';
      ctx.fill();

      ctx.restore();

      // Update & render pickup/impact sparks
      const sparks = sparksRef.current;
      let sWrite = 0;
      for (let i = 0; i < sparks.length; i += 1) {
        const sp = sparks[i];
        sp.life -= dt;
        if (sp.life <= 0) continue;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vy += 190 * dt;
        const a = sp.life / sp.maxLife;
        ctx.globalAlpha = a;
        ctx.fillStyle = sp.color;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 2.5 * a + 1, 0, TWO_PI);
        ctx.fill();
        sparks[sWrite++] = sp;
      }
      sparks.length = sWrite;
      ctx.globalAlpha = 1;

      // Subtle red impact flash on collision
      if (flashRef.current > 0.01) {
        ctx.fillStyle = `rgba(225, 29, 72, ${flashRef.current.toFixed(3)})`;
        ctx.fillRect(-16, -16, w + 32, h + 32);
      }
    };

    const tick = (now: number) => {
      if (document.hidden) {
        rafId = 0;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      drawFrame(dt);
      rafId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (!rafId && !document.hidden) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(tick);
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

    rebuildSizeAndGradients();
    drawFrame(0);

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            rebuildSizeAndGradients();
            drawFrame(0);
          })
        : null;
    resizeObserver?.observe(canvas);

    document.addEventListener('visibilitychange', onVisibility);
    startLoop();

    return () => {
      resizeObserver?.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (statusRef.current !== 'playing') return;
    swipeStartXRef.current = e.clientX;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const startX = swipeStartXRef.current;
    swipeStartXRef.current = null;
    if (startX === null || statusRef.current !== 'playing') return;
    const dx = e.clientX - startX;
    if (Math.abs(dx) >= 24) {
      shiftLane(dx > 0 ? 1 : -1);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-[#55556D] dark:text-[#9494AC]">
          Use <span className="font-mono font-bold text-[#111120] dark:text-[#F4F4F8]">A/D</span>,{' '}
          <span className="font-mono font-bold text-[#111120] dark:text-[#F4F4F8]">arrows</span>, or
          swipe to glide inside the 3 lanes.
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono text-xs font-bold text-[#2563EB] tabular-nums dark:text-[#38BDF8]">
            Score: {score}
          </span>
          {bestScore > 0 && (
            <span className="font-mono text-xs text-[#55556D] tabular-nums dark:text-[#9494AC]">
              Best: {bestScore}
            </span>
          )}
          <button
            type="button"
            onClick={() => setSoundOn((prev) => !prev)}
            aria-label={soundOn ? 'Mute synth audio' : 'Enable synth audio'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[#E2E2F0] bg-white text-[#111120] hover:border-[#2563EB] dark:border-white/10 dark:bg-[#090910] dark:text-[#F4F4F8] dark:hover:border-[#38BDF8]"
          >
            {soundOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      <div
        data-cursor="canvas"
        className="relative h-64 w-full overflow-hidden rounded-2xl border border-[#E2E2F0] bg-[#090910] sm:h-72 dark:border-white/10"
      >
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onPointerCancel={() => {
            swipeStartXRef.current = null;
          }}
          aria-label="Interactive 3-lane endless runner preview"
          className="h-full w-full touch-pan-y"
        />

        {status !== 'playing' && (
          <div className="animate-backdrop-in absolute inset-0 flex flex-col items-center justify-center bg-[#090910]/62 p-4 text-center backdrop-blur-[2px]">
            <p className="font-display text-lg font-bold text-[#F4F4F8]">
              {status === 'gameover' ? `Run Ended · ${score} pts` : '3-Lane Glide Preview'}
            </p>
            <p className="mt-1 max-w-xs text-xs text-[#A8A8C0]">
              Collect sky-blue power-up orbs and dodge coral barriers across the track.
            </p>
            <button
              type="button"
              onClick={startGame}
              className="dusk-bg mt-4 inline-flex min-h-[40px] items-center gap-2 rounded-xl px-5 text-xs font-bold text-white shadow-sm transition-opacity hover:opacity-90 dark:text-[#090910]"
            >
              {status === 'gameover' ? (
                <>
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Play Again</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  <span>Start Preview</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {/* Touch / Click lane controls */}
      <div className="flex items-center justify-center gap-2 sm:gap-3">
        <button
          type="button"
          disabled={status !== 'playing'}
          onClick={() => shiftLane(-1)}
          aria-label="Move left lane"
          className="inline-flex min-h-[40px] min-w-0 flex-1 items-center justify-center gap-1 rounded-xl border border-[#E2E2F0] bg-white px-2 text-xs font-bold text-[#111120] transition-colors hover:border-[#2563EB] hover:text-[#2563EB] disabled:opacity-45 sm:flex-none sm:gap-1.5 sm:px-6 dark:border-white/10 dark:bg-[#090910] dark:text-[#F4F4F8] dark:hover:border-[#38BDF8] dark:hover:text-[#38BDF8]"
        >
          <ChevronLeft className="h-4 w-4 shrink-0" />
          <span className="truncate">Glide Left</span>
        </button>
        <button
          type="button"
          disabled={status !== 'playing'}
          onClick={() => shiftLane(1)}
          aria-label="Move right lane"
          className="inline-flex min-h-[40px] min-w-0 flex-1 items-center justify-center gap-1 rounded-xl border border-[#E2E2F0] bg-white px-2 text-xs font-bold text-[#111120] transition-colors hover:border-[#2563EB] hover:text-[#2563EB] disabled:opacity-45 sm:flex-none sm:gap-1.5 sm:px-6 dark:border-white/10 dark:bg-[#090910] dark:text-[#F4F4F8] dark:hover:border-[#38BDF8] dark:hover:text-[#38BDF8]"
        >
          <span className="truncate">Glide Right</span>
          <ChevronRight className="h-4 w-4 shrink-0" />
        </button>
      </div>
    </div>
  );
}

interface FaceDrawItem {
  z: number;
  x0: number; y0: number;
  x1: number; y1: number;
  x2: number; y2: number;
  x3: number; y3: number;
  fill: string;
}

const BOX_FACES: readonly [number, number, number, number][] = [
  [0, 1, 2, 3], // back
  [4, 5, 6, 7], // front
  [0, 1, 5, 4], // top
  [2, 3, 7, 6], // bottom
  [0, 3, 7, 4], // left
  [1, 2, 6, 5], // right
];

// Outward unit normals matching BOX_FACES order (screen-space Y points down)
const BOX_NORMALS: readonly [number, number, number][] = [
  [0, 0, -1], // back
  [0, 0, 1],  // front
  [0, -1, 0], // top
  [0, 1, 0],  // bottom
  [-1, 0, 0], // left
  [1, 0, 0],  // right
];

const BOX_EDGES: readonly [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 0],
  [4, 5], [5, 6], [6, 7], [7, 4],
  [0, 4], [1, 5], [2, 6], [3, 7],
];

// Directional face shading arrays [back, front, top, bottom, left, right] for crisp architectural depth
const PALETTE_DUSK: Record<string, readonly string[]> = {
  slab: ['#1E1E32', '#26263F', '#323252', '#151524', '#222238', '#2C2C47'],
  wall: ['#C8C8DA', '#E4E4F0', '#F4F4F8', '#9898AE', '#D2D2E2', '#ECECF5'],
  roof: ['#12121D', '#191928', '#25253A', '#0D0D15', '#151522', '#1D1D2F'],
  accent: ['#2194C7', '#38BDF8', '#7DD3FC', '#156A90', '#2CA8DF', '#52C8FA'],
  pool: ['#DC5C74', '#FB7185', '#FDA4AF', '#BE123C', '#E4647B', '#FC8596'],
};

const PALETTE_DAY: Record<string, readonly string[]> = {
  slab: ['#C4C4DA', '#D2D2E6', '#E4E4F2', '#B2B2C9', '#CBCBE0', '#DADAEB'],
  wall: ['#E4E4F0', '#F2F2FA', '#FFFFFF', '#D2D2E0', '#EAEAF5', '#F7F7FC'],
  roof: ['#151526', '#1E1E34', '#2D2D49', '#0E0E1A', '#18182C', '#24243D'],
  accent: ['#1E4FCC', '#2563EB', '#5B8BF5', '#173EA6', '#2158D8', '#3B74F0'],
  pool: ['#C81E4C', '#E11D48', '#FB7185', '#9F1239', '#D61E4A', '#F03D64'],
};

export function FarmhouseDemo() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [viewMode, setViewMode] = useState<'shaded' | 'wireframe'>('shaded');
  const [lighting, setLighting] = useState<'day' | 'dusk'>('day');

  const viewModeRef = useRef(viewMode);
  const lightingRef = useRef(lighting);
  viewModeRef.current = viewMode;
  lightingRef.current = lighting;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    let yaw = 2.56;
    let pitch = 0.46;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let rafId = 0;
    let lastTs = performance.now();
    let w = 480;
    let h = 280;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let duskGlow: CanvasGradient | null = null;

    type V3 = [number, number, number];
    const makeBox = (cx: number, cy: number, cz: number, sx: number, sy: number, sz: number, tint: string) => {
      const x0 = cx - sx, x1 = cx + sx;
      const y0 = cy - sy, y1 = cy + sy;
      const z0 = cz - sz, z1 = cz + sz;
      const v: V3[] = [
        [x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0],
        [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1],
      ];
      return { v, tint };
    };

    // Hierarchical architectural assemblies for exact artifact-free painter order from every 360° angle:
    // Layer 0: Ground plinth slab (always underneath)
    // Layer 1+: Disjoint convex volumes/wings sorted back-to-front by assembly depth (wall before its roof)
    const slabPart = makeBox(0, 0.36, 0, 1.55, 0.08, 1.1, 'slab');
    const assemblies = [
      {
        cx: -0.52, cy: -0.1, cz: -0.16,
        boxes: [
          makeBox(-0.52, -0.06, -0.16, 0.62, 0.34, 0.58, 'wall'),
          makeBox(-0.52, -0.445, -0.16, 0.72, 0.045, 0.68, 'roof'),
        ],
      },
      {
        cx: 0.7, cy: 0.0, cz: -0.16,
        boxes: [
          makeBox(0.7, 0.06, -0.16, 0.46, 0.22, 0.46, 'accent'),
          makeBox(0.7, -0.2, -0.16, 0.52, 0.04, 0.52, 'roof'),
        ],
      },
      {
        cx: 0.24, cy: 0.25, cz: 0.73,
        boxes: [
          makeBox(0.24, 0.25, 0.73, 0.68, 0.03, 0.23, 'pool'),
        ],
      },
    ];

    const parts = [slabPart, ...assemblies.flatMap((a) => a.boxes)];
    const assemblyOrder = assemblies.map((a, idx) => ({ idx, z: 0, cx: a.cx, cy: a.cy, cz: a.cz }));

    const projX = new Float32Array(8);
    const projY = new Float32Array(8);
    const projZ = new Float32Array(8);
    const faceBuffer: FaceDrawItem[] = Array.from({ length: 6 }, () => ({
      z: 0,
      x0: 0, y0: 0, x1: 0, y1: 0, x2: 0, y2: 0, x3: 0, y3: 0,
      fill: '#000',
    }));

    const rebuildSize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = Math.max(260, canvas.clientWidth || canvas.getBoundingClientRect().width);
      h = Math.max(220, canvas.clientHeight || canvas.getBoundingClientRect().height);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);

      duskGlow = ctx.createRadialGradient(w * 0.72, h * 0.25, 10, w * 0.72, h * 0.25, w * 0.55);
      duskGlow.addColorStop(0, 'rgba(56, 189, 248, 0.22)');
      duskGlow.addColorStop(0.5, 'rgba(251, 113, 133, 0.14)');
      duskGlow.addColorStop(1, 'rgba(9, 9, 16, 0)');
    };

    const draw = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const isDusk = lightingRef.current === 'dusk';
      const isWire = viewModeRef.current === 'wireframe';

      ctx.fillStyle = isDusk ? '#090910' : '#EFEFF8';
      ctx.fillRect(0, 0, w, h);

      if (isDusk && duskGlow) {
        ctx.fillStyle = duskGlow;
        ctx.fillRect(0, 0, w, h);
      }

      const cosY = Math.cos(yaw), sinY = Math.sin(yaw);
      const cosP = Math.cos(pitch), sinP = Math.sin(pitch);
      const scale = Math.min(w, h) * 0.34;
      const halfW = w * 0.5;
      const centerY = h * 0.52;

      if (!isWire) {
        const palette = isDusk ? PALETTE_DUSK : PALETTE_DAY;
        ctx.strokeStyle = isDusk ? 'rgba(255,255,255,0.14)' : 'rgba(17,17,32,0.14)';
        ctx.lineWidth = 0.85;

        const drawBox = (box: { v: V3[]; tint: string }) => {
          const verts = box.v;
          const faceColors = palette[box.tint];
          for (let v = 0; v < 8; v += 1) {
            const pt = verts[v];
            const x1 = pt[0] * cosY - pt[2] * sinY;
            const z1 = pt[0] * sinY + pt[2] * cosY;
            const y2 = pt[1] * cosP - z1 * sinP;
            const z2 = pt[1] * sinP + z1 * cosP;
            const k = 4.6 / (4.6 + z2);
            projX[v] = halfW + x1 * scale * k;
            projY[v] = centerY + y2 * scale * k;
            projZ[v] = z2;
          }

          let fc = 0;
          for (let f = 0; f < 6; f += 1) {
            const n = BOX_NORMALS[f];
            const nz1 = n[0] * sinY + n[2] * cosY;
            const nz2 = n[1] * sinP + nz1 * cosP;
            if (nz2 > 0.01) continue;

            const [i0, i1, i2, i3] = BOX_FACES[f];
            const slot = faceBuffer[fc++];
            slot.z = (projZ[i0] + projZ[i1] + projZ[i2] + projZ[i3]) * 0.25;
            slot.x0 = projX[i0]; slot.y0 = projY[i0];
            slot.x1 = projX[i1]; slot.y1 = projY[i1];
            slot.x2 = projX[i2]; slot.y2 = projY[i2];
            slot.x3 = projX[i3]; slot.y3 = projY[i3];
            slot.fill = faceColors[f];
          }

          insertionSortByZDesc(faceBuffer, fc);
          for (let i = 0; i < fc; i += 1) {
            const item = faceBuffer[i];
            ctx.beginPath();
            ctx.moveTo(item.x0, item.y0);
            ctx.lineTo(item.x1, item.y1);
            ctx.lineTo(item.x2, item.y2);
            ctx.lineTo(item.x3, item.y3);
            ctx.closePath();
            ctx.fillStyle = item.fill;
            ctx.fill();
            ctx.stroke();
          }
        };

        // 1. Always render ground slab beneath everything
        drawBox(slabPart);

        // 2. Sort disjoint assemblies back-to-front by center Z, drawing wall before its roof
        for (let i = 0; i < assemblyOrder.length; i += 1) {
          const item = assemblyOrder[i];
          const z1 = item.cx * sinY + item.cz * cosY;
          item.z = item.cy * sinP + z1 * cosP;
        }
        insertionSortByZDesc(assemblyOrder, assemblyOrder.length);
        for (let i = 0; i < assemblyOrder.length; i += 1) {
          const boxes = assemblies[assemblyOrder[i].idx].boxes;
          for (let b = 0; b < boxes.length; b += 1) {
            drawBox(boxes[b]);
          }
        }
      } else {
        ctx.strokeStyle = isDusk ? '#38BDF8' : '#2563EB';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        for (let pIdx = 0; pIdx < parts.length; pIdx += 1) {
          const verts = parts[pIdx].v;
          for (let v = 0; v < 8; v += 1) {
            const pt = verts[v];
            const x1 = pt[0] * cosY - pt[2] * sinY;
            const z1 = pt[0] * sinY + pt[2] * cosY;
            const y2 = pt[1] * cosP - z1 * sinP;
            const z2 = pt[1] * sinP + z1 * cosP;
            const k = 4.6 / (4.6 + z2);
            projX[v] = halfW + x1 * scale * k;
            projY[v] = centerY + y2 * scale * k;
          }
          for (let e = 0; e < BOX_EDGES.length; e += 1) {
            const a = BOX_EDGES[e][0];
            const b = BOX_EDGES[e][1];
            ctx.moveTo(projX[a], projY[a]);
            ctx.lineTo(projX[b], projY[b]);
          }
        }
        ctx.stroke();
      }
    };

    const loop = (now: number) => {
      if (document.hidden) {
        rafId = 0;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      if (!dragging) yaw += dt * 0.12;
      draw();
      rafId = window.requestAnimationFrame(loop);
    };

    const startLoop = () => {
      if (!rafId && !document.hidden) {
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

    const onDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      canvas.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      yaw += (e.clientX - lastX) * 0.01;
      pitch = Math.max(0.15, Math.min(1.15, pitch + (e.clientY - lastY) * 0.007));
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onUp = (e: PointerEvent) => {
      dragging = false;
      if (canvas.hasPointerCapture(e.pointerId)) {
        canvas.releasePointerCapture(e.pointerId);
      }
    };

    rebuildSize();
    draw();

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            rebuildSize();
            draw();
          })
        : null;
    resizeObserver?.observe(canvas);

    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove, { passive: true });
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);
    document.addEventListener('visibilitychange', onVisibility);
    startLoop();

    return () => {
      resizeObserver?.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      if (rafId) window.cancelAnimationFrame(rafId);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
    };
  }, []);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs text-[#55556D] dark:text-[#9494AC]">
          Drag horizontally or vertically to orbit the architectural massing model.
        </span>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-[#E2E2F0] bg-[#EFEFF8] p-0.5 dark:border-white/10 dark:bg-[#090910]">
            {(['shaded', 'wireframe'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setViewMode(m)}
                className={`rounded-lg px-3 py-1 text-xs font-bold capitalize transition-colors ${
                  viewMode === m
                    ? 'dusk-bg text-white shadow-sm dark:text-[#090910]'
                    : 'text-[#55556D] hover:text-[#111120] dark:text-[#9494AC] dark:hover:text-[#F4F4F8]'
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          <div className="inline-flex rounded-xl border border-[#E2E2F0] bg-[#EFEFF8] p-0.5 dark:border-white/10 dark:bg-[#090910]">
            {(['day', 'dusk'] as const).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setLighting(l)}
                className={`rounded-lg px-3 py-1 text-xs font-bold capitalize transition-colors ${
                  lighting === l
                    ? 'dusk-bg text-white shadow-sm dark:text-[#090910]'
                    : 'text-[#55556D] hover:text-[#111120] dark:text-[#9494AC] dark:hover:text-[#F4F4F8]'
                }`}
              >
                {l}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div
        data-cursor="canvas"
        className="h-64 w-full overflow-hidden rounded-2xl border border-[#E2E2F0] sm:h-72 dark:border-white/10"
      >
        <canvas
          ref={canvasRef}
          aria-label="Interactive 3D architectural visualization of The Gathering Farmhouse"
          className="h-full w-full touch-none"
        />
      </div>
    </div>
  );
}
