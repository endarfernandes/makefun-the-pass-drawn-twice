# BUILD REPORT — "THE PASS, DRAWN TWICE" (quiet-falcon RECOVERY)

**Competition:** `u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890`
("When the Mountain Calls: The ASCII Roguelike", $8 winner-take-all,
entries close 16 Dec 2026 20:00 WIB).
**This is a from-scratch rebuild.** The previous entry ("When the Mountain
Calls", vertical dark-slate ascent, Stone Warden, rockfall return, rank
4,610/7,490) was not polished or reused; only the kit scaffolding
(`main.ts` dossier pipeline, `serve.ts`, `vendor/makefun-game.ts`) is
carried over, as the brief sanctions. No commit/push/bundle/submit done.

## Concept — what is materially different

- **Frame:** not a climber ascending a shaft, but Sella the chart-runner
  drawing a mountain pass as a **3×3 atlas sheet** (parchment, iron-gall
  ink, one red route, serif plate typography) — a light printed-atlas
  look instead of dark slate.
- **Structure:** nine named regions snake across the sheet
  (Inkwell Hollow → Goat-Toll Switchbacks → The Frozen Tarn → Windknot
  Gorge → Whiteout Flats → The Listening Pines → Bellweather Steps →
  Cairn of Small Hours → The Ninth Bell), always connected by an inked
  route; one commission per seed (relic / curse / beast, region 8 or 9)
  with a true clue in region 1 naming quest, region, and key gear.
- **Criterion 2 (ordinary encounter):** no set-piece warden. Every
  ordinary meeting (toll-goats, bridge fox, salt-marmot, meltwater wolf,
  and the Toll-Beast itself) offers **five answers priced live** from
  gear carried, HP, salt, and storm distance — bell / pay salt / force
  past / wait-and-rest / slip away — with cost chips (HP, salt, turns),
  a "★ BEST WITH YOUR GEAR" tag computed from state, and a why-line
  explaining the pricing. The best answer provably flips with gear
  (bell → ring it; no gear → pay salt; axe + no salt → force past;
  hurt + saltless → wait).
- **Gear gates danger (4):** goat-bell (herd), ice axe (tarn ice:
  slide + cold without it), signal kite (gorge air crossable anywhere;
  otherwise one plank bridge), brass compass (whiteout sight + veering).
  Salt is a consumable currency; a storm clock punishes waiting and
  exposed high ground.
- **Changed return:** completing the commission thaws the tarn — the ice
  road drowns (`=` → `~`), a ford (`-`) opens at the south shore, wolves
  enter the pines — shown with a BEFORE/AFTER chart inset and a red cross
  over the drowned road. Death (storm, cold, beasts) ends the run on an
  expedition-record screen naming cause, quest outcome, region, turns,
  seed, gear, encounters, credits line, and a DID NOT RETURN stamp.

## Files

| File | Job |
|---|---|
| `main.ts`, `serve.ts`, `vendor/makefun-game.ts` | Kit scaffolding (dossier pipeline; one authored title line added to `main.ts`) |
| `game/index.html` | Plate shell, no network references |
| `game/src/config.js` | Regions, gear, quests, palette, legend |
| `game/src/rng.js` | Seeded mulberry32 + seed parsing |
| `game/src/atlas.js` | Seeded 9-region generator, route, hazards, placements, true clue |
| `game/src/encounters.js` | Species + five gear-priced answers + why-line |
| `game/src/engine.js` | Turn engine: hazards, storm, quest, thaw, death/win, BFS |
| `game/src/render.js` | Atlas-plate renderer: cover / play / encounter / return / end |
| `game/src/input.js` | Keyboard intents |
| `game/src/shots.js` | `?shot=` staging autopilot (plays the real engine) |
| `game/src/main.js` | Boot, seed/shot params, redraw per turn |
| `test/smoke.mjs` | Headless verification (outside `game/`) |
| `screenshots/1-cover.png` … `4-end.png` | Real Chromium renders, seed 7 |
| `shots.json` | Shot staging queries |

## How to run / verify

```sh
cd ~/workspace/makefun-quiet-falcon-recovery
node serve.ts --port 8917     # http://localhost:8917/?seed=7
# staged shots: ?shot=cover|encounter|return|end&seed=7
node test/smoke.mjs           # 56 checks
rm -rf /tmp/out1 /tmp/out2
MAKEFUN_OUTPUT_DIR=/tmp/out1 node main.ts
MAKEFUN_OUTPUT_DIR=/tmp/out2 node main.ts
diff -r /tmp/out1 /tmp/out2   # deterministic dossier
```

Screenshots: headless Chromium (`--window-size=1280,889`; the headless
viewport is 89px shorter than the window, so the exact 1280×800 plate at
the top was cropped) then palette-quantized to 256 colours without dither
(flat ink colours; raw cover PNG was 280 KB, over the 256 KiB cap).
No compositing or content editing.

## Verification results

- **Smoke test: 56 passed, 0 failed** (10 seeds): determinism, target +
  all gear reachable, clue truthful, gorge/ice gear gating, encounter
  best-answer flips with gear, full expedition won on every seed
  (165–194 turns), pass changed (ice drowned, ford open, 2 wolves),
  death staging + dead-don't-walk, shot staging phases, input mapping.
  Bugs found by the test and fixed: walkTo reporting failure on the
  winning step; wait option over-scored; encounter autopilot resolving
  the menu it meant to photograph; end-staging route collecting the ice
  axe (death re-staged as whiteout storm).
- **Dossier:** two `main.ts` runs byte-identical; `dossier.json`
  375,386 B (< 1.5 MiB); `game/` 88 KB, 10 files; no network references
  in `game/`; all 9 JS modules parse as ES modules.
- **Screenshots:** 4 × 1280×800 PNG, 33–85 KB each (cap 256 KiB).
  Contact-sheet check (cover at 1230px, others at 410px): cover fully
  legible; encounter headline + five option labels + best-tag legible;
  return headline + meltwater column + before/after visible; end
  headline + stamp legible, record rows small but present.

## Known weaknesses (honest)

- Small-shot body text (return bullets, end record rows, cost chips) is
  tiny at 410px; headlines and option labels carry the story, details
  reward a zoom the judge may not do.
- The autopilot always rests at HP ≤ 9, so staged HP/turn counts look
  tidy; a human run is messier. Storm damage is the main attrition —
  creature damage only lands if the player chooses force.
- Whiteout veering can frustrate without the compass (by design, and the
  compass waits one region before), and creature wandering occasionally
  moves the herd off the switchback chokepoint.
- No sound, no touch controls; keyboard only, per brief.
- README has no make.fun badges/license/owner proof — that is the
  parent's repo step, not done here.
