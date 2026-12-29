// All drawing: the sheet from above, house, stones, brush trail, sweepers,
// scoreboard in the sport's own spirit, and the menu / help / end panels.
import { W, H, SHEET, HOUSE, HACK, HOG_X, BACK_X, STONE_R, STONES_PER_END, TEAMS, weightName } from './config.js';

export const buttons = [];
const FONT = 'system-ui, "Segoe UI", Arial, sans-serif';
let pebble = null;
function makePebble() {
  pebble = document.createElement('canvas'); pebble.width = SHEET.w; pebble.height = SHEET.h;
  const c = pebble.getContext('2d'); let seed = 1234567;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let i = 0; i < 5200; i++) {
    c.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.5)' : 'rgba(120,160,200,0.28)';
    c.beginPath(); c.arc(rnd() * SHEET.w, rnd() * SHEET.h, 0.8 + rnd() * 1.7, 0, 7); c.fill();
  }
}
function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function text(c, s, x, y, size, color = '#fff', align = 'left', weight = 700) {
  c.font = `${weight} ${size}px ${FONT}`; c.fillStyle = color; c.textAlign = align; c.textBaseline = 'middle';
  c.fillText(s, x, y);
}
function button(c, id, x, y, w, h, label, accent = false) {
  buttons.push({ id, x, y, w, h });
  rr(c, x, y, w, h, 9);
  c.fillStyle = accent ? '#d7263d' : 'rgba(255,255,255,0.12)'; c.fill();
  c.strokeStyle = accent ? '#ff8b99' : 'rgba(255,255,255,0.45)'; c.lineWidth = 1.5; c.stroke();
  text(c, label, x + w / 2, y + h / 2 + 1, Math.min(19, h * 0.44), '#fff', 'center', 800);
}

function drawSheet(c) {
  const g = c.createLinearGradient(0, SHEET.y, 0, SHEET.y + SHEET.h);
  g.addColorStop(0, '#eef6fd'); g.addColorStop(0.5, '#dceefb'); g.addColorStop(1, '#cfe6f7');
  rr(c, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 14); c.fillStyle = g; c.fill();
  c.save(); rr(c, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 14); c.clip();
  if (!pebble) makePebble();
  c.drawImage(pebble, SHEET.x, SHEET.y);
  // House rings: blue, white, red, white button — painted under the ice.
  const ringCols = ['#1668c4', '#f4f9fd', '#d7263d', '#f4f9fd'];
  HOUSE.rings.forEach((r, i) => { c.beginPath(); c.arc(HOUSE.x, HOUSE.y, r, 0, 7); c.fillStyle = ringCols[i]; c.fill(); });
  c.beginPath(); c.arc(HOUSE.x, HOUSE.y, 7, 0, 7); c.fillStyle = '#10283f'; c.fill();
  // Lines of the sheet.
  c.strokeStyle = 'rgba(16,60,110,0.55)'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(SHEET.x, HOUSE.y); c.lineTo(SHEET.x + SHEET.w, HOUSE.y); c.stroke();
  c.beginPath(); c.moveTo(HOUSE.x, SHEET.y); c.lineTo(HOUSE.x, SHEET.y + SHEET.h); c.stroke();
  c.strokeStyle = '#d7263d'; c.lineWidth = 7;
  c.beginPath(); c.moveTo(HOG_X, SHEET.y); c.lineTo(HOG_X, SHEET.y + SHEET.h); c.stroke();
  c.strokeStyle = 'rgba(215,38,61,0.75)'; c.lineWidth = 4;
  c.beginPath(); c.moveTo(BACK_X, SHEET.y); c.lineTo(BACK_X, SHEET.y + SHEET.h); c.stroke();
  // Hacks: the footholds the delivery starts from.
  c.fillStyle = '#33506e';
  rr(c, HACK.x - 34, HACK.y - 30, 30, 12, 4); c.fill();
  rr(c, HACK.x - 34, HACK.y + 18, 30, 12, 4); c.fill();
  text(c, 'HOG LINE', HOG_X, SHEET.y + 20, 15, 'rgba(160,20,40,0.85)', 'center', 800);
  text(c, 'THE HOUSE', HOUSE.x, SHEET.y + 20, 15, 'rgba(11,63,125,0.8)', 'center', 800);
  text(c, 'BACK LINE', BACK_X - 4, SHEET.y + SHEET.h - 18, 13, 'rgba(160,20,40,0.7)', 'right', 800);
  c.restore();
  rr(c, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 14);
  c.strokeStyle = '#7fb2dd'; c.lineWidth = 3; c.stroke();
}

