// SPDX-License-Identifier: MIT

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
// an unreachable diagonal. A negative value records an insertion.
function search(a, b, start, n, m) {
  const trace = [Int32Array.of(1)];
  const origins = [0];
  for (let edits = 1; edits <= n + m; edits++) {
    const previous = trace[edits - 1];
    const previousLow = origins[edits - 1];
    let low = Math.max(-m, -edits);
    low += (low + edits) & 1;
    const high = Math.min(n, edits);
    const row = new Int32Array(((high - low) >> 1) + 1);
    trace.push(row);
    origins.push(low);

    for (let i = 0, k = low; i < row.length; i++, k += 2) {
      const index = (k - 1 - previousLow) >> 1;
      const left = Math.abs(previous[index] | 0);
      const right = Math.abs(previous[index + 1] | 0);
      const deletion = left > 0 && left <= n ? left : -1;
      const insertion = right > 0 && right - 1 - k <= m ? right - 1 : -1;
      if (deletion < 0 && insertion < 0) continue;
      const remove = deletion >= insertion;
      let x = remove ? deletion : insertion;
      let y = x - k;
      while (x < n && y < m && a[x] === b[y]) {
        x++;
        y++;
      }
      row[i] = remove ? x + 1 : -x - 1;
      if (x === n && y === m) return recover(trace, origins, start, x, y);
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
  return search(oldLines, newLines, start, n, m);
}

function recover(trace, origins, start, x, y) {
  const changes = [];
  let pending;
  for (let edits = trace.length - 1; edits > 0; edits--) {
    const k = x - y;
    const remove = trace[edits][(k - origins[edits]) >> 1] > 0;
    const previousK = remove ? k - 1 : k + 1;
    const old = Math.abs(trace[edits - 1][(previousK - origins[edits - 1]) >> 1]) - 1;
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
