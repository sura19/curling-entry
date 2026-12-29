// Button & Broom — shared rink geometry, teams and shot tuning.
export const W = 1280, H = 720;
export const SHEET = { x: 34, y: 116, w: 1212, h: 532 };
export const HOUSE = { x: 1006, y: 382, rings: [172, 116, 64, 25] };
export const HACK = { x: 148, y: 382 };
export const HOG_X = 438;          // a stone stopping short of here (untouched) is removed
export const BACK_X = 1206;        // fully past here is out of play
export const STONE_R = 19;
export const STONES_PER_END = 8;   // per team, as in the real game
export const FRICTION = 92;        // px/s^2 of ice deceleration
export const SWEEP_FRICTION = 0.42; // sweeping melts the pebble: far less drag
export const CURL_ACCEL = 26;      // lateral px/s^2 at full spin, growing as speed falls
export const TEAMS = [
  { id: 0, name: 'YOU', short: 'CRIMSON', color: '#d7263d', dark: '#8f1224', light: '#ff7a8a' },
  { id: 1, name: 'AZURE', short: 'AZURE', color: '#1668c4', dark: '#0b3f7d', light: '#6db3f2' },
];
// Power 0..100 maps to release speed; the weight names are the sport's own calls.
// Calibrated against the ice: ~46 is a draw to the button, ~28 a centre guard,
// ~70 arrives with take-out pace, 100 peels through everything.
export const speedForPower = p => 190 + p * 4.4;
export const weightName = p => p < 32 ? 'GUARD' : p < 56 ? 'DRAW' : p < 66 ? 'HACK WEIGHT' : p < 84 ? 'TAKE-OUT' : 'PEEL';
export const distToButton = s => Math.hypot(s.x - HOUSE.x, s.y - HOUSE.y);
export const inHouse = s => distToButton(s) <= HOUSE.rings[0] + STONE_R;
