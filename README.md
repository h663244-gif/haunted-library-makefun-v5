[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/h663244-gif/haunted-library-makefun-v5/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/h663244-gif/haunted-library-makefun-v5/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

# Haunted Library

After closing time, the shelves rearrange themselves. Gather every torn
page by candlelight, keep clear of the patrolling ghosts, and reach the
reading-room door — which stays sealed until all the pages are held.

## How to play

- The maze is a stack room of bookshelves, lit only by your candle: the
  floor near you is bright, and the far shelves fade into darkness.
  The glowing door marked EXIT (or SEALED, while pages are missing) is
  the way out.
- The live library map in the right-hand panel starts dark and fills in
  only where you have walked (fog of war). The door glows on the map
  once glimpsed.
- Your run is timed and counted from your first step: time, moves,
  pages, haunts and map percentage are always visible in the top bar.
- Torn pages unseal the door: stepping onto the door before all pages
  are held only rattles its chains. Bookmarks are bonus keepsakes.
- Ghosts patrol fixed dotted routes through the side aisles — never the
  mandatory route, so a fair run is always possible. A ghost's touch
  sends you back to the entrance and adds 5 seconds. A wrong turn costs
  time: dead ends are announced, and the Whisper button shows the route
  for +5 seconds.
- Levels get harder for a reason: bigger stack rooms, more pages, more
  ghosts, and a shorter candle radius on the later levels.

## Controls

- Arrow keys or WASD: move one cell (smooth slide).
- Click any reachable square: the reader walks the shortest route there.
- R: restart the level. N: new shelves (new seed). H: whisper hint.
  P: pause.
- Buttons: New Shelves, Whisper, Restart, Pause, Sound on/off.

## Features

- 6 levels, seeded recursive-backtracker shelf mazes with braided loops.
- Torn pages that unseal the exit, bonus bookmarks, patrolling ghosts
  with visible dotted patrol paths, candlelight radius.
- Fog-of-war minimap, HUD timer / move / page / haunt counters.
- Click-to-walk pathfinding, dead-end feedback, bump feedback, pause.
- WebAudio oscillator sounds only — no audio files, no network requests.
- Deterministic screenshot scenes via `?shot=start|play|map|win`.

## How to run

Serve `game/` with any static server and open `index.html` in desktop
Chrome, for example:

```
python3 -m http.server 8080 --directory game
```

Then open http://localhost:8080/ in the browser. No build step.

## How the screenshots were taken

Each screenshot is a real render of this game's own code in headless
Chrome at 1280×720, driven over the Chrome DevTools Protocol by a capture
script that loads `game/index.html?shot=...` for each scene, waits for the
game to draw, and saves the viewport as a JPEG. The scenes stage a fresh
seeded world and play the real rules forward (scripted moves through the
same step function real play uses), so each frame is what real play looks
like. No screenshot was edited or composited.

## How to run main.ts locally

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` there with the kit's `buildDossier` library.

## Structure

- `game/index.html` — page, layout, HUD, panels and buttons.
- `game/src/config.js` — levels, palette and tuning.
- `game/src/rng.js` — seeded random numbers.
- `game/src/maze.js` — shelf-maze generation and distance helpers.
- `game/src/ghosts.js` — ghost patrol loops and ghost stepping.
- `game/src/world.js` — rules: pages, bookmarks, sealed door, haunts, hints.
- `game/src/input.js` — keyboard, click-to-walk and buttons.
- `game/src/render.js` — main maze canvas drawing and candlelight.
- `game/src/minimap.js` — fog-of-war map drawing.
- `game/src/audio.js` — WebAudio oscillator sounds.
- `game/src/shots.js` — deterministic `?shot=` scenes.
- `game/src/main.js` — boot, game loop and screen wiring.
- `main.ts` — hand-in program: copies the game and screenshots, writes the dossier.
- `vendor/makefun-game.ts` — the kit's dossier library, copied unchanged.
