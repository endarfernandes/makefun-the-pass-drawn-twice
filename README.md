# THE PASS, DRAWN TWICE

[![make.fun bounty](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/endarfernandes/makefun-the-pass-drawn-twice/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/endarfernandes/makefun-the-pass-drawn-twice/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)


An ASCII roguelike atlas for **"When the Mountain Calls: The ASCII Roguelike"**.

You are Sella, chart-runner of the Ninth Bell pass. Each seed deals one
commission — recover the Brass Meridian, break the Whiteout Curse, or drive
out the Toll-Beast — waiting in region 8 or 9 of a nine-region pass drawn as
a 3×3 atlas sheet. A true clue inked in region 1 names the commission, the
region, and the gear to carry.

The pass answers the gear you bring. Four pieces of gear each gate one
danger and reprice every ordinary encounter: the **goat-bell** leads
toll-goats aside for free, the **ice axe** makes the Frozen Tarn safe and
forcing past beasts cheap, the **signal kite** crosses Windknot Gorge
anywhere, and the **brass compass** holds true north in the Whiteout Flats.
Every ordinary meeting — goats, a bridge fox, a salt-marmot, meltwater
wolves — offers five answers priced live in HP, salt, and turns, with the
best answer for your gear tagged. Change the gear and a different answer
wins.

Finish the commission and the pass changes behind you: the tarn thaws, the
ice road drowns, a ford opens at the south shore, wolves come down to the
pines. Your chart is wrong. Draw it again, coming home — or die, and the
expedition record names the cause and the outcome.

## Play

```sh
node serve.ts            # http://localhost:8080
# ?seed=7 picks a pass; ?shot=cover|encounter|return|end stages a screenshot
```

Arrows / WASD / vim keys walk a turn · `.` wait · `R` rest · `1`–`5` answer
encounters · Enter begins / charts a new seed.

## Verify

```sh
node test/smoke.mjs      # 56 checks over 10 seeds, real engine, no DOM
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # writes out/dossier.json
```

All glyphs are drawn in code — ASCII only, no external art, no network.
