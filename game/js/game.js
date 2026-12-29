// Button & Broom — match flow: ends, hammer, turns, deliveries, sweeping,
// scoring, the Azure AI turn, input, and the four screenshot scenes.
import { W, H, HOUSE, HACK, HOG_X, STONES_PER_END, TEAMS, speedForPower, weightName, distToButton, inHouse } from './config.js';
import { makeStone, stepStones, anyMoving, simulateShot, speed } from './physics.js';
import { planShot } from './ai.js';
import { draw, buttons } from './render.js';
import * as snd from './audio.js';

const canvas = document.getElementById('rink');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const G = {
  state: 'menu', help: false, paused: false, muted: false, frozen: false,
  stones: [], trail: [], delivered: null, preview: null, counting: new Set(),
  end: 1, endsTotal: 4, scores: [0, 0], endScores: [], hammer: 0, nextHammer: 1,
  current: 0, thrown: [0, 0], order: [], turn: 0, practice: false, difficulty: 'club',
  angle: 0, power: 46, spin: 0.55, charging: false, chargeDir: 1, sweeping: false,
  message: 'Welcome to the rink', sub: 'Pick a match to start curling.', time: 0,
  aiTimer: 0, aiPlan: null, lastEnd: { scorer: 0, points: 0 }, sweepSndAt: 0,
};
window.__game = G;

function say(message, sub = '') { G.message = message; G.sub = sub; statusEl.textContent = message; }

/** Stones that would count right now, and for whom. Only the closest team's count. */
function countingStones() {
  const live = G.stones.filter(s => !s.out && inHouse(s)).sort((a, b) => distToButton(a) - distToButton(b));
  if (!live.length) return { scorer: -1, stones: [] };
  const scorer = live[0].team;
  const rivalBest = live.find(s => s.team !== scorer);
  const limit = rivalBest ? distToButton(rivalBest) : Infinity;
  return { scorer, stones: live.filter(s => s.team === scorer && distToButton(s) < limit) };
}
function refreshCounting() { G.counting = new Set(countingStones().stones.map(s => s.id)); }

function newMatch(endsTotal, practice = false) {
  G.endsTotal = endsTotal; G.practice = practice;
  G.scores = [0, 0]; G.endScores = []; G.end = 1; G.hammer = 0;
  startEnd();
}
function startEnd() {
  G.stones = []; G.trail = []; G.delivered = null; G.thrown = [0, 0]; G.turn = 0;
  const first = 1 - G.hammer;
  G.order = Array.from({ length: STONES_PER_END * 2 }, (_, i) => i % 2 === 0 ? first : G.hammer);
  refreshCounting();
  beginTurn();
}
function beginTurn() {
  G.preview = null; G.sweeping = false; G.charging = false;
  if (G.practice) {
    G.current = 0; G.state = 'aim'; G.power = 46;
    say('PRACTICE ICE — throw as many as you like', 'R clears the sheet · hold SPACE to sweep · Esc for menu');
    return;
  }
  G.current = G.order[G.turn];
  const last = G.turn === G.order.length - 1;
  if (G.current === 0) {
    G.state = 'aim'; G.power = 46; G.angle = Math.atan2(HOUSE.y - HACK.y, HOUSE.x - HACK.x);
    say(last ? 'LAST STONE — the hammer is yours' : `YOUR SHOT · stone ${G.thrown[0] + 1} of ${STONES_PER_END}`,
      'Mouse aims · A/D curl · hold & release to throw · hold SPACE to sweep');
  } else {
    G.state = 'ai'; G.aiTimer = 1.15;
    G.aiPlan = planShot(G.stones, 1, G.difficulty);
    G.power = G.aiPlan.power; G.spin = G.aiPlan.spin; G.angle = G.aiPlan.angle;
    G.preview = simulateShot(G.stones, 1, G.angle, G.power, G.spin, speedForPower, HACK).path;
    say(last ? 'AZURE HAS THE HAMMER — last stone' : `AZURE TO PLAY · stone ${G.thrown[1] + 1} of ${STONES_PER_END}`,
      `Azure calls a ${G.aiPlan.call}…`);
  }
}