function drawTrail(c, G) {
  if (G.trail.length < 2) return;
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  for (let i = 1; i < G.trail.length; i++) {
    const a = G.trail[i - 1], b = G.trail[i];
    c.strokeStyle = `rgba(255,255,255,${0.10 + b.a * 0.4})`;
    c.lineWidth = 30 * b.a + 6;
    c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
  }
  // Bristle streaks inside the swept lane.
  c.strokeStyle = 'rgba(90,140,190,0.35)'; c.lineWidth = 2;
  for (const off of [-11, -4, 4, 11]) {
    c.beginPath();
    G.trail.forEach((p, i) => i ? c.lineTo(p.x, p.y + off) : c.moveTo(p.x, p.y + off));
    c.stroke();
  }
  c.restore();
}

function drawStone(c, s, G) {
  const t = TEAMS[s.team];
  c.save();
  c.beginPath(); c.ellipse(s.x + 4, s.y + 7, STONE_R, STONE_R * 0.82, 0, 0, 7);
  c.fillStyle = 'rgba(20,50,80,0.30)'; c.fill();
  const g = c.createRadialGradient(s.x - 7, s.y - 8, 3, s.x, s.y, STONE_R + 2);
  g.addColorStop(0, '#9fb2c2'); g.addColorStop(0.55, '#5d7183'); g.addColorStop(1, '#33465a');
  c.beginPath(); c.arc(s.x, s.y, STONE_R, 0, 7); c.fillStyle = g; c.fill();
  c.strokeStyle = 'rgba(10,25,40,0.65)'; c.lineWidth = 2; c.stroke();
  c.beginPath(); c.arc(s.x, s.y, STONE_R * 0.68, 0, 7);
  c.fillStyle = '#e8eef3'; c.fill(); c.strokeStyle = 'rgba(60,80,100,0.5)'; c.lineWidth = 1.5; c.stroke();
  // Coloured handle, turned by the stone's spin so curl reads at a glance.
  const a = (s.spin || 0) * 0.9 + (s.id % 5) * 0.22;
  c.translate(s.x, s.y); c.rotate(a);
  rr(c, -13, -5, 26, 10, 5); c.fillStyle = t.color; c.fill();
  c.strokeStyle = t.dark; c.lineWidth = 2; c.stroke();
  c.beginPath(); c.arc(0, 0, 4.5, 0, 7); c.fillStyle = t.dark; c.fill();
  c.restore();
  if (G.counting && G.counting.has(s.id)) {
    c.beginPath(); c.arc(s.x, s.y, STONE_R + 7, 0, 7);
    c.strokeStyle = '#ffb703'; c.lineWidth = 4; c.stroke();
  }
  if (G.delivered === s && G.state === 'sliding') {
    c.beginPath(); c.arc(s.x, s.y, STONE_R + 6 + Math.sin(G.time * 6) * 2, 0, 7);
    c.strokeStyle = 'rgba(255,183,3,0.9)'; c.lineWidth = 3; c.stroke();
  }
}

function drawSweepers(c, G) {
  const s = G.delivered;
  if (!s || s.out || G.state !== 'sliding') return;
  const v = Math.hypot(s.vx, s.vy) || 1, ux = s.vx / v, uy = s.vy / v;
  for (const side of [-1, 1]) {
    const px = s.x + ux * 62 - uy * side * 44, py = s.y + uy * 62 + ux * side * 44;
    const swish = Math.sin(G.time * 17 + side * 2) * (G.sweeping ? 13 : 4);
    // Broom head scrubbing the ice just ahead of the stone.
    c.save(); c.translate(px + ux * swish, py + uy * swish); c.rotate(Math.atan2(uy, ux));
    rr(c, -5, -17, 10, 34, 4); c.fillStyle = G.sweeping ? '#ffb703' : '#c98f2d'; c.fill();
    c.strokeStyle = '#7a5510'; c.lineWidth = 2; c.stroke();
    c.beginPath(); c.moveTo(0, 0); c.lineTo(-30, side * -16);
    c.strokeStyle = '#6b4a1f'; c.lineWidth = 5; c.stroke(); c.restore();
    // Sweeper: jacket disc + head, team colours.
    c.beginPath(); c.arc(px - ux * 38, py - uy * 38, 16, 0, 7);
    c.fillStyle = TEAMS[s.team].color; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.stroke();
    c.beginPath(); c.arc(px - ux * 46, py - uy * 46, 7, 0, 7); c.fillStyle = '#f2c49b'; c.fill();
  }
  if (G.sweeping) text(c, 'SWEEP!', s.x, s.y - 64, 30, '#b97a00', 'center', 900);
}

