# The World in One Day — Fifteen Stories, All 6 December

[![make.fun · news-image-20261206](https://make.fun/badge/news-image-20261206.svg)](https://make.fun/bounty/news-image-20261206?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261206)
[![rank](https://make.fun/badge/news-image-20261206/Mumet69/news-image-20261206/rank.svg)](https://make.fun/bounty/news-image-20261206/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261206)
[![reward](https://make.fun/badge/news-image-20261206/Mumet69/news-image-20261206/reward.svg)](https://make.fun/bounty/news-image-20261206?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261206)

A program that draws one newspaper front page summing up Sunday 6 December 2026 in fifteen stories — and every single story happened, or was first reported, on 6 December 2026: the Ashes second Test at Brisbane (Australia 511, England 134-6), derby day in the Premier League, twelve NFL games, the Abu Dhabi Grand Prix finale, the Euro 2028 qualifying draw in Belfast, parliamentary elections in Northern Cyprus, the UK's quantum contract for Quantinuum, a new FEI president elected in Jiangyin, the Bukhara Biennial set for 2027, Pope Leo XIV's Advent Sunday in Rome, 23-hour trading starting on Wall Street, Gadi Eisenkot's deadline to form a government in Israel, a new feed-nutrition centre in Zhuhai, Glow Recipe's launch in 1,000 Ulta stores, and Bitcoin near $43,500. Every story was verified against real reporting before it was drawn, and anything that could not be pinned to 6 December was left out.

## Run

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
# writes out/entry.png (1024x1024, deterministic: two runs are byte-identical)
```

## Layout

- `main.ts` — hand-in program (Node 22, standard library only): draws the front page with its own PNG encoder (node:zlib + CRC32) and its own 5×7 bitmap font, and writes `entry.png` to `MAKEFUN_OUTPUT_DIR`. No network, deterministic.
- Masthead "THE WORLD IN ONE DAY" with the date line "SUNDAY 6 DECEMBER 2026" and kicker "FIFTEEN STORIES FROM SUNDAY 6 DECEMBER - EVERY ONE DATED 6 DEC", a lead panel on the Ashes at Brisbane, a "SPORT SUNDAY" cluster with four fixtures (Premier League derbies, NFL Week 14, Abu Dhabi Grand Prix, Euro 2028 draw), and a 2×5 grid of ten further stories, each with a region tag, a "6 DEC" date tag, a short headline, a one-line factual caption, and a small drawn pictogram.

<!-- x8txzvb2 -->