function deliver(team, angle, power, spin) {
  const s = makeStone(team, HACK.x, HACK.y);
  const v = speedForPower(power);
  s.vx = Math.cos(angle) * v; s.vy = Math.sin(angle) * v;
  s.spin = spin; s.thrown = true;
  G.stones.push(s); G.delivered = s; G.trail = [];
  if (!G.practice) G.thrown[team]++; else G.thrown[0] = (G.thrown[0] + 1) % (STONES_PER_END + 1);
  G.state = 'sliding'; G.preview = null; G.charging = false;
  snd.sndDeliver();
  say(team === 0 ? `${weightName(power)} AWAY — sweep to hold the line!` : `AZURE PLAYS THE ${weightName(power)}`,
    team === 0 ? 'Hold SPACE / mouse to sweep: longer, straighter. Release to let it curl.'
               : 'Watch the curl — Azure sweeps its own stone.');
}

function finishDelivery() {
  const s = G.delivered;
  G.sweeping = false;
  if (s && !s.out && !s.touched && s.x < HOG_X) {
    s.out = true;
    say('SHORT OF THE HOG LINE — stone removed', 'It never crossed the red line and touched nothing.');
  }
  G.stones = G.stones.filter(st => !st.out);
  refreshCounting();
  if (G.practice) { G.state = 'aim'; G.power = 46;
    say('PRACTICE ICE — throw again', 'R clears the sheet · hold SPACE to sweep · Esc for menu'); return; }
  G.turn++;
  if (G.turn < G.order.length) { beginTurn(); return; }
  // End complete: only the closest team's stones count.
  const { scorer, stones } = countingStones();
  const points = stones.length;
  const row = [0, 0]; if (scorer >= 0) row[scorer] = points;
  G.endScores.push(row); G.scores[0] += row[0]; G.scores[1] += row[1];
  G.lastEnd = { scorer: Math.max(0, scorer), points };
  G.nextHammer = points === 0 ? G.hammer : 1 - scorer; // score and you give up the hammer
  G.state = 'endscore';
  snd.sndScore(scorer === 0 && points > 0);
  say(points ? `END ${G.end}: ${TEAMS[scorer].name} +${points}` : `END ${G.end}: BLANK`,
    `Score YOU ${G.scores[0]} — ${G.scores[1]} AZURE`);
}

function nextEnd() {
  if (G.end >= G.endsTotal) {
    if (G.scores[0] === G.scores[1]) { // tied match: extra end, hammer as earned
      G.endsTotal++; G.end++; G.hammer = G.nextHammer; startEnd();
      say('TIED MATCH — EXTRA END!', 'One more end decides it. Hammer as earned.');
      return;
    }
    G.state = 'gameover';
    say(G.scores[0] > G.scores[1] ? 'YOU WIN THE MATCH!' : 'AZURE TAKES THE MATCH',
      `Final score YOU ${G.scores[0]} — ${G.scores[1]} AZURE`);
    return;
  }
  G.end++; G.hammer = G.nextHammer; startEnd();
}

