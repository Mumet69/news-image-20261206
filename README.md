# The World in One Day — 6 December 2026

[![make.fun · news-image-20261206](https://make.fun/badge/news-image-20261206.svg)](https://make.fun/bounty/news-image-20261206?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261206)
[![rank](https://make.fun/badge/news-image-20261206/Mumet69/news-image-20261206/rank.svg)](https://make.fun/bounty/news-image-20261206/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261206)
[![reward](https://make.fun/badge/news-image-20261206/Mumet69/news-image-20261206/reward.svg)](https://make.fun/bounty/news-image-20261206?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261206)

A program that draws one newspaper front page summing up Sunday 6 December 2026's world news in twelve stories: the execution of the Fort Hood shooter by firing squad, a tunnel fire in Guangdong killing 26 people, a militant attack on Pakistan's Reko Diq mine killing 8 and taking hostages, Gulf tensions as the Houthis threaten Riyadh and a US F-16 goes down near the Strait of Hormuz, the UK spy chief's count of 600,000 Russian troops killed in Ukraine, Trump naming Mike Waltz press secretary as John Bolton is jailed for six months, leaflets dropped over Havana, a cyber-attack taking Greece's tax portal offline, Bitcoin falling below $41,000, Hezbollah launching a campaign to defend its existence, a Vatican report on abuse in religious orders, and Luigi Mangione's lawyers seeking a 25-year sentence. Every story was verified against real reporting from that day's news cycle before it was drawn.

## Run

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
# writes out/entry.png (1024x1024, deterministic: two runs are byte-identical)
```

## Layout

- `main.ts` — hand-in program (Node 22, standard library only): draws the front page with its own PNG encoder (node:zlib + CRC32) and its own 5×7 bitmap font, and writes `entry.png` to `MAKEFUN_OUTPUT_DIR`. No network, deterministic.
- Masthead "THE WORLD IN ONE DAY" with the date line "SUNDAY 6 DECEMBER 2026" and kicker "TWELVE STORIES FROM AROUND THE WORLD", a lead panel on the Fort Hood execution, a Gulf cluster panel with five bullet developments, and a 5×2 grid of ten further stories, each with a region tag, a short headline, a one-line factual caption, and a small drawn pictogram.

<!-- x8txzvb2 -->
