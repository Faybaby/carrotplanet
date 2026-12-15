import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { compareBuilds } from './parity.mjs';

const search = (input, label = input) =>
  `<div data-search><label for="search-${label}">Search</label><input id="search-${input}" type="search" data-search-input></div>`;
function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'carrot-parity-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const before = join(root, 'before'), after = join(root, 'after');
  for (const dir of [before, after]) mkdirSync(join(dir, 'assets'), { recursive: true });
  return { before, after, compare: () => compareBuilds(before, after) };
}

test('parity ignores only matched, unique SearchBox instance IDs', t => {
  const {before, after, compare} = fixture(t);
  writeFileSync(join(before, 'index.html'), search('abcdef') + search('123456'));
  const file = join(after, 'index.html');
  writeFileSync(file, search('a4g9x2') + search('xyz890'));
  assert.equal(compare(), 1);
  for (const invalid of [search('abc123', 'def456') + search('def456', 'abc123'),
    search('abc123') + search('abc123'), search('abc123') + '<p id="search-abc123"></p>']) {
    writeFileSync(file, invalid);
    assert.throws(compare, /invalid or duplicate SearchBox/);
  }
});

test('parity detects other HTML bytes, including lookalike IDs and script text', t => {
  const {before, after, compare} = fixture(t);
  for (const text of ['<a id="search-abc123">A</a>', '<script>var id="search-abc123"</script>', '<!--abc123-->', ' abc123 ']) {
    writeFileSync(join(before, 'index.html'), search('aaaaaa') + text);
    writeFileSync(join(after, 'index.html'), search('bbbbbb') + text.replace('abc123', 'def456'));
    assert.throws(compare, /changed: index.html/);
  }
});

test('parity rejects self-comparison and empty references, detects file set and binary changes', t => {
  const {before, after, compare} = fixture(t);
  assert.throws(() => compareBuilds(before, join(before, 'assets', '..')), /distinct/);
  assert.throws(compare, /empty build/);
  for (const dir of [before, after]) writeFileSync(join(dir, 'index.html'), '<h1>Carrot</h1>');
  writeFileSync(join(before, 'assets', 'hero.png'), Buffer.from([0, 255]));
  writeFileSync(join(after, 'assets', 'hero.png'), Buffer.from([0, 254]));
  assert.throws(compare, /changed: assets.*hero.png/);
  writeFileSync(join(before, 'sitemap.xml'), 'old');
  writeFileSync(join(after, '_redirects'), 'new');
  assert.throws(compare, /added: _redirects[\s\S]*removed: sitemap.xml/);
});
