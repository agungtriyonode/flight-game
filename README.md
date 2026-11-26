# NUSA RUN — Island Courier

[![make.fun bounty](https://make.fun/badge/best-flight-game-20261126-0057.svg)](https://make.fun/bounty/best-flight-game-20261126-0057)
[![make.fun rank](https://make.fun/badge/best-flight-game-20261126-0057/agungtriyonode/flight-game/rank.svg)](https://make.fun/bounty/best-flight-game-20261126-0057)
[![make.fun reward](https://make.fun/badge/best-flight-game-20261126-0057/agungtriyonode/flight-game/reward.svg)](https://make.fun/bounty/best-flight-game-20261126-0057)

A tiny original flight game for the [make.fun "Make the best flight game" bounty](https://make.fun/bounty/best-flight-game-20261126-0057) ($500, ends 28 Nov 2026).

Fly **Si Kancil**, a little high-wing courier prop plane, across the fictional Nusa islands. Thread the glowing rings, mind your fuel, and bring the cargo home — three sorties with different goals:

- **Ring Run** — fly the 6-ring course over all three islands, steady throttle wins.
- **Island Hop** — land at Pulau Karang, then Pulau Api, then home to Tanjung Biru.
- **Storm Courier** — cargo run to Pulau Api in a gusting crosswind; fuel is tight.

## How to fly

| Key | Action |
| --- | --- |
| W / ↑ | Throttle up |
| S / ↓ | Throttle down |
| A / D or ← / → | Pitch down / up |
| Space | Flaps (slower stall, more drag) |
| B | Brake on the ground |
| P | Pause · M sound · R restart · Esc menu |

Land gently on a lit runway to refuel and patch the airframe. Hit the hillside or ditch in the sea and the sortie is over.

## What is inside

- `game/index.html` — the page, a single canvas.
- `game/src/main.js` — bootstrap, loop, title / play / pause / complete / crashed flow.
- `game/src/config.js` — every shared number: physics, palette, runways, islands, missions.
- `game/src/random.js` — seeded PRNG + value noise (deterministic terrain and clouds).
- `game/src/terrain.js` — island heightfield, sea, sky, volcano smoke, runway strips.
- `game/src/aircraft.js` — arcade flight model + the drawn Si Kancil.
- `game/src/missions.js` — rings, landings, objectives, scoring.
- `game/src/hud.js` — top HUD (ALT / SPD / HDG / fuel / throttle / score) + lit instrument panel.
- `game/src/audio.js` — engine, wind, chimes and crash, all synthesised in WebAudio.
- `game/src/input.js` — keyboard + mouse.
- `game/src/render.js` — camera and draw order.
- `game/src/shots.js` — staged `?shot=title|fly|landing|complete` scenes for screenshots.
- `main.ts` — the make.fun entry program: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`.
- `serve.ts` — tiny static server for local playtesting (`node serve.ts` → http://localhost:8080).

No libraries, no network, no assets: every pixel and sound is drawn or synthesised in code. `main.ts` runs twice and writes byte-identical output.

## License

MIT — see [LICENSE](LICENSE).
