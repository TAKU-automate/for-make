// SPDX-License-Identifier: MIT
import { readFileSync } from 'node:fs';

let frontierModule;
function searchWasm(a, b, start, n, m, maxEdits, oldOnly, newOnly) {
  frontierModule ??= new WebAssembly.Module(readFileSync(new URL('./frontier.wasm', import.meta.url)));
  const { memory, row } = new WebAssembly.Instance(frontierModule).exports;
  // The kernel reports the first and last surviving diagonals in two i32s.
  const boundsSize = 8;
  const oldCounts = boundsSize + Math.ceil((n + m) / 2) * 4;
  const newCounts = oldCounts + (n + 1) * 4;
  const inputSize = newCounts + (m + 1) * 4;
  function reserve(end) {
    const missingPages = Math.ceil((end - memory.buffer.byteLength) / 65536);
    if (missingPages > 0) memory.grow(missingPages);
  }
  reserve(inputSize + 6);
  const input = new Uint16Array(memory.buffer, boundsSize, n + m);
  input.set(a);
  input.set(b, n);
  new Uint32Array(memory.buffer, oldCounts, n + 1).set(oldOnly);
  new Uint32Array(memory.buffer, newCounts, m + 1).set(newOnly);
  new Uint16Array(memory.buffer, inputSize, 3)[1] = 1;
  const offsets = [inputSize];
  const lengths = [3];
  const origins = [0];
  let offset = inputSize + 6;
  const target = n - m;
  let firstActive = 0;
  let lastActive = 0;
  let bounds = new Int32Array(memory.buffer, 0, 2);

  for (let edits = 1; edits <= maxEdits; edits++) {
    const remaining = maxEdits - edits;
    // Any reachable diagonal is one step from a surviving predecessor.
    // The remaining edits also limit how far it can be from the target.
    let low = Math.max(-m, firstActive - 1, target - remaining);
    low += (low + edits) & 1;
    const high = Math.min(n, lastActive + 1, target + remaining);
    const width = ((high - low) >> 1) + 1;
    const length = width + 2;
    reserve(offset + length * 2);
    offsets.push(offset);
    lengths.push(length);
    origins.push(low);
    if (row(boundsSize, boundsSize + n * 2, n, m, offsets[edits - 1], offset, low, origins[edits - 1], width, oldCounts, newCounts, remaining)) {
      const trace = offsets.map((position, i) => new Uint16Array(memory.buffer, position, lengths[i]));
      return recover(trace, origins, start, n, m);
    }
    // Growing linear memory invalidates existing typed-array views.
    if (bounds.byteLength === 0) bounds = new Int32Array(memory.buffer, 0, 2);
    firstActive = bounds[0];
    lastActive = bounds[1];
    offset += length * 2;
  }
  throw new Error('Edit search did not reach both ends');
}

function lines(text) {
  const result = [];
  let start = 0;
  for (let end = text.indexOf('\n'); end !== -1; end = text.indexOf('\n', start)) {
    result.push(text.slice(start, end + 1));
    start = end + 1;
  }
  if (start < text.length) result.push(text.slice(start));
  return result;
}

// Each frontier value encodes the old endpoint plus one, so zero represents
// an unreachable diagonal. Backtracking repeats the same tie-break.
function search(a, b, start, n, m) {
  const Row = n < 65535 ? Uint16Array : Uint32Array;
  // One unreachable sentinel at either end lets the edge diagonals use
  // the same predecessor reads as the interior.
  const trace = [Row.of(0, 1, 0)];
  const origins = [0];
  for (let edits = 1; edits <= n + m; edits++) {
    const previous = trace[edits - 1];
    const previousLow = origins[edits - 1];
    let low = Math.max(-m, -edits);
    low += (low + edits) & 1;
    const high = Math.min(n, edits);
    const row = new Row(((high - low) >> 1) + 3);
    trace.push(row);
    origins.push(low);

    for (let i = 1, k = low; i < row.length - 1; i++, k += 2) {
      const index = ((k - 1 - previousLow) >> 1) + 1;
      let x = chooseEndpoint(previous[index], previous[index + 1], k, n, m);
      if (x < 0) continue;
      let y = x - k;
      while (x < n && y < m && a[x] === b[y]) {
        x++;
        y++;
      }
      row[i] = x + 1;
      if (x === n && y === m) return recover(trace, origins, start, n, m);
    }
  }
  throw new Error('Edit search did not reach both ends');
}

