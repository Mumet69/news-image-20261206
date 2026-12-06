# The World in One Day — 6 December 2026

[![make.fun · news-image-20261206](https://make.fun/badge/news-image-20261206.svg)](https://make.fun/bounty/news-image-20261206?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261206)
[![rank](https://make.fun/badge/news-image-20261206/Mumet69/news-image-20261206/rank.svg)](https://make.fun/bounty/news-image-20261206/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261206)
[![reward](https://make.fun/badge/news-image-20261206/Mumet69/news-image-20261206/reward.svg)](https://make.fun/bounty/news-image-20261206?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261206)

A program that draws one newspaper front page summing up Sunday 6 December 2026's world news: the execution of the Fort Hood shooter by firing squad, a tunnel fire in Guangdong killing 26 people, a militant attack on Pakistan's Reko Diq mine killing 8 and taking hostages, Gulf tensions as the Houthis threaten Riyadh and a US F-16 goes down near the Strait of Hormuz, the UK spy chief's count of 600,000 Russian troops killed in Ukraine, and Trump naming Mike Waltz press secretary as John Bolton is jailed for six months. Every story was verified against real reporting from that day before it was drawn.

## Run

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
# writes out/entry.png (1024x1024, deterministic: two runs are byte-identical)
```

## Layout

- `main.ts` — hand-in program (Node 22, standard library only): draws the front page with its own PNG encoder (node:zlib + CRC32) and its own 5×7 bitmap font, and writes `entry.png` to `MAKEFUN_OUTPUT_DIR`. No network, deterministic.

<!-- x8txzvb2 -->
