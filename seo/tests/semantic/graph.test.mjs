import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {parse} from 'parse5';
import {load} from 'js-yaml';
const read = f=>fs.readFileSync(f,'utf8');
const attr = (n,k)=>n.attrs?.find(a=>a.name===k)?.value;
const walk = n=>[n,...(n.childNodes??[]).flatMap(walk)];
const text = n=>walk(n).filter(x=>x.nodeName==='#text').map(x=>x.value).join('').trim();
const site = JSON.parse(read('site.config.json'));
const origin = 'https://'+site.domain;
function dom(path){
  const nodes=walk(parse(read('dist'+path+'index.html')));
  const graph=JSON.parse(nodes.find(n=>attr(n,'type')==='application/ld+json').childNodes[0].value)['@graph'];
  return {nodes, get:t=>graph.find(n=>n['@type']===t)};
}
test('each list matches the visible card names, URLs and order exactly',()=>{
  for (const {page} of JSON.parse(read('seo/mapping/page-mapping.json')).filter(r=>r.page==='/'||r.page.startsWith('/category/'))){
    const {nodes,get}=dom(page);
    const cards=nodes.filter(n=>n.tagName==='a' && attr(n,'class')?.split(' ').includes('guide-card-link')).map(n=>{
      const a=n;
      assert.equal(n.parentNode.tagName,page.startsWith('/category/')?'h2':'h3');
      return {url:new URL(attr(a,'href'),origin+page).href,name:text(a)};
    });
    assert.ok(cards.length);
    const targets=get('ItemList').itemListElement.map(({url,name})=>({url,name}));
    assert.deepEqual(targets,cards,page);
    assert.equal(new Set(targets.map(t=>t.url)).size,targets.length);
  }
});
test('the interactive checklist refers to the game, the correct guide and its publisher',()=>{
  const page='/tools/upgrade-machine-unlock-checklist/';
  const home=dom('/');
  const game=home.get('VideoGame');
  const {nodes,get}=dom(page);
  const app=get('WebApplication');
  assert.equal(game.name,site.gameName);
  assert.equal(game.identifier.value,site.steamAppId);
  assert.equal(home.get('WebApplication'),undefined);
  assert.equal(app.about['@id'],game['@id']);
  assert.equal(app.publisher['@id'],get('Organization')['@id']);
  assert.equal(app.isPartOf['@id'],get('WebPage')['@id']);
  assert.equal(app.url,origin+page+'#tool');
  const tool=walk(nodes.find(n=>attr(n,'id')==='tool'));
  assert.equal(app.name,text(tool.find(n=>attr(n,'id')==='tool-heading')));
  for (const feature of app.featureList) assert.ok(tool.some(n=>text(n)===feature),feature);
});
test('continuous reading remains independently eligible, with its own canonical',()=>{
  const {nodes}=dom('/read/');
  assert.equal(attr(nodes.find(n=>attr(n,'rel')==='canonical'),'href'),origin+'/read/');
  assert.match(attr(nodes.find(n=>attr(n,'name')==='robots'),'content'),/^index,/);
  assert.ok(read('dist/sitemap.xml').includes('<loc>'+origin+'/read/</loc>'));
  assert.equal(nodes.filter(n=>n.tagName==='h1').length,JSON.parse(read('dist/search-index.json')).length);
});
test('only explicit first publication dates appear in HTML, JSON-LD and the feed',()=>{
  const faqs=JSON.parse(read('seo/knowledge/faq-library.json'));
  const items=read('dist/feed.xml').match(/<item>[\s\S]*?<\/item>/g);
  for(const file of fs.readdirSync('content').filter(f=>f.endsWith('.md'))){
    const fm=load(read('content/'+file).split(/^---\s*$/m)[1]); if(fm.draft) continue;
    const {nodes,get}=dom(fm.slug);
    const article=get('Article');
    const published=fm.published_at instanceof Date?fm.published_at.toISOString().slice(0,10):fm.published_at?.slice(0,10);
    const item=items.find(s=>s.includes('<guid>'+origin+fm.slug+'</guid>'));
    assert.ok(item,fm.slug);
    assert.equal(item.match(/<pubDate>([^<]*)<\/pubDate>/)?.[1],published?new Date(published).toUTCString():undefined);
    assert.equal(article.datePublished,published);
    assert.equal(get('WebPage').datePublished,published);
    assert.equal(attr(nodes.find(n=>attr(n,'property')==='article:published_time')??{},'content'),published);
    assert.equal(get('WebPage').dateModified,article.dateModified);
    assert.equal(get('FAQPage')?.mainEntity.length??0,faqs.filter(f=>f.page===fm.slug).length);
  }
});