// Intern only the changed middle. Integer equality keeps string comparisons
// out of the frontier and lets disjoint inputs skip the search entirely.
function middleChanges(a, b, start, n, m) {
  const ids = new Map();
  const oldLines = new Int32Array(n);
  const newLines = new Int32Array(m);
  for (let i = 0; i < n; i++) {
    const line = a[start + i];
    let id = ids.get(line);
    if (id === undefined) {
      id = ids.size + 1;
      ids.set(line, id);
    }
    oldLines[i] = id;
  }
  let hasMatch = false;
  for (let i = 0; i < m; i++) {
    const id = ids.get(b[start + i]);
    if (id !== undefined) {
      newLines[i] = id;
      hasMatch = true;
    }
  }
  if (!hasMatch) return [{ old: start, next: start, dels: n, ins: m }];
  const frequencies = new Uint32Array(ids.size + 1);
  for (const line of newLines) frequencies[line]++;
  if (n >= 65535) return search(oldLines, newLines, start, n, m);
  const matched = orderedMatchBound(oldLines, newLines, frequencies);
  const maxEdits = n + m - 2 * matched;
  // Bound both coordinates and the size of the contiguous Wasm trace.
  if (2 * (n + m) * (maxEdits + 3) >= 0x70000000) {
    return search(oldLines, newLines, start, n, m);
  }
  const oldOnly = remainingUnmatched(oldLines, (line) => frequencies[line] === 0);
  const newOnly = remainingUnmatched(newLines, (line) => line === 0);
  return searchWasm(oldLines, newLines, start, n, m, maxEdits, oldOnly, newOnly);
}

// Hunt–Szymanski's match-position LIS supplies an upper bound on edit
// distance. Ignore very frequent lines to cap work on repetitive inputs.
function remainingUnmatched(lines, missing) {
  const counts = new Uint32Array(lines.length + 1);
  for (let i = lines.length - 1; i >= 0; i--) {
    counts[i] = counts[i + 1] + Number(missing(lines[i]));
  }
  return counts;
}

function orderedMatchBound(oldLines, newLines, frequencies) {
  const next = new Int32Array(newLines.length);
  const heads = new Int32Array(frequencies.length);
  heads.fill(-1);
  for (let i = 0; i < newLines.length; i++) {
    const line = newLines[i];
    next[i] = heads[line];
    heads[line] = i;
  }

  const tails = new Int32Array(Math.min(oldLines.length, newLines.length));
  const nodes = new Int32Array(tails.length);
  const oldPositions = [];
  const newPositions = [];
  const links = [];
  let matches = 0;
  for (let x = 0; x < oldLines.length; x++) {
    const line = oldLines[x];
    if (frequencies[line] > 8) continue;
    // Descending positions prevent reusing the same old line.
    for (let i = heads[line]; i !== -1; i = next[i]) {
      let slot = matches;
      if (matches > 0 && i <= tails[matches - 1]) {
        let low = 0;
        let high = matches - 1;
        while (low < high) {
          const mid = (low + high) >>> 1;
          if (tails[mid] < i) low = mid + 1;
          else high = mid;
        }
        slot = low;
        if (i === tails[slot]) continue;
      } else {
        matches++;
      }
      tails[slot] = i;
      links.push(slot === 0 ? -1 : nodes[slot - 1]);
      nodes[slot] = oldPositions.length;
      oldPositions.push(x);
      newPositions.push(i);
    }
  }
  if (matches === 0) return 0;
  // Supplement the ordered anchors with additional feasible matches inside
  // each gap. The anchor choices bound the search and never enter the patch.
  let endA = oldLines.length;
  let endB = newLines.length;
  for (let node = nodes[matches - 1]; node !== -1; node = links[node]) {
    const x = oldPositions[node];
    const y = newPositions[node];
    matches += gapMatches(oldLines, newLines, x + 1, y + 1, endA, endB);
    endA = x;
    endB = y;
  }
  return matches + gapMatches(oldLines, newLines, 0, 0, endA, endB);
}

