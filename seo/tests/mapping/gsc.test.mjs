// Synthetic records only. Raw observations never belong in the repo.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {readFileSync} from 'node:fs';
import {analyze,loadExport} from '../../scripts/reporting/gsc.mjs';
const host='carrotplanetguide.com', siteUrl='https://'+host+'/';
const common={siteUrl,startDate:'2026-01-01',endDate:'2026-01-31',dimensions:['query','page']};
const row=(query,slug='',impressions=10,position=2)=>({keys:[query,siteUrl+slug],impressions,clicks:1,position});
test('query groups use query text, distinct from landing URLs',()=>{
  const r=analyze({...common,rows:[row('co-op demo','read/'),row('bunnybot coop','',30,6)]});
  assert.equal(r.queryGroups.coop.summary.averagePosition,5);
  assert.equal(r.queryGroups.bunnybots.summary.rows,1);
  assert.equal(r.queryGroups.wiki.summary,null);
  assert.equal(r.readingLanding.queries[0].query,'co-op demo');
  assert.equal(r.visibleRows.ctr,0.05);
});
test('correct, different and multiple landing pages are distinguished',()=>{
  const candidate=JSON.parse(readFileSync('seo/knowledge/queries.json')).find(q=>q.page?.startsWith('/guides/'));
  const assess=pages=>analyze({...common,dimensions:['page','query'],rows:pages.map(p=>({
    ...row(candidate.query),keys:[siteUrl+p,candidate.query.toUpperCase()]}))}).candidateComparison.find(q=>q.id===candidate.id);
  const expected=candidate.page.slice(1);
  assert.equal(assess([]).status,'not_observed_in_export');
  assert.equal(assess([expected]).status,'expected_landing');
  assert.equal(assess(['read/']).status,'different_landing');
  assert.equal(assess([expected,'read/']).status,'multiple_landings');
});
test('page-only reports preserve old, www and file URL variants without inferred queries',()=>{
  const entries=[siteUrl+'read/',siteUrl+'index.html',siteUrl+'legacy-example/','https://www.'+host+'/about/',siteUrl+'?example=1'];
  const report=analyze({...common,siteUrl:'sc-domain:'+host,dimensions:['page'],
    rows:entries.map(page=>({keys:[page],clicks:1,impressions:3}))});
  assert.deepEqual(report.pages.map(p=>p.page),entries);
  assert.equal(report.pages[0].position,null);
  assert.deepEqual(report.pages.map(p=>p.reasons),[[],['index-file-alias'],['unmapped-path'],['other-origin'],['query-or-fragment']]);
  assert.equal(report.queryGroups,undefined);
});
test('reject invalid observations, repeated rows, foreign properties and files within repository',()=>{
  const r=row('synthetic');
  for (const invalid of [{siteUrl:'https://other.invalid/'},{startDate:'2026-02-29'}, {endDate:'2025-12-30'}, {dimensions:['query']},
    {rows:[r,r]}, {rows:[{...r,keys:['synthetic','https://carrotplanetguide.com.invalid/']}]},
    {rows:[{...r,ctr:0.9}]},{rows:[{...r,position:null}]},{rows:[{...r,clicks:-1}]}])
    assert.throws(()=>analyze({...common,rows:[r],...invalid}));
  assert.throws(()=>loadExport(fileURLToPath(import.meta.url)),/outside/);
});
