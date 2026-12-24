import { memo, useEffect, useRef, useState } from 'react';

type CursorMode = 'default' | 'link' | 'project' | 'canvas' | 'text';

function CustomCursorImpl() {
  const [enabled, setEnabled] = useState(false);
  const dotRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const labelRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const finePointer = window.matchMedia('(pointer: fine) and (hover: hover)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    const evaluate = () => {
      const shouldEnable = finePointer.matches && !reducedMotion.matches;
      setEnabled(shouldEnable);
      document.documentElement.classList.toggle('has-custom-cursor', shouldEnable);
    };

    evaluate();
    finePointer.addEventListener('change', evaluate);
    reducedMotion.addEventListener('change', evaluate);

    return () => {
      document.documentElement.classList.remove('has-custom-cursor');
      finePointer.removeEventListener('change', evaluate);
      reducedMotion.removeEventListener('change', evaluate);
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;

    const dot = dotRef.current;
    const ring = ringRef.current;
    const label = labelRef.current;
    if (!dot || !ring || !label) return;

    let mouseX = -120;
    let mouseY = -120;
    let dotX = -120;
    let dotY = -120;
    let ringX = -120;
    let ringY = -120;
    let currentScale = 1;
    let currentDotScale = 1;
    let isVisible = false;
    let isPressed = false;
    let mode: CursorMode = 'default';
    let lastTarget: EventTarget | null = null;
    let lastText = '';
    let lastOpacity = -1;
    let lastDotOpacity = -1;
    let lastTs = performance.now();
    let rafId = 0;

    const resolveMode = (target: EventTarget | null): { mode: CursorMode; text: string } => {
      if (!(target instanceof Element)) return { mode: 'default', text: '' };

      if (target.closest('input, textarea, select, [contenteditable="true"]')) {
        return { mode: 'text', text: '' };
      }

      const customEl = target.closest('[data-cursor]');
      if (customEl) {
        const cursorType = customEl.getAttribute('data-cursor');
        if (cursorType === 'project') {
          return {
            mode: 'project',
            text: customEl.getAttribute('data-cursor-label') || 'Inspect',
          };
        }
        if (cursorType === 'canvas') {
          return { mode: 'canvas', text: '' };
        }
        if (cursorType === 'link') {
          return { mode: 'link', text: '' };
        }
      }

      if (target.closest('a, button, [role="button"], [role="tab"]')) {
        return { mode: 'link', text: '' };
      }

      return { mode: 'default', text: '' };
    };

    const applyVisualState = (nextMode: CursorMode, text: string) => {
      mode = nextMode;
      ring.dataset.mode = nextMode;
      dot.dataset.mode = nextMode;
      if (lastText !== text) {
        lastText = text;
        label.textContent = text;
        label.style.opacity = text ? '1' : '0';
      }
    };

    const scheduleTick = () => {
      if (!rafId) {
        lastTs = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const handleMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (!isVisible) {
        dotX = mouseX;
        dotY = mouseY;
        ringX = mouseX;
        ringY = mouseY;
        isVisible = true;
      }
      if (e.target !== lastTarget) {
        lastTarget = e.target;
        const next = resolveMode(e.target);
        if (next.mode !== mode || next.text !== lastText) {
          applyVisualState(next.mode, next.text);
        }
      }
      scheduleTick();
    };

    const handleDown = () => {
      isPressed = true;
      scheduleTick();
    };

    const handleUp = () => {
      isPressed = false;
      scheduleTick();
    };

    const handleLeave = () => {
      isVisible = false;
      lastTarget = null;
      scheduleTick();
    };

    const handleEnter = () => {
      isVisible = true;
      scheduleTick();
    };

    const tick = (now: number) => {
      rafId = 0;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      // Frame-rate independent exponential smoothing (silky at 60Hz, 120Hz, 144Hz+)
      const dotEase = 1 - Math.exp(-32 * dt);
      const ringEase = 1 - Math.exp(-13 * dt);
      const scaleEase = 1 - Math.exp(-15 * dt);

      dotX += (mouseX - dotX) * dotEase;
      dotY += (mouseY - dotY) * dotEase;
      ringX += (mouseX - ringX) * ringEase;
      ringY += (mouseY - ringY) * ringEase;

      const opacity = !isVisible || mode === 'text' ? 0 : 1;
      const dotOpacity = !isVisible || mode === 'text' || mode === 'project' ? 0 : 1;
      const pressScale = isPressed ? 0.84 : 1;

      let targetScale = 1;
      if (mode === 'link') targetScale = 1.48;
      if (mode === 'canvas') targetScale = 1.75;
      if (mode === 'project') targetScale = 2.8;
      targetScale *= pressScale;

      currentScale += (targetScale - currentScale) * scaleEase;
      currentDotScale += (pressScale - currentDotScale) * scaleEase;

      if (dotOpacity !== lastDotOpacity) {
        lastDotOpacity = dotOpacity;
        dot.style.opacity = String(dotOpacity);
      }
      dot.style.transform = `translate3d(${dotX}px, ${dotY}px, 0) translate(-50%, -50%) scale(${currentDotScale.toFixed(3)})`;

      if (opacity !== lastOpacity) {
        lastOpacity = opacity;
        ring.style.opacity = String(opacity);
      }
      ring.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%) scale(${currentScale.toFixed(3)})`;

      const settled =
        Math.abs(mouseX - ringX) < 0.15 &&
        Math.abs(mouseY - ringY) < 0.15 &&
        Math.abs(mouseX - dotX) < 0.1 &&
        Math.abs(mouseY - dotY) < 0.1 &&
        Math.abs(targetScale - currentScale) < 0.004 &&
        Math.abs(pressScale - currentDotScale) < 0.004;

      if (!settled) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    window.addEventListener('pointerdown', handleDown, { passive: true });
    window.addEventListener('pointerup', handleUp, { passive: true });
    document.addEventListener('mouseleave', handleLeave);
    document.addEventListener('mouseenter', handleEnter);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerdown', handleDown);
      window.removeEventListener('pointerup', handleUp);
      document.removeEventListener('mouseleave', handleLeave);
      document.removeEventListener('mouseenter', handleEnter);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[100] overflow-hidden">
      <div
        ref={ringRef}
        data-mode="default"
        className="fixed left-0 top-0 flex h-[30px] w-[30px] items-center justify-center rounded-full border border-[#2563EB]/55 bg-transparent opacity-0 transition-[background-color,border-color,opacity,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform dark:border-[#38BDF8]/65 data-[mode=canvas]:border-dashed data-[mode=canvas]:border-[#E11D48] data-[mode=link]:border-[#2563EB] data-[mode=link]:bg-[#2563EB]/12 data-[mode=project]:border-transparent data-[mode=project]:bg-gradient-to-br data-[mode=project]:from-[#2563EB] data-[mode=project]:to-[#E11D48] data-[mode=project]:shadow-[0_4px_16px_-4px_rgba(37,99,235,0.45)] dark:data-[mode=canvas]:border-[#FB7185] dark:data-[mode=link]:border-[#38BDF8] dark:data-[mode=link]:bg-[#38BDF8]/12 dark:data-[mode=project]:from-[#38BDF8] dark:data-[mode=project]:to-[#FB7185]"
      >
        <span
          ref={labelRef}
          className="font-display select-none whitespace-nowrap text-[3.9px] font-bold tracking-[0.04em] text-white opacity-0 transition-opacity duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] dark:text-[#090910]"
        />
      </div>
      <div
        ref={dotRef}
        data-mode="default"
        className="fixed left-0 top-0 h-[5.5px] w-[5.5px] rounded-full bg-[#E11D48] opacity-0 transition-[opacity,background-color] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform dark:bg-[#FB7185]"
      />
    </div>
  );
}

export const CustomCursor = memo(CustomCursorImpl);