// ---- input ---------------------------------------------------------------
function toGame(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
}
function pressButton(id) {
  snd.sndClick();
  if (id === 'quick') newMatch(4);
  else if (id === 'classic') newMatch(8);
  else if (id === 'practice') newMatch(1, true);
  else if (id === 'difficulty') G.difficulty = G.difficulty === 'club' ? 'pro' : 'club';
  else if (id === 'howto' || id === 'help') G.help = true;
  else if (id === 'close-help') G.help = false;
  else if (id === 'sound') { G.muted = !G.muted; snd.setMuted(G.muted); }
  else if (id === 'next-end') nextEnd();
  else if (id === 'again') newMatch(G.endsTotal >= 8 ? 8 : 4);
  else if (id === 'menu') { G.state = 'menu'; menuScene(); }
  else if (id === 'resume') G.paused = false;
}
canvas.addEventListener('pointermove', e => {
  if (G.state !== 'aim') return;
  const p = toGame(e);
  G.angle = Math.max(-0.30, Math.min(0.30, Math.atan2(p.y - HACK.y, Math.max(60, p.x - HACK.x))));
});
canvas.addEventListener('pointerdown', e => {
  const p = toGame(e);
  const b = [...buttons].reverse().find(b => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  if (b) { pressButton(b.id); return; }
  if (G.help || G.paused) return;
  if (G.state === 'aim' && G.current === 0) { G.charging = true; G.state = 'charging'; G.power = 10; G.chargeDir = 1; }
  else if (G.state === 'sliding' && G.delivered && G.delivered.team === 0) G.sweeping = true;
});
window.addEventListener('pointerup', () => {
  if (G.state === 'charging') deliver(0, G.angle, G.power, G.spin);
  G.sweeping = false;
});
const keys = new Set();
window.addEventListener('keydown', e => {
  if (e.repeat) return; keys.add(e.code);
  if (e.code === 'Space') {
    e.preventDefault();
    if (G.state === 'aim' && G.current === 0 && !G.help) { G.charging = true; G.state = 'charging'; G.power = 10; G.chargeDir = 1; }
    else if (G.state === 'sliding' && G.delivered && G.delivered.team === 0) G.sweeping = true;
  }
  if (e.code === 'KeyM') pressButton('sound');
  if (e.code === 'KeyH') G.help = !G.help;
  if (e.code === 'KeyP') G.paused = !G.paused;
  if (e.code === 'KeyR' && G.practice) { G.stones = []; G.trail = []; refreshCounting(); }
  if (e.code === 'Escape') { if (G.help) G.help = false; else { G.state = 'menu'; menuScene(); } }
  if (e.code === 'Enter' && G.state === 'endscore') nextEnd();
});
window.addEventListener('keyup', e => {
  keys.delete(e.code);
  if (e.code === 'Space') {
    if (G.state === 'charging') deliver(0, G.angle, G.power, G.spin);
    G.sweeping = false;
  }
});

// ---- scenes (menu backdrop + the four screenshot states, real renders) ---
function place(team, x, y, spin = 0) { const s = makeStone(team, x, y); s.thrown = true; s.spin = spin; G.stones.push(s); return s; }
function trailTo(x, y, bend = 60) {
  G.trail = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    G.trail.push({ x: HACK.x + (x - HACK.x) * t, y: HACK.y + (y - HACK.y) * t + Math.sin(t * Math.PI) * bend * (1 - t * 0.4), a: 0.35 + t * 0.65 });
  }
}
function baseScene(end, scores, hammer, thrown) {
  G.end = end; G.endsTotal = 6; G.scores = scores; G.hammer = hammer; G.thrown = thrown;
  G.stones = []; G.trail = []; G.delivered = null; G.practice = false;
  G.endScores = [[2, 0], [0, 2], [2, 1]].slice(0, Math.max(0, end - 1));
}
function menuScene() {
  baseScene(3, [4, 3], 0, [5, 5]); G.frozen = false;
  place(0, HOUSE.x - 18, HOUSE.y - 30, 0.6); place(1, HOUSE.x + 52, HOUSE.y + 40, -0.5);
  place(0, HOUSE.x - 96, HOUSE.y + 66, 0.4); place(1, HOUSE.x - 210, HOUSE.y - 12, -0.4);
  place(0, 700, 300, 0.5); place(1, 640, 470, -0.6);
  trailTo(HOUSE.x - 18, HOUSE.y - 30, 55); refreshCounting();
  say('Welcome to the rink', 'Pick a match to start curling.');
}
function shotScene(name) {
  G.frozen = true;
  if (name === 'cover') {
    baseScene(3, [4, 3], 0, [5, 5]); G.current = 0;
    place(0, HOUSE.x - 16, HOUSE.y - 34, 0.6); place(1, HOUSE.x + 58, HOUSE.y + 34, -0.5);
    place(0, HOUSE.x - 92, HOUSE.y + 72, 0.4); place(1, HOUSE.x - 130, HOUSE.y - 88, -0.6);
    place(1, HOUSE.x + 118, HOUSE.y - 58, 0.3); place(0, 742, 286, 0.5);
    place(1, 668, 478, -0.4); place(0, 596, 352, 0.7);
    const s = place(0, 806, 318, 0.65); s.vx = 250; s.vy = 26;
    G.delivered = s; G.state = 'sliding'; G.sweeping = true; G.power = 44; G.spin = 0.65;
    trailTo(806, 318, 74); refreshCounting();
    say('YOUR DRAW IS CURLING IN — SWEEP!', 'End 3 · you hold the hammer · gold ring = counting stone');
  } else if (name === 'aim') {
    baseScene(2, [2, 2], 1, [3, 3]); G.current = 0;
    place(1, HOUSE.x + 30, HOUSE.y - 44, -0.5); place(0, HOUSE.x - 88, HOUSE.y + 58, 0.4);
    place(1, 716, 356, -0.4); place(0, 652, 452, 0.6);
    G.state = 'aim'; G.angle = -0.14; G.power = 46; G.spin = 0.8;
    G.preview = simulateShot(G.stones, 0, G.angle, G.power, G.spin, speedForPower, HACK).path;
    refreshCounting();
    say('YOUR SHOT — draw around the guard', 'Dotted line = true curling path · A/D sets spin · hold to charge power');
  } else if (name === 'sweep') {
    baseScene(5, [5, 4], 0, [7, 7]); G.current = 0;
    place(1, HOUSE.x - 24, HOUSE.y + 18, -0.5); place(0, HOUSE.x + 74, HOUSE.y - 66, 0.4);
    place(1, HOUSE.x - 176, HOUSE.y - 142, -0.6); place(0, 700, 300, 0.5);
    const s = place(0, 858, 268, 0.6); s.vx = 205; s.vy = 42;
    G.delivered = s; G.state = 'sliding'; G.sweeping = true; G.power = 47; G.spin = 0.6;
    trailTo(858, 268, 66); refreshCounting();
    say('SWEEP! HARD!', 'Brushing melts the pebble: the stone runs longer and straighter');
  } else if (name === 'score') {
    baseScene(3, [4, 3], 0, [8, 8]); G.current = 0;
    place(0, HOUSE.x - 14, HOUSE.y - 26, 0.6); place(0, HOUSE.x + 46, HOUSE.y + 52, 0.4);
    place(1, HOUSE.x + 96, HOUSE.y - 30, -0.5); place(1, HOUSE.x - 120, HOUSE.y + 84, -0.4);
    place(0, 724, 322, 0.5); place(1, 660, 462, -0.6);
    G.endScores = [[2, 0], [0, 3], [2, 0]];
    G.lastEnd = { scorer: 0, points: 2 }; G.nextHammer = 1;
    G.state = 'endscore'; G.power = 44; G.spin = 0.5;
    trailTo(HOUSE.x - 14, HOUSE.y - 26, 58); refreshCounting();
    say('END 3: YOU +2', 'Score YOU 4 — 3 AZURE · hammer passes to Azure');
  }
}

