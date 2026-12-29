# Button & Broom — Curling

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/sura19/curling-entry/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/sura19/curling-entry/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

A complete, original curling game for the desktop browser: a sheet seen from
above, the house, crimson vs azure stones, brush trails, hammer and score on
screen. Static files, no network, no build step — open `game/index.html`.

## How it plays

- **Aim** with the mouse; the dotted line is the true curling path.
- **Curl** with A/D — spin bends the stone sideways as it slows.
- **Throw**: hold mouse/SPACE to charge power (guard → draw → take-out →
  peel), release to deliver. Short of the hog line, untouched, is removed.
- **Sweep**: hold SPACE/mouse while your stone slides. The brush trail melts
  the pebble — the stone runs longer and straighter.
- **Match**: 8 stones each per end, alternating, hammer (last stone) shown on
  the scoreboard. Only the closest team's stones count; scoring gives up the
  hammer, a blank end keeps it. Quick (4 ends), Classic (8 ends) or Practice
  ice, against Azure at Club or Pro strength. Azure plans real simulated
  draws, guards and take-outs, then sweeps its own stone.
- WebAudio clacks, brush swish and delivery rumble (M mutes); H help, P pause.

## Structure

- `game/js/config.js` — rink geometry, teams, shot weights
- `game/js/physics.js` — friction, curl, sweeping, collisions, shot simulation
- `game/js/ai.js` — Azure's skip: searches simulated deliveries, values the house
- `game/js/render.js` — sheet, house, stones, sweepers, scoreboard, panels
- `game/js/game.js` — ends, hammer, turns, scoring, input, screenshot scenes
- `game/js/audio.js` — tiny WebAudio rink sounds
- `main.ts` — copies `game/` + `screenshots/` to `/output`, writes the dossier
  with `vendor/makefun-game.ts` (kit copy, unchanged)

Run the hand-in locally: `MAKEFUN_OUTPUT_DIR=out node main.ts` (Node 22).