function gapMatches(a, b, x, y, endA, endB) {
  let matched = 0;
  while (x < endA && y < endB && a[x] === b[y]) {
    matched++;
    x++;
    y++;
  }
  while (x < endA && y < endB && a[endA - 1] === b[endB - 1]) {
    matched++;
    endA--;
    endB--;
  }
  const width = endB - y;
  if (width === 0 || x === endA || width * (endA - x) > 256) return matched;
  const previous = new Uint16Array(width + 1);
  for (; x < endA; x++) {
    let diagonal = 0;
    for (let j = 0; j < width; j++) {
      const up = previous[j + 1];
      previous[j + 1] = a[x] === b[y + j] ? diagonal + 1 : Math.max(up, previous[j]);
      diagonal = up;
    }
  }
  return matched + previous[width];
}

// Endpoints store x + 1. A deletion consumes one old line, so its
// candidate is left; an insertion preserves the old position right - 1.
function chooseEndpoint(left, right, diagonal, oldLength, newLength) {
  const deletion = left > 0 && left <= oldLength;
  if (deletion && left >= right - 1) return left;
  const insertion = right - 1;
  if (insertion >= 0 && insertion - diagonal <= newLength) return insertion;
  return deletion ? left : -1;
}

function recover(trace, origins, start, n, m) {
  let x = n;
  let y = m;
  const changes = [];
  let pending;
  for (let edits = trace.length - 1; edits > 0; edits--) {
    const k = x - y;
    const previous = trace[edits - 1];
    const index = ((k - 1 - origins[edits - 1]) >> 1) + 1;
    const left = previous[index];
    const right = previous[index + 1];
    const remove = left !== 0 && chooseEndpoint(left, right, k, n, m) === left;
    const previousK = remove ? k - 1 : k + 1;
    const old = (remove ? left : right) - 1;
    const next = old - previousK;
    if (!pending || x !== old + Number(remove)) {
      pending = { old: 0, next: 0, dels: 0, ins: 0 };
      changes.push(pending);
    }
    pending.old = start + old;
    pending.next = start + next;
    if (remove) pending.dels++;
    else pending.ins++;
    x = old;
    y = next;
  }
  return changes.reverse();
}

function writePatch(a, b, changes) {
  let deleted = 0;
  let inserted = 0;
  let hunks = 0;
  let body = '';
  for (let first = 0; first < changes.length;) {
    let end = first + 1;
    while (end < changes.length) {
      const previous = changes[end - 1];
      if (changes[end].old - previous.old - previous.dels > 6) break;
      end++;
    }
    const initial = changes[first];
    const last = changes[end - 1];
    const oldStart = Math.max(0, initial.old - 3);
    const newStart = initial.next - (initial.old - oldStart);
    const after = Math.min(3, a.length - last.old - last.dels);
    const oldEnd = last.old + last.dels + after;
    const newEnd = last.next + last.ins + after;

    hunks++;
    body += `@ ${oldStart + 1} ${oldEnd - oldStart} ${newStart + 1} ${newEnd - newStart}\n`;
    let old = oldStart;
    for (let i = first; i < end; i++) {
      const change = changes[i];
      for (; old < change.old; old++) body += patchLine('=', a[old]);
      const deleteEnd = old + change.dels;
      for (; old < deleteEnd; old++) body += patchLine('-', a[old]);
      const insertEnd = change.next + change.ins;
      for (let j = change.next; j < insertEnd; j++) body += patchLine('+', b[j]);
      deleted += change.dels;
      inserted += change.ins;
    }
    for (; old < oldEnd; old++) body += patchLine('=', a[old]);
    first = end;
  }
  return `makefun-diff/1 old=${a.length} new=${b.length} hunks=${hunks} deleted=${deleted} inserted=${inserted}\n${body}`;
}

function patchLine(prefix, line) {
  return prefix + line + (line.charCodeAt(line.length - 1) === 10 ? '' : '\n%\n');
}

export function run(input) {
  if (typeof input?.old !== 'string' || typeof input?.new !== 'string') {
    throw new TypeError('The input must contain old and new strings');
  }
  const a = lines(input.old);
  const b = lines(input.new);
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start++;
  let endA = a.length;
  let endB = b.length;
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA--;
    endB--;
  }
  const n = endA - start;
  const m = endB - start;
  const changes = n && m ? middleChanges(a, b, start, n, m)
    : n || m ? [{ old: start, next: start, dels: n, ins: m }] : [];
  return writePatch(a, b, changes);
}