// ---- main loop -------------------------------------------------------------
let last = performance.now(), trailAt = 0;
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000); last = now;
  G.time += dt;
  if (!G.paused && !G.help) {
    if ((keys.has('KeyA') || keys.has('ArrowLeft')) && G.state !== 'sliding') G.spin = Math.max(-1, G.spin - dt * 1.6);
    if ((keys.has('KeyD') || keys.has('ArrowRight')) && G.state !== 'sliding') G.spin = Math.min(1, G.spin + dt * 1.6);
    if (G.state === 'charging') {
      G.power += G.chargeDir * dt * 68;
      if (G.power >= 100) { G.power = 100; G.chargeDir = -1; }
      if (G.power <= 6) { G.power = 6; G.chargeDir = 1; }
    }
    if (G.state === 'aim' || G.state === 'charging') {
      G.preview = simulateShot(G.stones, 0, G.angle, G.power, G.spin, speedForPower, HACK).path;
    }
    if (G.state === 'ai' && !G.frozen) {
      G.aiTimer -= dt;
      if (G.aiTimer <= 0) deliver(1, G.aiPlan.angle, G.aiPlan.power, G.aiPlan.spin);
    }
    if (G.state === 'sliding' && !G.frozen) {
      const s = G.delivered;
      if (s && s.team === 1) { // Azure sweeps only a draw that would stop light
        const v = speed(s), restX = s.x + (v ? s.vx / v : 0) * v * v / (2 * 92);
        G.sweeping = (G.aiPlan?.call !== 'take-out') && s.x > 560 && v > 30 && restX < HOUSE.x - 80;
      }
      const events = stepStones(G.stones, dt, s, G.sweeping);
      for (const e of events) if (e.type === 'clack') snd.sndClack(e.strength);
      if (s && !s.out && now - trailAt > 34) {
        trailAt = now;
        G.trail.push({ x: s.x, y: s.y, a: G.sweeping ? 1 : 0.4 });
        if (G.trail.length > 240) G.trail.shift();
      }
      if (G.sweeping && now - G.sweepSndAt > 180) { G.sweepSndAt = now; snd.sndSweep(); }
      if (!anyMoving(G.stones)) finishDelivery();
    }
  }
  draw(ctx, G);
  requestAnimationFrame(frame);
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot) shotScene(shot); else { G.state = 'menu'; menuScene(); }
requestAnimationFrame(frame);
