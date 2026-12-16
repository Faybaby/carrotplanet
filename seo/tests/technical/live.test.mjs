import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createReport, targets } from '../../scripts/monitoring/live.mjs';

const origin = 'https://carrotplanetguide.com';
const page = '<title>Guide</title><link rel="canonical" href="' + origin + '/"><meta name="robots" content="index">';
const standalone = ['/library/', '/faq/'];
function readLocal(path) {
  if (standalone.includes(path)) {
    const label = path === '/faq/' ? 'Frequently asked questions' : 'Guide library';
    return page.replace('Guide', label).replace(origin + '/', origin + path) +
      '<main><h1>' + label + '</h1><p>Published content</p></main>';
  }
  return path.endsWith('/') ? page : 'same';
}
const plan = targets();
const healthy = () => plan.map(({url, expectedStatus, expectedLocation}) => ({
  url, status: expectedStatus, location: expectedLocation, body: Buffer.from(readLocal(new URL(url).pathname))
}));

test('monitor includes reviewed routes only and caps requests', () => {
  assert.equal(plan.length, 15);
  const mapping = JSON.parse(readFileSync('seo/mapping/page-mapping.json'));
  const all = targets(mapping);
  const candidates = mapping.filter(p => p.candidate);
  for (const {page} of candidates) assert(all.some(t => t.url === origin + page));
  for (const path of standalone) {
    for (const list of [plan, all])
      assert.deepEqual(list.filter(r => r.url === origin + path), [{url:origin+path, expectedStatus:200}]);
  }
  assert.equal(all.length, new Set([...candidates.map(p => p.page), ...standalone]).size + 6);
  assert.equal(new Set(all.map(t => t.url)).size, all.length);
  for (const page of ['//example.test/', '/../', '/a/?b', '/%2f/', '/a\\b/', 'https://example.test/'])
    assert.throws(() => targets([{candidate:true, page}]), /candidate path/);
  assert.throws(() => targets(Array.from({length:41}, (_,n) => ({candidate:true, page:'/'+n+'/'}))), /budget/);
});

test('standalone destinations flag home fallbacks, soft 404s, invalid metadata and missing content', () => {
  for (const path of standalone) {
    const target = plan.find(t => t.url === origin + path);
    const good = readLocal(path);
    const inspect = (body, status = 200) =>
      createReport([target], [{url:target.url, body, status}], readLocal).samples[0].problems;
    assert.deepEqual(inspect(good), []);
    assert.deepEqual(inspect(good.replace('</main>', '<script>runtime()</script></main>')), []);
    assert(inspect(page).includes('expected self canonical'));
    assert(inspect(good.replace(origin + path, origin + '/')).includes('expected self canonical'));
    assert(inspect(good.replace('Published content', 'Page not found')).includes('build differs: mainDigest'));
    assert(inspect(good.split('<main>')[0]).includes('missing static main content'));
    assert(inspect(good.replace('index', 'noindex')).includes('build differs: robots'));
    assert(inspect(good, 404).includes('status expected 200'));
  }
});

test('historical aliases, www first hops and destination statuses are separate observations', () => {
  const rows = healthy(), report = () => createReport(plan, rows, readLocal);
  assert.deepEqual(report().summary, {total:15, passed:15, flagged:0});
  const change = (url, fields) => Object.assign(rows.find(r => r.url === url), fields);
  change(origin+'/disclaimer/', {body:page.replace('index','noindex')});
  assert.deepEqual(report().samples.find(r => r.path === '/disclaimer/').problems, ['review historical home alias: robots']);
  change(origin+'/faq/', {body:readLocal('/faq/').replace('index','noindex')});
  change(origin+'/disclaimer/', {status:404});
  change('https://www.carrotplanetguide.com/about/', {location:origin+'/'});
  const {samples,summary} = report();
  assert.equal(summary.flagged, 4);
  assert.deepEqual(samples.filter(r => r.problems.length).map(r => r.problems[0]),
    ['build differs: robots', 'status expected 200', 'Location expected '+origin+'/about/', 'review destination status']);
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
