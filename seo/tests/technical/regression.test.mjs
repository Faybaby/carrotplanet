import {test} from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
test('a bad build is rejected without touching the real output',()=>{
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'carrot-seo-'));
  try {
    const bad=path.join(root,'dist');
    fs.cpSync('dist',bad,{recursive:true});
    const edit=(file,fn)=>{
      const p=path.join(bad,file),old=fs.readFileSync(p,'utf8'),changed=fn(old);
      assert.notEqual(old,changed,file);
      fs.writeFileSync(p,changed);
    };
    edit('index.html',html=>html.replace('rel="canonical"','rel="invalid"').replace('href="#guides"','href="/#no-such-anchor"').replace('"@type":"WebSite"','"@type":"Unknown"'));
    edit('category/guides/index.html',html=>html.replace('</main>', `
      <a href="../../index.html?ref=test#guides">home</a>
      <a href="https://carrotplanetguide.com/category/guides/index.html#invalid-fragment">guides</a>
      <a href="https://other.example/index.html">external</a></main>`));
    fs.writeFileSync(path.join(bad,'_redirects'),'/example/* / 301\n');
    edit('read/index.html',html=>html.replace('content="index, follow','content="noindex, follow'));
    edit('robots.txt',s=>s.replace('Allow: /','Disallow: /'));
    edit('sitemap.xml',s=>s.replace('</urlset>','</broken>'));
    edit('search/index.html',s=>s.replace('content="noindex','content="index'));
    edit('guides/carrot-planet-beginner-bunny-terminal/index.html',s=>s.replace(/"acceptedAnswer":\{"@type":"Answer","text":"/,'$&A made up answer '));
    const result=spawnSync(process.execPath,['seo/scripts/audit/static.mjs','--dist',bad,'--out',path.join(root,'report')],{encoding:'utf8'});
    assert.equal(result.status,1,result.stderr);
    const problems=JSON.parse(fs.readFileSync(path.join(root,'report/technical/crawl-audit.json'))).issues;
    assert.deepEqual(problems.filter(i=>i.code==='noncanonical-index-link').map(i=>i.detail),
      ['../../index.html?ref=test#guides','https://carrotplanetguide.com/category/guides/index.html#invalid-fragment']);
    assert.ok(problems.some(i=>i.code==='missing-fragment'&&i.detail.endsWith('#invalid-fragment')));
    for (const word of ['review-redirects','canonical','missing-fragment','missing-node','review-robots-change','invalid-xml','robots-policy','faq-not-in-html'])
      assert.ok(result.stdout.includes(word),word+' '+result.stderr);
  } finally {fs.rmSync(root,{recursive:true,force:true});}
});