function drawScoreboard(c, G) {
  text(c, 'BUTTON & BROOM', 38, 34, 31, '#ffffff', 'left', 900);
  text(c, 'C U R L I N G', 40, 66, 16, '#8fc3ee', 'left', 800);
  text(c, 'Draw · Take-out · Sweep to bend the line', 40, 90, 14, '#bcd8f2', 'left', 600);
  // Centre score boxes.
  const bx = 452;
  TEAMS.forEach((t, i) => {
    const x = bx + i * 196;
    rr(c, x, 12, 182, 82, 12); c.fillStyle = i === G.current && !G.practice ? 'rgba(255,183,3,0.20)' : 'rgba(255,255,255,0.08)'; c.fill();
    c.strokeStyle = t.color; c.lineWidth = 3; c.stroke();
    c.beginPath(); c.arc(x + 26, 38, 13, 0, 7); c.fillStyle = t.color; c.fill();
    c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke();
    text(c, t.name, x + 48, 38, 21, '#fff', 'left', 900);
    text(c, String(G.scores[i]), x + 150, 40, 40, '#fff', 'center', 900);
    // Stones still to throw this end, as pips.
    for (let k = 0; k < STONES_PER_END; k++) {
      c.beginPath(); c.arc(x + 24 + k * 19, 74, 7, 0, 7);
      c.fillStyle = k < STONES_PER_END - G.thrown[i] ? t.light : 'rgba(255,255,255,0.16)'; c.fill();
    }
  });
  text(c, ':', bx + 189, 40, 34, '#8fc3ee', 'center', 900);
  // End + hammer, the two facts a curler checks first.
  rr(c, 862, 12, 376, 82, 12); c.fillStyle = 'rgba(255,255,255,0.08)'; c.fill();
  c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 2; c.stroke();
  text(c, G.practice ? 'PRACTICE ICE' : `END ${G.end} of ${G.endsTotal}`, 882, 38, 25, '#fff', 'left', 900);
  const ham = TEAMS[G.hammer];
  text(c, 'HAMMER', 882, 72, 16, '#8fc3ee', 'left', 800);
  // Little hammer glyph.
  c.save(); c.translate(972, 72); c.rotate(-0.6);
  c.fillStyle = '#ffb703'; rr(c, -4, -4, 30, 9, 3); c.fill();
  c.fillStyle = '#c98f2d'; rr(c, 20, -13, 13, 16, 3); c.fill(); c.restore();
  text(c, G.practice ? '—' : ham.name + (G.hammer === 0 ? ' (last stone)' : ' (last stone)'), 1016, 72, 19, ham.light, 'left', 900);
  if (G.endScores.length) {
    const line = G.endScores.map((e, i) => `${i + 1}:${e[0]}–${e[1]}`).join('   ');
    text(c, 'ends  ' + line, 1222, 38, 15, '#bcd8f2', 'right', 700);
  }
}

