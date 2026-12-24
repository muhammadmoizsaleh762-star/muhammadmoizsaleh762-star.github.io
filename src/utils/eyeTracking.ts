export interface EyeOffset {
  x: number;
  y: number;
}

/**
 * Computes a clamped SVG translation so a mascot's eyes smoothly look toward
 * the pointer without drifting outside its visor screen.
 */
export function computeEyeOffset(
  centerX: number,
  centerY: number,
  pointerX: number,
  pointerY: number,
  maxOffsetX: number,
  maxOffsetY: number,
  fullDistance = 260
): EyeOffset {
  const dx = pointerX - centerX;
  const dy = pointerY - centerY;
  const dist = Math.hypot(dx, dy);
  if (dist < 0.001 || fullDistance <= 0) {
    return { x: 0, y: 0 };
  }

  const strength = Math.min(1, dist / fullDistance);
  const nx = dx / dist;
  const ny = dy / dist;

  return {
    x: nx * maxOffsetX * strength,
    y: ny * maxOffsetY * strength,
  };
}
