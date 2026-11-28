# Lossless screenshot compression

[Make.fun bounty](https://make.fun/bounty/png-squeeze-01-run-20261127) · Free entry · 100 USDC total

| Final place | Gross award |
| --- | ---: |
| 1–10 | 4 USDC each |
| 11–20 | 3 USDC each |
| 21–50 | 1 USDC each |

The entry must preserve every RGBA channel, including hidden RGB under transparency. The scorer ranks by compressed size relative to its scale compressor, with a 60-second budget for eight screenshots and byte-identical output across reruns. The submission must beat the fixed-Paeth house baseline to qualify for an award.

## Run

Use Node.js 22.18 or later. Point the input directory at the kit's practice input or another set in the same format.

```sh
MAKEFUN_INPUT_DIR=/path/to/practice/input MAKEFUN_OUTPUT_DIR=./out node main.ts
```

The program screens lossless PNG color types and filter choices with zlib, then tries single-threaded OxiPNG. It accepts the smaller OxiPNG output only if the official decoder accepts its format and every decoded RGBA byte matches. It requires no installation or network access. The make.fun kit's MIT-licensed PNG and scale helpers are in `makefun-codec/`. The WebAssembly codec and loader are from `@jsquash/oxipng@2.3.0` with their licenses in `oxipng/`.

## Experiment results

| Strategy | Official practice score | Local wall time |
| --- | ---: | ---: |
| House fixed Paeth | 420,399 | 1.9 s |
| Color and filter search + Zopfli, five passes | 784,583 | 97.6 s |
| Color and filter search + Zopfli, one pass without block splitting | 764,445 | 47.3 s |
| Color and filter search + contextual row selection + OxiPNG level 3 | 751,903 | 23.6 s |
| Color and filter search + OxiPNG level 5 | 769,784 | 45.9 s |

The selected implementation uses OxiPNG level 5 for its higher score within the time limit. On one independent generator seed it scored 765,737 and preserved all eight screenshots in 35.8 s. These are local results. The public practice leaderboard showed 5,229 listed entrants and a 50th-place score of 801,152 at the planning snapshot. Final standings depend on a separate set.

## Entry decision

No submission. The best in-budget result was 31,368 points below the public practice payout cutoff. The house baseline alone was too low a bar to justify further work at the available payout. There is no official entry rank or award. Confirmed net proceeds are 0 USDC.

A future attempt should first benchmark a faster optimal-parsing Deflate implementation on multiple independent seeds. Further tuning of the current filters has a small expected payoff.
