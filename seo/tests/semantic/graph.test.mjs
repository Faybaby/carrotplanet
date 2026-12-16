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
  for (const {page} of JSON.parse(read('seo/mapping/page-mapping.json')).filter(r=>r.page==='/'||r.page==='/library/'||r.page.startsWith('/category/'))){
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
  const search = JSON.parse(read('dist/search-index.json'));
  assert.deepEqual(search.filter(r=>r.category==='Directory').map(r=>r.url).sort(), ['/faq/','/library/']);
  assert.equal(nodes.filter(n=>n.tagName==='h1').length,search.filter(r=>r.category!=='Directory').length);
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

test('both directories are canonical, linked, searchable and available in the initial HTML',()=>{
  const home=dom('/').nodes;
  const search=JSON.parse(read('dist/search-index.json'));
  const library=dom('/library/').nodes;
  for (const path of ['/library/','/faq/']) {
    const {nodes}=dom(path);
    assert.equal(attr(nodes.find(n=>attr(n,'rel')==='canonical'),'href'),origin+path);
    assert.match(attr(nodes.find(n=>attr(n,'name')==='robots'),'content'),/^index,/);
    assert.ok(read('dist/sitemap.xml').includes('<loc>'+origin+path+'</loc>'));
    assert.equal(search.filter(r=>r.url===path).length,1);
    assert.ok(walk(home.find(n=>n.tagName==='main')).some(n=>attr(n,'href')===path));
    assert.ok(nodes.some(n=>attr(n,'href')===(path==='/faq/'?'/library/':'/faq/')));
  }
  const cards=library.filter(n=>attr(n,'class')==='guide-card-link');
  assert.deepEqual(cards.map(n=>attr(n,'href')).sort(), search.filter(r=>r.category!=='Directory').map(r=>r.url).sort());
});

test('FAQ rows keep all source passages and use a single published answer per question',()=>{
  const data=JSON.parse(read('seo/knowledge/faq-library.json'));
  const answers=new Map(JSON.parse(read('seo/knowledge/answers.json')).map(a=>[a.id,a.directAnswer]));
  const sources=data.map(q=>({...q, href:q.page+(q.selector.startsWith('#')?q.selector.split(' ')[0]:'#faq-heading')}));
  const rows=dom('/faq/').nodes.filter(n=>n.tagName==='details' && attr(n,'data-hub-item')!==undefined);
  const ids=rows.map(n=>attr(n,'id'));
  assert.ok(ids.length && ids.every(Boolean));
  assert.equal(new Set(ids).size,ids.length);
  const expected=sources.map(s=>s.href).sort();
  const actual=[];
  const byQuestion=new Map();
  const extract=row=>{
    const nodes=walk(row);
    const question=text(nodes.find(n=>n.tagName==='summary'));
    const answer=text(nodes.find(n=>n.tagName==='p'));
    const links=nodes.filter(n=>n.tagName==='a').map(n=>attr(n,'href'));
    return {question,answer,links};
  };
  for (const row of rows) {
    const {question,answer,links}=extract(row);
    const source=sources.find(s=>s.question===question && s.href===links[0]);
    assert.ok(source,question);
    assert.equal(answer,answers.get(source.answerId),question);
    assert.ok(!byQuestion.has(question),question);
    byQuestion.set(question,{answer,href:links[0]});
    actual.push(...links);
  }
  assert.deepEqual(actual.sort(),expected);
  const quick=walk(dom('/').nodes.find(n=>attr(n,'id')==='quick-faq')).filter(n=>n.tagName==='details');
  assert.equal(quick.length,5);
  for (const row of quick) {
    const {question,answer,links}=extract(row);
    assert.deepEqual(byQuestion.get(question),{answer,href:links[0]},question);
  }
});

test('community and release cards link to their reviewed sources without loading embedded players',()=>{
  const sources=JSON.parse(read('src/lib/community.json'));
  const nodes=dom('/').nodes;
  const urls=nodes.filter(n=>n.tagName==='a').map(n=>attr(n,'href'));
  const patterns={
    reviews:/^https:\/\/steamcommunity\.com\/(?:id|profiles)\/[^/]+\/recommended\/5520870\/$/,
    updates:/^https:\/\/store\.steampowered\.com\/news\/app\/5520870\/view\/\d+$/,
    threads:/^https:\/\/steamcommunity\.com\/app\/5520870\/discussions\/\d+\/\d+\/$/,
    videos:/^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/,
  };
  for(const [group,pattern] of Object.entries(patterns)){
    assert.ok(sources[group].length);
    for(const item of sources[group]){
      assert.match(item.url,pattern);
      assert.ok(urls.includes(item.url),item.url);
    }
  }
  for(const v of sources.videos) {
    assert.equal(new URL(v.url).searchParams.get('v'),v.id);
    const path='/images/watch/'+v.id+'.webp';
    assert.ok(nodes.some(n=>attr(n,'src')===path && attr(n,'loading')==='lazy'));
    assert.ok(fs.existsSync('dist'+path));
  }
  assert.ok(!nodes.some(n=>n.tagName==='iframe' && /youtube/.test(attr(n,'src'))));
});