function drawBottom(c, G) {
  rr(c, 34, 658, 1212, 54, 12); c.fillStyle = 'rgba(255,255,255,0.07)'; c.fill();
  c.strokeStyle = 'rgba(255,255,255,0.25)'; c.lineWidth = 1.5; c.stroke();
  text(c, G.message, 52, 678, 21, '#ffffff', 'left', 850);
  text(c, G.sub, 52, 700, 14, '#a9cbe9', 'left', 600);
  // Power meter with the weight call.
  const px = 640, pw = 250;
  text(c, 'POWER', px, 672, 13, '#8fc3ee', 'left', 800);
  text(c, weightName(G.power), px + pw, 672, 15, '#ffb703', 'right', 900);
  rr(c, px, 684, pw, 16, 8); c.fillStyle = 'rgba(255,255,255,0.14)'; c.fill();
  const grad = c.createLinearGradient(px, 0, px + pw, 0);
  grad.addColorStop(0, '#3ecf8e'); grad.addColorStop(0.55, '#ffb703'); grad.addColorStop(1, '#d7263d');
  rr(c, px, 684, pw * Math.max(0.02, G.power / 100), 16, 8); c.fillStyle = grad; c.fill();
  // Curl meter.
  const cx = 922, cw = 150;
  text(c, 'CURL', cx, 672, 13, '#8fc3ee', 'left', 800);
  text(c, G.spin < -0.15 ? '◀ in-turn' : G.spin > 0.15 ? 'out-turn ▶' : 'straight', cx + cw, 672, 14, '#fff', 'right', 700);
  rr(c, cx, 684, cw, 16, 8); c.fillStyle = 'rgba(255,255,255,0.14)'; c.fill();
  c.beginPath(); c.arc(cx + cw / 2 + G.spin * (cw / 2 - 10), 692, 8, 0, 7); c.fillStyle = '#6db3f2'; c.fill();
  button(c, 'help', 1092, 666, 68, 38, 'HELP');
  button(c, 'sound', 1168, 666, 68, 38, G.muted ? 'MUTED' : 'SOUND');
}

function panel(c, x, y, w, h) {
  c.fillStyle = 'rgba(6,18,34,0.55)'; c.fillRect(0, 0, W, H);
  rr(c, x, y, w, h, 18); c.fillStyle = 'rgba(10,30,54,0.96)'; c.fill();
  c.strokeStyle = '#6db3f2'; c.lineWidth = 2.5; c.stroke();
}

function drawMenu(c, G) {
  panel(c, 330, 150, 620, 440);
  text(c, 'BUTTON & BROOM', 640, 205, 42, '#fff', 'center', 900);
  text(c, 'Out-draw, out-hit and out-sweep Azure over a full match.', 640, 242, 17, '#bcd8f2', 'center', 600);
  text(c, 'Closest stone scores — one point for every stone nearer', 640, 268, 16, '#bcd8f2', 'center', 600);
  text(c, 'the button than Azure’s best. Hammer throws last.', 640, 292, 16, '#bcd8f2', 'center', 600);
  button(c, 'quick', 420, 322, 200, 52, 'QUICK · 4 ENDS', true);
  button(c, 'classic', 660, 322, 200, 52, 'CLASSIC · 8 ENDS');
  button(c, 'practice', 420, 390, 200, 52, 'PRACTICE ICE');
  button(c, 'difficulty', 660, 390, 200, 52, 'AZURE: ' + G.difficulty.toUpperCase());
  button(c, 'howto', 520, 458, 240, 48, 'HOW TO PLAY');
  text(c, 'Mouse aims · hold & release throws · A/D sets curl · hold SPACE to sweep', 640, 545, 15, '#8fc3ee', 'center', 700);
}

function drawHelp(c, G) {
  panel(c, 300, 128, 680, 478);
  text(c, 'HOW TO PLAY', 640, 172, 34, '#fff', 'center', 900);
  const lines = [
    ['AIM', 'Move the mouse — the dotted line is the true curling path.'],
    ['CURL', 'A / D (or ← →) sets in-turn / out-turn spin. Stones bend'],
    ['', 'sideways as they slow; sweeping straightens the line.'],
    ['THROW', 'Hold mouse or SPACE to charge power, release to deliver.'],
    ['', 'Guard weight stops short, draw weight reaches the house,'],
    ['', 'take-out weight removes a stone. Short of the hog line = gone.'],
    ['SWEEP', 'Hold SPACE / mouse while your stone slides: brush trail,'],
    ['', 'less friction, longer and straighter — rescue a light draw.'],
    ['SCORE', '8 stones each per end. Only the team with the closest'],
    ['', 'stone scores, 1 point per stone beating the other best.'],
    ['HAMMER', 'Last stone of the end. Score and you give it up; blank'],
    ['', 'the end (nobody scores) and you keep it.'],
  ];
  lines.forEach((l, i) => {
    text(c, l[0], 360, 222 + i * 27, 16, '#ffb703', 'left', 900);
    text(c, l[1], 472, 222 + i * 27, 16, '#e6f1fb', 'left', 600);
  });
  button(c, 'close-help', 545, 548, 190, 44, 'BACK TO ICE', true);
}

