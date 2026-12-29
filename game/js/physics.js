// Stone physics: ice friction, curl from spin, sweeping, and stone-on-stone collisions.
// Pure functions over plain stone objects, so the AI and the aim preview can simulate
// exactly the shot the player will get.
import { SHEET, BACK_X, STONE_R, FRICTION, SWEEP_FRICTION, CURL_ACCEL } from './config.js';

let nextId = 1;
export function makeStone(team, x, y) {
  return { id: nextId++, team, x, y, vx: 0, vy: 0, spin: 0, thrown: false, touched: false, out: false };
}
export const speed = s => Math.hypot(s.vx, s.vy);
export const anyMoving = stones => stones.some(s => !s.out && speed(s) > 4);

/** Advance every stone by dt seconds. `sweeping` applies to the delivered stone only. */
export function stepStones(stones, dt, delivered, sweeping) {
  const sub = Math.max(1, Math.ceil(dt / (1 / 240)));
  const h = dt / sub;
  const events = [];
  for (let k = 0; k < sub; k++) {
    for (const s of stones) {
      if (s.out) continue;
      const v = speed(s);
      if (v <= 0) continue;
      const ux = s.vx / v, uy = s.vy / v;
      const swept = sweeping && s === delivered;
      // Curl: spin bends the line sideways, harder as the stone slows. Sweeping
      // straightens it — that is how sweepers hold a line.
      const curl = s.spin * CURL_ACCEL * Math.min(1.15, 190 / (v + 60)) * (swept ? 0.3 : 1);
      s.vx += -uy * curl * h;
      s.vy += ux * curl * h;
      const drag = FRICTION * (swept ? SWEEP_FRICTION : 1) * h;
      const nv = Math.max(0, speed(s) - drag);
      const nvx = s.vx, nvy = s.vy, nm = Math.hypot(nvx, nvy) || 1;
      s.vx = nvx / nm * nv; s.vy = nvy / nm * nv;
      s.x += s.vx * h; s.y += s.vy * h;
      if (s.x - STONE_R > BACK_X || s.y < SHEET.y - 6 || s.y > SHEET.y + SHEET.h + 6 || s.x < SHEET.x - 30) {
        s.out = true; s.vx = s.vy = 0; events.push({ type: 'out', stone: s });
      }
    }
    // Equal-mass elastic collisions, a touch of energy lost to the clack.
    for (let i = 0; i < stones.length; i++) for (let j = i + 1; j < stones.length; j++) {
      const a = stones[i], b = stones[j];
      if (a.out || b.out) continue;
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), min = STONE_R * 2;
      if (d === 0 || d >= min) continue;
      const nx = dx / d, ny = dy / d, push = (min - d) / 2;
      a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
      const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (rel < 0) {
        const impulse = -rel * 0.96;
        a.vx -= impulse * nx; a.vy -= impulse * ny;
        b.vx += impulse * nx; b.vy += impulse * ny;
        a.touched = b.touched = true;
        events.push({ type: 'clack', strength: Math.min(1, -rel / 420), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
      }
    }
  }
  return events;
}

/** Simulate a delivery on clones; returns final stones plus the delivered path. */
export function simulateShot(stones, team, angle, power, spin, speedForPower, hack) {
  const clones = stones.filter(s => !s.out).map(s => ({ ...s, vx: 0, vy: 0 }));
  const shot = makeStone(team, hack.x, hack.y);
  const v = speedForPower(power);
  shot.vx = Math.cos(angle) * v; shot.vy = Math.sin(angle) * v; shot.spin = spin; shot.thrown = true;
  clones.push(shot);
  const path = [{ x: shot.x, y: shot.y }];
  for (let t = 0; t < 14 && anyMoving(clones); t += 1 / 60) {
    stepStones(clones, 1 / 60, shot, false);
    if (!shot.out && t % 0.09 < 1 / 60) path.push({ x: shot.x, y: shot.y });
  }
  for (const s of clones) { s.vx = 0; s.vy = 0; }
  return { stones: clones, shot, path };
}
