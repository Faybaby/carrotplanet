// Strict comparison for maintenance-only changes. Never serialize the DOM:
// a serializer could silently hide changed whitespace, attributes or comments.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'parse5';

function filesIn(root, dir = '') {
  const files = [];
  for (const entry of readdirSync(join(root, dir), { withFileTypes: true })) {
    const name = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...filesIn(root, name));
    else if (entry.isFile()) files.push(name);
    else throw new Error('Unsupported output entry: ' + name);
  }
  return files;
}

const attr = (node, key) => node.attrs?.find(a => a.name === key)?.value;
function normalizeSearch(bytes, file) {
  const html = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
  const ids = new Map(), boxes = [], edits = [];
  function visit(node) {
    const id = attr(node, 'id');
    if (id) ids.set(id, (ids.get(id) ?? 0) + 1);
    if (node.tagName === 'div' && attr(node, 'data-search') !== undefined) boxes.push(node);
    node.childNodes?.forEach(visit);
  }
  visit(parse(html, { sourceCodeLocationInfo: true }));

  // SearchBox.astro generates a fresh base-36 suffix per component. Only
  // replace the two suffixes in a valid, unambiguous label/input pair.
  for (const [index, box] of boxes.entries()) {
    const labels = box.childNodes.filter(n => n.tagName === 'label');
    const inputs = box.childNodes.filter(n => n.tagName === 'input' && attr(n, 'data-search-input') !== undefined);
    const id = inputs.length === 1 && attr(inputs[0], 'id');
    assert(id && attr(inputs[0], 'type') === 'search' && /^search-[a-z0-9]{1,6}$/.test(id) &&
      ids.get(id) === 1 && labels.length === 1 && attr(labels[0], 'for') === id,
      file + ': invalid or duplicate SearchBox id/for pair #' + (index + 1));
    for (const [node, key] of [[labels[0], 'for'], [inputs[0], 'id']]) {
      const { startOffset, endOffset } = node.sourceCodeLocation.attrs[key];
      const offset = html.slice(startOffset, endOffset).indexOf(id);
      assert(offset >= 0, file + ': unexpected SearchBox attribute encoding');
      edits.push({ start: startOffset + offset, length: id.length, index });
    }
  }
  let normalized = html;
  for (const {start, length, index} of edits.sort((a, b) => b.start - a.start)) {
    normalized = normalized.slice(0, start) + 'search-INSTANCE-' + index + normalized.slice(start + length);
  }
  return normalized;
}

export function compareBuilds(baseline, current = 'dist') {
  assert(baseline && current, 'Usage: node seo/tests/regression/parity.mjs <reference-dist> [candidate-dist]');
  const before = realpathSync(baseline), after = realpathSync(current);
  assert.notEqual(before, after, 'Pass two distinct build directories');
  const reference = new Set(filesIn(before)), candidate = new Set(filesIn(after));
  assert(reference.has('index.html'), 'Missing reference index.html or empty build');
  const differences = [];
  for (const name of reference) {
    if (!candidate.has(name)) {
      differences.push('removed: ' + name);
      continue;
    }
    const a = readFileSync(join(before, name)), b = readFileSync(join(after, name));
    const same = name.endsWith('.html')
      ? normalizeSearch(a, join(before, name)) === normalizeSearch(b, join(after, name))
      : a.equals(b);
    if (!same) differences.push('changed: ' + name);
  }
  for (const name of candidate) if (!reference.has(name)) differences.push('added: ' + name);
  if (differences.length) throw new Error('Build output differs:\n' + differences.sort().join('\n'));
  return reference.size;
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const count = compareBuilds(process.argv[2], process.argv[3]);
  console.log('Matched ' + count + ' outputs after normalizing SearchBox instance IDs only.');
}