function drawEndPanel(c, G) {
  const e = G.lastEnd;
  panel(c, 300, 196, 540, 330);
  text(c, `END ${G.end} COMPLETE`, 570, 248, 20, '#8fc3ee', 'center', 900);
  const title = e.points === 0 ? 'BLANK END — NO SCORE'
    : `${TEAMS[e.scorer].name} SCORE${e.scorer === 0 ? '' : 'S'} ${e.points}`;
  text(c, title, 570, 292, 40, e.points ? TEAMS[e.scorer].light : '#fff', 'center', 900);
  text(c, e.points ? 'Gold rings mark the counting stones in the house.'
    : 'Nobody held the house. The hammer stays where it was.', 570, 332, 16, '#bcd8f2', 'center', 600);
  text(c, `YOU ${G.scores[0]}  —  ${G.scores[1]} AZURE`, 570, 378, 34, '#fff', 'center', 900);
  text(c, G.endScores.map((s, i) => `End ${i + 1}: ${s[0]}–${s[1]}`).join('    '), 570, 418, 16, '#bcd8f2', 'center', 700);
  text(c, `Hammer next end: ${TEAMS[G.nextHammer].name}`, 570, 448, 17, '#ffb703', 'center', 800);
  button(c, 'next-end', 450, 468, 240, 46, G.end >= G.endsTotal ? 'FINAL RESULT' : 'NEXT END', true);
}

function drawGameOver(c, G) {
  panel(c, 340, 180, 600, 360);
  const win = G.scores[0] > G.scores[1];
  text(c, win ? 'YOU WIN THE MATCH!' : 'AZURE TAKES IT', 640, 248, 42, win ? '#ffb703' : '#6db3f2', 'center', 900);
  text(c, `YOU ${G.scores[0]}  —  ${G.scores[1]} AZURE`, 640, 306, 40, '#fff', 'center', 900);
  text(c, G.endScores.map((s, i) => `End ${i + 1}: ${s[0]}–${s[1]}`).join('    '), 640, 350, 16, '#bcd8f2', 'center', 700);
  text(c, win ? 'The button was yours when it mattered. Good curling!'
    : 'Azure read the ice better today — sweep harder next match.', 640, 392, 17, '#bcd8f2', 'center', 600);
  button(c, 'again', 430, 430, 200, 52, 'PLAY AGAIN', true);
  button(c, 'menu', 650, 430, 200, 52, 'MENU');
}

export function draw(c, G) {
  buttons.length = 0;
  const bg = c.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#10283f'); bg.addColorStop(1, '#0a1626');
  c.fillStyle = bg; c.fillRect(0, 0, W, H);
  drawScoreboard(c, G);
  drawSheet(c);
  drawTrail(c, G);
  if (G.preview && G.preview.length > 1 && (G.state === 'aim' || G.state === 'charging' || G.state === 'ai')) {
    c.save();
    G.preview.forEach((p, i) => {
      c.beginPath(); c.arc(p.x, p.y, i % 3 === 0 ? 5 : 3.4, 0, 7);
      c.fillStyle = G.current === 0 ? 'rgba(215,38,61,0.85)' : 'rgba(22,104,196,0.85)'; c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 1.4; c.stroke();
    });
    const last = G.preview[G.preview.length - 1];
    c.beginPath(); c.arc(last.x, last.y, STONE_R, 0, 7);
    c.strokeStyle = G.current === 0 ? '#d7263d' : '#1668c4'; c.lineWidth = 3;
    c.setLineDash([6, 5]); c.stroke(); c.restore();
  }
  if ((G.state === 'aim' || G.state === 'charging') && G.current === 0) {
    const ghost = { id: 999, team: 0, x: HACK.x, y: HACK.y, spin: G.spin };
    drawStone(c, ghost, G);
  }
  [...G.stones].filter(s => !s.out).sort((a, b) => a.y - b.y).forEach(s => drawStone(c, s, G));
  drawSweepers(c, G);
  drawBottom(c, G);
  if (G.paused) { panel(c, 480, 280, 320, 160); text(c, 'PAUSED', 640, 340, 36, '#fff', 'center', 900);
    button(c, 'resume', 545, 376, 190, 44, 'RESUME', true); }
  if (G.state === 'menu') drawMenu(c, G);
  if (G.help) drawHelp(c, G);
  if (G.state === 'endscore') drawEndPanel(c, G);
  if (G.state === 'gameover') drawGameOver(c, G);
}
