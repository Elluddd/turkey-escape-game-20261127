[![make.fun](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/Elluddd/turkey-escape-game-20261127/rank.svg)](https://make.fun/bounty/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/Elluddd/turkey-escape-game-20261127/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

# GOBBLE DASH — A Turkey Thanksgiving Escape

A complete, original turkey escape game that plays offline in a desktop
browser from static files. You are Tom the turkey, and Thanksgiving dinner
is tonight — run for the forest before the farmer catches you.

## Play

```sh
node serve.ts            # then open http://localhost:8080
```

Or open `game/index.html` in a desktop browser (served over HTTP is best).

- **↑ / ↓ or W / S** — switch between the three furrow lanes
- **SPACE or CLICK** — jump (hop the fence, the hay bale, the pumpkin)
- **P** — pause · **M** — mute · **R / ENTER** — restart after an ending

## The run

- The farmer chases you from behind. Every stumble lets him close in —
  if he reaches you, dinner is served.
- Dodge the **oven** and the **carving knife**: they are too tall to jump,
  so switch lanes.
- Grab **corn** for +10 points and a little breathing room; a rare
  **golden feather** restores a life (max 3).
- Reach **1200 m** and the forest to escape. Speed rises as you run.

HUD: score, distance, lives, speed, and a farmer-proximity bar, plus a
progress bar to the forest. Title screen, a run in play, and end screens
for **CAUGHT** and **ESCAPED**, both with restart. Best score is kept in
localStorage. All art is drawn in code and all sounds are synthesized
with WebAudio — no files, no network.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, stdlib only) copies `game/` and `screenshots/` to the
output directory and writes `dossier.json` with the vendored make.fun
library (`vendor/makefun-game.ts`).

## Screenshots

Real renders of the game's own code (`?shot=` scenes):

| File | Scene |
| --- | --- |
| `screenshots/1-title.jpg` | Title screen |
| `screenshots/2-play.jpg` | A run in play, HUD live |
| `screenshots/3-caught.jpg` | Caught end screen |
| `screenshots/4-escaped.jpg` | Escaped end screen |

## License

MIT — see `LICENSE`.
