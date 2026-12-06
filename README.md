# The World in One Day — 6 December 2026

[![make.fun · news-image-20261206](https://make.fun/badge/news-image-20261206.svg)](https://make.fun/bounty/news-image-20261206?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261206)
[![rank](https://make.fun/badge/news-image-20261206/Mumet69/news-image-20261206/rank.svg)](https://make.fun/bounty/news-image-20261206/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261206)
[![reward](https://make.fun/badge/news-image-20261206/Mumet69/news-image-20261206/reward.svg)](https://make.fun/bounty/news-image-20261206?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261206)

A program that draws one newspaper front page summing up Sunday 6 December 2026's world news in thirty dated stories: the execution of the Fort Hood shooter by firing squad, a tunnel fire in Guangdong killing 26 people, a militant attack on Pakistan's Reko Diq mine killing 8 and taking hostages, Gulf tensions as the Houthis threaten Riyadh and a US F-16 goes down near the Strait of Hormuz, the UK spy chief's count of 600,000 Russian troops killed in Ukraine, Trump naming Mike Waltz press secretary as John Bolton is jailed for six months, and 24 further stories from Havana to Gaza, each carrying an honest date tag for the day it was first reported (6 Dec for the day itself, earlier dates for stories still in that day's news cycle). Every story was verified against real reporting before it was drawn.

## Run

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
# writes out/entry.png (1024x1024, deterministic: two runs are byte-identical)
```

## Layout

- `main.ts` — hand-in program (Node 22, standard library only): draws the front page with its own PNG encoder (node:zlib + CRC32) and its own 5×7 bitmap font, and writes `entry.png` to `MAKEFUN_OUTPUT_DIR`. No network, deterministic.
- Masthead "THE WORLD IN ONE DAY" with the date line "SUNDAY 6 DECEMBER 2026" and kicker "THIRTY STORIES FROM AROUND THE WORLD, EACH ONE DATED", a region-count strip (USA 10, Middle East 7, Europe 5, Asia 3, Latin America 2, Africa 1, Markets 2), a lead panel on the Fort Hood execution, a Gulf cluster panel with five bullet developments, and a 6×4 grid of 24 further stories, each with a region tag, an honest date tag, a short headline, a one-line factual caption, and a small drawn pictogram.

<!-- x8txzvb2 -->
