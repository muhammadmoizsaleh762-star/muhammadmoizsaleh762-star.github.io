import { useEffect, useRef } from 'react';
import { computeEyeOffset } from '../utils/eyeTracking';

/** Smoothly updates an SVG eye <g> transform toward the cursor without React re-renders. */
function useEyeTracking(maxOffsetX: number, maxOffsetY: number, fullDistance = 280) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const eyesRef = useRef<SVGGElement | null>(null);

  useEffect(() => {
    const svg = svgRef.current;
    const eyes = eyesRef.current;
    if (!svg || !eyes) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    let targetX = 0;
    let targetY = 0;
    let curX = 0;
    let curY = 0;
    let rafId = 0;
    let lastTs = performance.now();

    const animate = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      const ease = 1 - Math.exp(-12 * dt);

      curX += (targetX - curX) * ease;
      curY += (targetY - curY) * ease;

      eyes.setAttribute('transform', `translate(${curX.toFixed(2)} ${curY.toFixed(2)})`);

      if (Math.abs(targetX - curX) > 0.015 || Math.abs(targetY - curY) > 0.015) {
        rafId = window.requestAnimationFrame(animate);
      } else {
        curX = targetX;
        curY = targetY;
        eyes.setAttribute('transform', `translate(${curX.toFixed(2)} ${curY.toFixed(2)})`);
        rafId = 0;
      }
    };

    const schedule = () => {
      if (!rafId) {
        lastTs = performance.now();
        rafId = window.requestAnimationFrame(animate);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = svg.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.45;
      const next = computeEyeOffset(cx, cy, e.clientX, e.clientY, maxOffsetX, maxOffsetY, fullDistance);
      targetX = next.x;
      targetY = next.y;
      schedule();
    };

    const onLeave = () => {
      targetX = 0;
      targetY = 0;
      schedule();
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    document.addEventListener('mouseleave', onLeave);
    window.addEventListener('blur', onLeave);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerleave', onLeave);
      document.removeEventListener('mouseleave', onLeave);
      window.removeEventListener('blur', onLeave);
    };
  }, [maxOffsetX, maxOffsetY, fullDistance]);

  return { svgRef, eyesRef };
}

