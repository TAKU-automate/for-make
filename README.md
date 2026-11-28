# Fast line diff

[![make.fun bounty](https://make.fun/badge/diff-speed-01-run-20261126.svg)](https://make.fun/bounty/diff-speed-01-run-20261126)
[![rank](https://make.fun/badge/diff-speed-01-run-20261126/TAKU-automate/for-make/rank.svg)](https://make.fun/bounty/diff-speed-01-run-20261126/leaderboard)
[![reward](https://make.fun/badge/diff-speed-01-run-20261126/TAKU-automate/for-make/reward.svg)](https://make.fun/bounty/diff-speed-01-run-20261126)

A dependency-free implementation of the makefun-diff/1 patch format using a typed-array Myers frontier. The patch preserves the reference implementation's deletion tie-break, three-line context, and missing-final-newline markers.

## Run it

Use Node.js 22.18 or later. Put the kit's `cases.json` in the input directory and create the output directory before running.

```sh
mkdir -p output
MAKEFUN_INPUT_DIR=./input MAKEFUN_OUTPUT_DIR=./output node main.ts
```

The driver writes `output/answers.json` in input order.

The optional 16-bit WebAssembly frontier is compiled from `frontier.wat` with WABT 1.0.39. Rebuild with `wat2wasm frontier.wat -o frontier.wasm`. The committed module runs without a compiler at grading time. Larger frontiers use the JavaScript implementation.
