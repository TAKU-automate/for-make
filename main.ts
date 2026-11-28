import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync, constants } from 'node:zlib';
import { initSync, optimise } from './oxipng/codec.mjs';
import { decodePng } from './makefun-codec/png.mjs';
import { filtered, formsOf, pngOfForm } from './makefun-codec/scale.mjs';

initSync(readFileSync(new URL('./oxipng/codec.wasm', import.meta.url)));
const input = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const output = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function squeeze(bytes: Buffer) {
  const image = decodePng(bytes);
  if (!image.ok) throw new Error(image.why);
  const { rgba, width, height } = image;
  let best = bytes;
  let bestRaw;
  let bestForm;
  for (const form of formsOf(rgba)) {
    const filters = form.colourType === 3
      ? new Set([...form.filters, 2, 'pairs']) : new Set([...form.filters, 3]);
    for (const choice of filters) {
      const raw = filtered(form.samples, width, height, form.bpp, choice);
      const ordinary = deflateSync(raw, { level: 8, memLevel: 9 });
      const candidate = pngOfForm(width, height, form, ordinary);
      if (candidate.length < best.length) {
        best = candidate;
        bestRaw = raw;
        bestForm = form;
      }
    }
  }
  if (bestRaw) {
    for (const [level, strategy] of [[9, constants.Z_DEFAULT_STRATEGY], [9, constants.Z_FILTERED], [9, constants.Z_RLE]]) {
      const png = pngOfForm(width, height, bestForm, deflateSync(bestRaw, { level, strategy, memLevel: 8 }));
      if (png.length < best.length) best = png;
    }
    const png = optimise(best, 5, false, false);
    if (png.length < best.length) {
      const decoded = decodePng(png);
      if (decoded.ok && decoded.width === width && decoded.height === height && Buffer.from(decoded.rgba).equals(rgba)) best = png;
    }
  }
  return best;
}

for (const id of readdirSync(input).sort()) {
  const png = squeeze(readFileSync(join(input, id, 'image.png')));
  mkdirSync(join(output, id), { recursive: true });
  writeFileSync(join(output, id, 'image.png'), png);
}