/** Crisp scalable robotic dog mascot with cursor-tracking eyes, wagging tail, and "Ask AI" sign. */
export function RoboDogMascot() {
  const { svgRef, eyesRef } = useEyeTracking(3.4, 2.5, 280);

  return (
    <div className="relative flex select-none flex-col items-end">
      {/* Floating "Ask AI" sign attached above/beside the pup */}
      <div className="relative -mb-2 mr-1 rounded-xl border border-[#2563EB]/30 bg-white px-2.5 py-1 text-[11px] font-bold tracking-tight text-[#111120] shadow-[0_8px_20px_rgba(37,99,235,0.2)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-0.5 group-hover:-rotate-2 dark:border-[#38BDF8]/40 dark:bg-[#141422] dark:text-[#F4F4F8] dark:shadow-[0_8px_22px_rgba(56,189,248,0.25)]">
        <span className="bg-gradient-to-r from-[#2563EB] to-[#E11D48] bg-clip-text text-transparent dark:from-[#38BDF8] dark:to-[#FB7185]">
          Ask AI
        </span>
        {/* Little speech tail pointing down to the robo-dog */}
        <span
          aria-hidden="true"
          className="absolute -bottom-[5px] right-4 h-2.5 w-2.5 rotate-45 border-b border-r border-[#2563EB]/30 bg-white dark:border-[#38BDF8]/40 dark:bg-[#141422]"
        />
      </div>

      {/* Cute Robotic Dog SVG character — transparent background, zero boxy container */}
      <svg
        ref={svgRef}
        viewBox="0 0 92 86"
        className="h-[70px] w-[76px] drop-shadow-[0_12px_20px_rgba(17,17,32,0.26)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-1 group-hover:scale-[1.06] sm:h-[76px] sm:w-[82px] dark:drop-shadow-[0_12px_24px_rgba(56,189,248,0.28)]"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="rd-body" x1="16" y1="18" x2="72" y2="82" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F4F6FF" />
            <stop offset="55%" stopColor="#DCE4FA" />
            <stop offset="100%" stopColor="#B8C6EE" />
          </linearGradient>
          <linearGradient id="rd-ear" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#2563EB" />
            <stop offset="100%" stopColor="#E11D48" />
          </linearGradient>
          <linearGradient id="rd-visor" x1="22" y1="30" x2="66" y2="54" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0E1324" />
            <stop offset="100%" stopColor="#1E2944" />
          </linearGradient>
          <linearGradient id="rd-glow" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#FB7185" />
          </linearGradient>
          <clipPath id="rd-visor-clip">
            <rect x="26" y="30" width="36" height="21" rx="9" />
          </clipPath>
        </defs>

        {/* Antenna + glowing beacon */}
        <path
          d="M44 19V9"
          stroke="#64748B"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <circle cx="44" cy="7.5" r="4" fill="#FB7185" />
        <circle cx="43" cy="6.5" r="1.4" fill="#FFF1F2" />

        {/* Left floppy robotic ear */}
        <g className="origin-[22px_34px] transition-transform duration-300 group-hover:-rotate-8">
          <rect x="8" y="29" width="16" height="28" rx="8" fill="url(#rd-ear)" />
          <rect x="12" y="34" width="8" height="17" rx="4" fill="#0F172A" opacity="0.32" />
          <circle cx="16" cy="48" r="2.2" fill="#38BDF8" />
        </g>

        {/* Right floppy robotic ear */}
        <g className="origin-[66px_34px] transition-transform duration-300 group-hover:rotate-8">
          <rect x="64" y="29" width="16" height="28" rx="8" fill="url(#rd-ear)" />
          <rect x="68" y="34" width="8" height="17" rx="4" fill="#0F172A" opacity="0.32" />
          <circle cx="72" cy="48" r="2.2" fill="#FB7185" />
        </g>

        {/* Lively wagging robotic tail behind body */}
        <g className="robo-tail" data-testid="robodog-tail">
          <path
            d="M60 69C69 65 76 59 80 52"
            stroke="#94A3B8"
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          <circle cx="80.5" cy="51" r="3.4" fill="#38BDF8" />
          <circle cx="79.5" cy="50" r="1.2" fill="#E0F2FE" />
        </g>

        {/* Rounded robo-body torso */}
        <rect x="27" y="59" width="34" height="22" rx="11" fill="url(#rd-body)" stroke="#334155" strokeWidth="1.6" />
        {/* Chest collar ring */}
        <path
          d="M27 62C34 66 54 66 61 62"
          stroke="url(#rd-ear)"
          strokeWidth="3.6"
          strokeLinecap="round"
        />
        {/* Glowing chest core badge */}
        <circle cx="44" cy="72" r="4.5" fill="#0F172A" />
        <circle cx="44" cy="72" r="2.6" fill="url(#rd-glow)" />

        {/* Cute front paws */}
        <ellipse cx="32" cy="80.5" rx="6.5" ry="4" fill="#E2E8F0" stroke="#334155" strokeWidth="1.5" />
        <ellipse cx="56" cy="80.5" rx="6.5" ry="4" fill="#E2E8F0" stroke="#334155" strokeWidth="1.5" />

        {/* Robo-dog rounded head */}
        <rect x="19" y="19" width="50" height="42" rx="18" fill="url(#rd-body)" stroke="#334155" strokeWidth="1.8" />

        {/* Glossy forehead highlight */}
        <path
          d="M31 24.5C37 22 51 22 57 24.5"
          stroke="#FFFFFF"
          strokeWidth="2.8"
          strokeLinecap="round"
          opacity="0.82"
        />

        {/* Dark glass visor face screen */}
        <rect x="25" y="29" width="38" height="23" rx="10" fill="url(#rd-visor)" />

        {/* Cursor-tracking glowing robot eyes (clipped neatly inside visor) */}
        <g clipPath="url(#rd-visor-clip)">
          <g ref={eyesRef} data-testid="robodog-eyes">
            <g className="robo-eyes-blink">
              <ellipse cx="35.5" cy="39.5" rx="4.4" ry="5" fill="#38BDF8" />
              <ellipse cx="52.5" cy="39.5" rx="4.4" ry="5" fill="#38BDF8" />
              <circle cx="34.2" cy="37.6" r="1.7" fill="#FFFFFF" />
              <circle cx="51.2" cy="37.6" r="1.7" fill="#FFFFFF" />
            </g>
          </g>
        </g>

        {/* Subtle coral rosy LED cheeks */}
        <ellipse cx="30" cy="45.5" rx="2.6" ry="1.4" fill="#FB7185" opacity="0.72" />
        <ellipse cx="58" cy="45.5" rx="2.6" ry="1.4" fill="#FB7185" opacity="0.72" />

        {/* Cute robot snout & tiny smile */}
        <path d="M41.5 43.2H46.5L44 46.2Z" fill="#FB7185" />
        <path
          d="M40.5 47.7C42.2 49.4 45.8 49.4 47.5 47.7"
          stroke="#38BDF8"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

/** Compact robotic dog head avatar with cursor-tracking eyes used inside the chat header. */
export function RoboDogAvatar() {
  const { svgRef, eyesRef } = useEyeTracking(1.7, 1.3, 240);

  return (
    <svg ref={svgRef} viewBox="0 0 44 44" className="h-9 w-9 shrink-0" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="rda-bg" x1="0" y1="0" x2="44" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#E11D48" />
        </linearGradient>
        <clipPath id="rda-visor-clip">
          <rect x="14.5" y="16.5" width="15" height="10" rx="4.5" />
        </clipPath>
      </defs>
      <circle cx="22" cy="22" r="21" fill="url(#rda-bg)" />
      <path d="M22 11V7" stroke="#E2E8F0" strokeWidth="2" strokeLinecap="round" />
      <circle cx="22" cy="6.2" r="2.2" fill="#FEF08A" />
      <rect x="6.5" y="15" width="7" height="14" rx="3.5" fill="#1E293B" />
      <rect x="30.5" y="15" width="7" height="14" rx="3.5" fill="#1E293B" />
      <rect x="11" y="11" width="22" height="21" rx="9" fill="#F8FAFC" />
      <rect x="14" y="16" width="16" height="11" rx="5" fill="#0F172A" />
      <g clipPath="url(#rda-visor-clip)">
        <g ref={eyesRef}>
          <circle cx="18.6" cy="21" r="2.3" fill="#38BDF8" />
          <circle cx="25.4" cy="21" r="2.3" fill="#38BDF8" />
          <circle cx="17.9" cy="20.2" r="0.8" fill="#FFFFFF" />
          <circle cx="24.7" cy="20.2" r="0.8" fill="#FFFFFF" />
        </g>
      </g>
      <path d="M20.6 24C21.5 24.9 22.5 24.9 23.4 24" stroke="#FB7185" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}
