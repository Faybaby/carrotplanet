import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createReport, targets } from '../../scripts/monitoring/live.mjs';

const origin = 'https://carrotplanetguide.com';
const page = '<title>Guide</title><link rel="canonical" href="' + origin + '/"><meta name="robots" content="index">';
const readLocal = path => path.endsWith('/') ? page : 'same';
const plan = targets();
const healthy = () => plan.map(({url, expectedStatus, expectedLocation}) => ({
  url, status: expectedStatus, location: expectedLocation, body: Buffer.from(readLocal(new URL(url).pathname))
}));

test('monitor includes reviewed routes only and caps requests', () => {
  assert.equal(plan.length, 14);
  const mapping = JSON.parse(readFileSync('seo/mapping/page-mapping.json'));
  const all = targets(mapping);
  const candidates = mapping.filter(p => p.candidate);
  for (const {page} of candidates) assert(all.some(t => t.url === origin + page));
  assert.equal(all.length, candidates.length + 7);
  assert.equal(new Set(all.map(t => t.url)).size, all.length);
  for (const page of ['//example.test/', '/../', '/a/?b', '/%2f/', '/a\\b/', 'https://example.test/'])
    assert.throws(() => targets([{candidate:true, page}]), /candidate path/);
  assert.throws(() => targets(Array.from({length:41}, (_,n) => ({candidate:true, page:'/'+n+'/'}))), /budget/);
});

test('historical aliases, www first hops and destination statuses are separate observations', () => {
  const rows = healthy(), report = () => createReport(plan, rows, readLocal);
  assert.deepEqual(report().summary, {total:14, passed:14, flagged:0});
  const change = (url, fields) => Object.assign(rows.find(r => r.url === url), fields);
  change(origin+'/faq/', {body:page.replace('index','noindex')});
  change(origin+'/disclaimer/', {status:404});
  change('https://www.carrotplanetguide.com/about/', {location:origin+'/'});
  const {samples,summary} = report();
  assert.equal(summary.flagged, 4);
  assert.deepEqual(samples.filter(r => r.problems.length).map(r => r.problems[0]),
    ['review historical home alias: robots', 'status expected 200', 'Location expected '+origin+'/about/', 'review destination status']);
});

test('failed requests, invalid HTML metadata and false 200s remain visible in JSON', () => {
  const rows = healthy();
  rows.find(r => r.status === 404).status = 200;
  rows[0].body = '<script type="application/ld+json">{</script>';
  rows[1].xRobots = 'noindex';
  rows.splice(2,1);
  const result = JSON.parse(JSON.stringify(createReport(plan,rows,readLocal)));
  assert.equal(result.summary.flagged, 4);
  assert.equal(result.samples[2].status, null);
  assert.ok(result.samples.every(r => !('body' in r)));
});
