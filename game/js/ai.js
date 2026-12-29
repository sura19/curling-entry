// Azure's skip: plans like a curler — searches real simulated deliveries
// (draws, guards and take-outs all fall out of the same physics) and picks
// the line that leaves the best house, then adds human error by difficulty.
import { HOUSE, HACK, speedForPower, distToButton, inHouse } from './config.js';
import { simulateShot } from './physics.js';

/** How good is this house for `team`? Counting stones dominate; guards and
 *  buried shot stone add a little, opponent counters subtract. */
export function houseValue(stones, team) {
  const live = stones.filter(s => !s.out);
  const mine = live.filter(s => s.team === team), theirs = live.filter(s => s.team !== team);
  const inM = mine.filter(inHouse).sort((a, b) => distToButton(a) - distToButton(b));
  const inT = theirs.filter(inHouse).sort((a, b) => distToButton(a) - distToButton(b));
  let v = 0;
  if (inM.length && (!inT.length || distToButton(inM[0]) < distToButton(inT[0]))) {
    const limit = inT.length ? distToButton(inT[0]) : Infinity;
    v += inM.filter(s => distToButton(s) < limit).length * 100;
  }
  if (inT.length && (!inM.length || distToButton(inT[0]) < distToButton(inM[0]))) {
    const limit = inM.length ? distToButton(inM[0]) : Infinity;
    v -= inT.filter(s => distToButton(s) < limit).length * 100;
  }
  for (const s of inM) v += Math.max(0, 26 - distToButton(s) / 7);
  for (const s of inT) v -= Math.max(0, 26 - distToButton(s) / 7);
  // Guards in front of the house protect a lead and invite a plan.
  for (const s of mine) if (!inHouse(s) && s.x > 560 && s.x < HOUSE.x - 130 && Math.abs(s.y - HOUSE.y) < 120) v += 7;
  for (const s of theirs) if (!inHouse(s) && s.x > 560 && s.x < HOUSE.x - 130 && Math.abs(s.y - HOUSE.y) < 120) v -= 5;
  return v;
}

/** Choose {angle, power, spin, call} for the AI team. difficulty: 'club' | 'pro'. */
export function planShot(stones, team, difficulty, rng = Math.random) {
  const targets = [{ x: HOUSE.x, y: HOUSE.y }, { x: HOUSE.x - 40, y: HOUSE.y - 55 }, { x: HOUSE.x - 40, y: HOUSE.y + 55 },
    { x: HOUSE.x - 250, y: HOUSE.y }]; // button, two wings, centre guard
  for (const s of stones) if (!s.out && s.team !== team && inHouse(s)) targets.push({ x: s.x, y: s.y }); // take-outs
  let best = null;
  for (const t of targets) {
    const base = Math.atan2(t.y - HACK.y, t.x - HACK.x);
    for (const da of [-0.035, -0.015, 0, 0.015, 0.035])
      for (const power of [22, 28, 34, 40, 46, 52, 60, 72, 84])
        for (const spin of [-0.75, 0, 0.75]) {
          const sim = simulateShot(stones, team, base + da, power, spin, speedForPower, HACK);
          const value = houseValue(sim.stones, team) + (sim.shot.out ? -18 : 0);
          if (!best || value > best.value) best = { value, angle: base + da, power, spin, target: t };
        }
  }
  const err = difficulty === 'pro' ? 0.35 : 1;
  const angle = best.angle + (rng() - 0.5) * 0.016 * err;
  const power = Math.max(8, Math.min(100, best.power + (rng() - 0.5) * 7 * err));
  const hitStone = stones.some(s => !s.out && s.team !== team && Math.hypot(s.x - best.target.x, s.y - best.target.y) < 4);
  const call = hitStone ? 'take-out' : best.power < 34 ? 'guard' : 'draw';
  return { angle, power, spin: best.spin, call };
}
