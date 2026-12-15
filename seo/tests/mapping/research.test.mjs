import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = name => JSON.parse(readFileSync('seo/' + name, 'utf8'));
const folder = 'research/competitor-analysis/';

test('competitor evidence stays traceable to probes, pages and recorded organic rows', () => {
  const notes = read(folder + 'observations.json');
  const data = read(folder + notes.sourceFile);
  const queries = new Map(read('knowledge/queries.json').map(q => [q.id, q]));
  const samples = new Map(data.samples.map(s => [s.id, s]));
  const sources = new Map(data.discovery.map(s => [s.id, s.urls]));
  assert.equal(notes.observedDate, data.observedDate);
  assert.ok(samples.size && samples.size === data.samples.length);
  assert.equal(notes.findings.length, samples.size);
  assert.deepEqual(new Set(notes.findings.map(f => f.sampleId)), new Set(samples.keys()));
  for (const sample of samples.values()) {
    assert(!sources.has(sample.id));
    const positions = new Set();
    for (const row of sample.organic) {
      assert(Number.isInteger(row.position) && row.position > 0 && row.position <= data.depth);
      assert(!positions.has(row.position));
      positions.add(row.position);
      assert.equal(new URL(row.url).hostname, row.domain);
    }
    sources.set(sample.id, sample.organic.map(row => row.url));
  }
  for (const finding of notes.findings) {
    const sample = samples.get(finding.sampleId);
    assert.equal(finding.queryId, sample.queryId);
    const q = queries.get(sample.queryId);
    assert(q, sample.queryId);
    for (const key of ['page','componentId','answerId']) assert.equal(finding[key], q[key]);
    const matched = sample.organic.filter(x => x.domain === notes.subject).map(({position,url}) => ({position,url}));
    assert.deepEqual(finding.siteResults, matched);
    assert(finding.evidence.length);
    for (const ref of finding.evidence) assert(sources.get(ref.sampleId)?.includes(ref.url), ref.url);
  }
});

test('archived live totals include every flagged observation without treating it as a build failure', () => {
  const {samples, summary} = read('technical/live-audit.json');
  assert.equal(new Set(samples.map(s => s.url)).size, samples.length);
  for (const s of samples) {
    assert(Number.isFinite(Date.parse(s.at)));
    if (s.status !== null) assert.match(s.sha256, /^[a-f0-9]{64}$/);
    if (s.status !== s.expectedStatus || (s.expectedLocation && s.location !== s.expectedLocation))
      assert(s.problems.length > 0, s.url);
  }
  const total = samples.length, flagged = samples.filter(s => s.problems.length).length;
  assert.deepEqual(summary, {total, passed:total - flagged, flagged});
});
