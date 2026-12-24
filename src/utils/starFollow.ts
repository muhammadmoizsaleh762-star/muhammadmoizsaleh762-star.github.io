export interface CursorFollowResult {
  ax: number;
  ay: number;
  influence: number;
}

export interface SpringFollowState {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

/**
 * Computes smooth acceleration for a star following a moving cursor without
 * attaching to it. Combines a gentle attraction toward a soft cushion radius
 * around the cursor with a slipstream drift matching the cursor's motion.
 */
export function computeCursorFollowAccel(
  starX: number,
  starY: number,
  cursorX: number,
  cursorY: number,
  cursorVx: number,
  cursorVy: number,
  influenceRadius: number,
  followStrength: number,
  deadZoneRadius = 42,
  wakeStrength = 1.05
): CursorFollowResult {
  if (influenceRadius <= 0) {
    return { ax: 0, ay: 0, influence: 0 };
  }

  const dx = cursorX - starX;
  const dy = cursorY - starY;
  const distSq = dx * dx + dy * dy;
  const maxSq = influenceRadius * influenceRadius;
  if (distSq >= maxSq) {
    return { ax: 0, ay: 0, influence: 0 };
  }

  const dist = Math.sqrt(distSq);
  const falloff = Math.pow(1 - dist / influenceRadius, 1.45);

  let ax = 0;
  let ay = 0;

  if (dist > 0.001) {
    const nx = dx / dist;
    const ny = dy / dist;

    if (dist > deadZoneRadius) {
      // Gentle magnetic pull toward the soft orbit around the cursor
      const pullFactor = Math.min(1, (dist - deadZoneRadius) / (influenceRadius * 0.65));
      const mag = followStrength * falloff * (0.35 + 0.65 * pullFactor);
      ax += nx * mag;
      ay += ny * mag;
    } else {
      // Soft cushion so stars float gracefully near the cursor instead of piling onto it
      const pushFactor = (deadZoneRadius - dist) / deadZoneRadius;
      const mag = followStrength * 0.48 * pushFactor;
      ax -= nx * mag;
      ay -= ny * mag;
    }
  }

  // Slipstream wake: nearby stars gently drift along with the cursor's direction
  ax += cursorVx * wakeStrength * falloff;
  ay += cursorVy * wakeStrength * falloff;

  return { ax, ay, influence: falloff };
}

/**
 * Advances a dragged star using a damped spring so it trails smoothly behind
 * the pointer with natural inertia rather than locking 1:1 to the cursor.
 */
export function stepSpringFollow(
  x: number,
  y: number,
  vx: number,
  vy: number,
  targetX: number,
  targetY: number,
  dt: number,
  stiffness = 34,
  damping = 6.2,
  maxSpeed = 560
): SpringFollowState {
  const safeDt = Math.min(0.05, Math.max(0, dt));
  if (safeDt === 0) {
    return { x, y, vx, vy };
  }

  const dx = targetX - x;
  const dy = targetY - y;
  const damp = Math.exp(-damping * safeDt);

  let nextVx = (vx + dx * stiffness * safeDt) * damp;
  let nextVy = (vy + dy * stiffness * safeDt) * damp;

  const speed = Math.hypot(nextVx, nextVy);
  if (speed > maxSpeed && speed > 0) {
    const scale = maxSpeed / speed;
    nextVx *= scale;
    nextVy *= scale;
  }

  return {
    x: x + nextVx * safeDt,
    y: y + nextVy * safeDt,
    vx: nextVx,
    vy: nextVy,
  };
}
