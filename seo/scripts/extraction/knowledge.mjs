// Run after the Astro build. Nothing here is shipped to the browser.
// The phrases below are editorial hypotheses. They never stand in for GSC data.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { parse } from 'parse5';
import { load } from 'js-yaml';

const read = path => fs.readFileSync(path, 'utf8');
const cfg = JSON.parse(read('site.config.json'));
const dataset = 'profiles/carrot-planet-mixed/data.json';
const data = JSON.parse(read(dataset));
assert.deepEqual(JSON.parse(read('data.json')),data,'Sync the active checklist with its profile');
assert.equal(data.steamAppId, cfg.steamAppId);
assert.equal(data.game,cfg.gameName);
const origin = 'https://' + cfg.domain;
const hash = value => createHash('sha256').update(value).digest('hex');
const norm = value => value.normalize('NFKC').toLowerCase().replace(/&/g, ' and ').replace(/[^\p{Letter}\p{Number}]+/gu, ' ').trim();
const unique = rows => [...new Set(rows)];
const attr = (node, name) => node.attrs?.find(a => a.name === name)?.value;
const hasClass = name => node => attr(node,'class')?.split(/\s+/).includes(name);
const tag = name => node => node.tagName === name;
const byId = id => node => attr(node, 'id') === id;
const all = (node, test) => [...(test(node) ? [node] : []), ...(node.childNodes || []).flatMap(child => all(child, test))];
function one(node, test, title) {
  const matches = all(node, test);
  assert.equal(matches.length, 1, 'Expected a unique component: ' + title);
  return matches[0];
}
function text(node) {
  if (node.nodeName === '#text') return node.value;
  if (['style', 'script', 'svg'].includes(node.tagName)) return '';
  return (node.childNodes || []).map(text).join('').replace(/\s+/g, ' ');
}
const plain = node => text(node).trim();
const graph = {};
const list = key => graph[key] ??= [];
const add = (key, row) => { list(key).push(row); return row; };
const K = (key, row) => add('knowledge/' + key, row);
const M = (key, row) => add('mapping/' + key + '-mapping', row);
const rel = (subject, predicate, object, sourceId) =>
  K('entity-relationships',{id: [subject,predicate,object].join(':'), subject, predicate, object, sourceId});

const intentTypes = {
  informational: 'Look up a mechanic or rule', functional: 'Track, calculate or filter',
  temporal: 'Check a version or date', situational: 'Solve a specific in-game problem',
  comparative: 'Choose between options', navigational: 'Find an in-game menu or destination',
  exploratory: 'Explore available strategies', commercial: 'Evaluate a purchase',
  transactional: 'Complete a purchase or signup', local: 'Find a real-world local service'
};
for (const [id, need] of Object.entries(intentTypes)) K('intents',{id,need});
K('entities', {id:'game', name:cfg.gameName, type:'VideoGame', steamAppId:cfg.steamAppId});
K('entities', {id:'demo', name:cfg.gameName + ' Demo', type:'Demo', steamAppId:cfg.demoAppId});
K('sources',{id:'config',file:'site.config.json',url:cfg.steamUrl,scope:'Project metadata. Store status requires a live check.'});
rel('demo','demoOf','game','config');
const toolPath='/tools/upgrade-machine-unlock-checklist/';
K('sources',{id:'planner',file:dataset,template:'src/components/MixedTool.astro',url:origin+toolPath+'#tool',
  scope:'Checklist and ledger texts from this site. Full game equivalence requires independent evidence.'});
K('datasets',{id:'demo-checklist',sourceId:'planner',version:data.version.label,entries:data.checklist.length,
  parameters:data.formulas,verificationStatus:'site_snapshot_only',digest:hash(read(dataset))});
K('datasets',{id:'release-state',sourceId:'config',facts:cfg.releaseFacts,
  verificationStatus:'project_record_only',digest:hash(JSON.stringify(cfg.releaseFacts))});
K('synonyms',{id:'multiplayer',terms:['co-op','coop','multiplayer'],scope:'play with friends'});
K('synonyms',{id:'voice',terms:['voice chat','push to talk','PTT'],scope:'related controls'});
K('synonyms',{id:'tracker',terms:['upgrade checklist','progression tracker'],scope:'tool discovery'});
K('synonyms',{id:'demo',terms:['demo save','demo progress'],scope:'transfer to full release'});

// Editorial probes and terms. The answers themselves come from rendered text below.
const plans = {
  'carrot-planet-beginner-bunny-terminal':['situational','What should a new player do with the first carrot harvest?', 'first harvest','Bunny terminal','Bunny Mothership'],
  'upgrade-machine-unlock-checklist':['functional','Where can I plan upgrades and check which prices are known?', 'machine unlocks','Bunny terminal','Suction Power'],
  'carrot-planet-planting-mode':['functional','How do I replant a mastered sector without losing completion?', 'planting mode','Planting Pylon','Seedbots'],
  'carrot-planet-vehicles-villagers-coop':['situational','Can a following villager share my vehicle seat in co-op?', 'multiplayer vehicles','Villager','Vehicle'],
  'carrot-planet-giant-carrots-orders':['situational','Which tool do I need for a Push Raker order?', 'giant carrots','Giant carrot','Push Raker'],
  'carrot-planet-conveyor-splitters':['comparative','Should I use a Splitter, a Sorter or a Junction?', 'belt routing','Splitter','Sorter','Junction'],
  'carrot-planet-bunnybots-dock-zone':['informational','What is the sequence of Bunnybot dock footprints?', 'dock coverage','Bunnybots','Dock Zone'],
  'carrot-planet-voice-chat':['navigational','Where can I select a microphone and set push to talk?', 'voice chat','Voice tab','Microphone'],
  'carrot-planet-demo-vs-full-game':['temporal','Can I continue a demo world after buying the full version?', 'save transfer','Demo save','Steam'],
  'carrot-planet-slot-machine-shrines':['informational','Which effects can I get from three carrots on the slot machine?', 'shrine effects','Slot machine','Safe Harvest'],
  'carrot-planet-explosive-carrots-safe-harvest':['situational','How can I disable explosive carrots for myself?', 'gameplay toggle','Safe Harvest','Boomer carrot'],
  'carrot-planet-controller-camera':['comparative','Which labels distinguish first and third person views?', 'camera settings','TPS View','FPS View'],
  'carrot-planet-coop-host':['situational','Which planet size should I host for six friends?', 'co-op capacity','Planet size','Multiplayer host'],
  'carrot-planet-release-date':['temporal','When did the Steam version of Carrot Planet launch?', 'launch date','Steam'],
  'carrot-planet-build-messages':['situational','Why is the machine placement preview red at my base?', 'placement warnings','Station pad','Machine preview'],
  'suction-cost':['functional','How much is left to max Suction Power from level zero?', 'suction upgrade cost','Suction Power'],
  'dock-preview':['functional','How can I preview the four work areas before upgrading a dock?', 'dock layout preview','Dock Zone'],
  'checklist-cards':['functional','Which upgrades can I track in the progression checklist?', 'upgrade tracking','Unlock checklist']
};

// One primary answer per normalized query, with all supporting occurrences retained.
const preferred = [
  [/demo progress carry/, 'carrot-planet-demo-vs-full-game'],
  [/release status/, 'carrot-planet-release-date'],
  [/carrot rockets unlock/, 'carrot-planet-bunnybots-dock-zone'],
  [/splitters stop/, 'carrot-planet-conveyor-splitters'],
  [/mute one player/, 'carrot-planet-voice-chat'],
  [/explosive carrots setting|safe harvest do/, 'carrot-planet-explosive-carrots-safe-harvest']
];
const priorQueries = new Map();
const entityId = name => norm(name).replaceAll(' ','-');
function addEntity(name) {
  const id = entityId(name);
  if (!list('knowledge/entities').some(e=>e.id===id))
    K('entities', {id,name, type:'GuideTerm', context:cfg.gameName});
  return id;
}
function makeTopic(id, category, keyword, page, sourceId) {
  assert(plans[id], 'Add an editorial query plan for ' + id);
  const [intentId,query,root,...terms] = plans[id];
  const entityIds = unique(['game', 'demo',...terms.map(addEntity)]);
  for (const entity of entityIds.slice(2)) {
    if (!list('knowledge/entity-relationships').some(r=>r.subject===entity))
      rel(entity,'discussedInContextOf','game',sourceId);
  }
  K('keyword-roots',{id,root,language:'en',origin:'editorial_hypothesis'});
  K('keywords',{id,keyword,rootId:id,language:'en',origin:sourceId==='planner'?'editorial_hypothesis':'guide_frontmatter'});
  K('topics',{id,name:root,clusterId:category,page,entityIds});
  K('concepts',{id,name:root,entityIds,context:category});
  return {topicId:id,keywordId:id,entityIds,sourceId,page,intentId,query};
}
function bindQuery(ctx, componentId, answerId, status, source='editorial_hypothesis') {
  const {topicId,keywordId,entityIds,intentId,page,query}=ctx;
  const normalized=norm(query);
  assert(normalized,'Empty query');
  const prior=priorQueries.get(normalized);
  const id='q-'+hash(normalized).slice(0,12);
  const links={id,topicId,keywordId,entityIds,intentId,page,componentId,answerId,status};
  if(prior) {
    assert(source==='published_faq' && prior.record.origin===source,'Repeated non-FAQ query: '+query);
    const owner=preferred.find(([pattern])=>pattern.test(normalized))?.[1];
    assert(owner,'Choose a primary page for '+query);
    prior.mapping.occurrences.push({page,componentId,answerId,topicId});
    if(owner===topicId) {
      Object.assign(prior.record,links,{priority:page===toolPath?'P0':'P1'});
      Object.assign(prior.mapping,links);
      Object.assign(prior.useCase,{context:topicId,featureId:ctx.featureId??null});
    }
    return id;
  }
  const record=K('queries',{...links,query,normalized,origin:source,language:'en',searchObserved:false,
    priority:status==='gap'?'review':page===toolPath?'P0':'P1'});
  const mapping=M('query',{...links,occurrences:page?[{page,componentId,answerId,topicId}]:[]});
  const useCase={id,need:query,context:topicId,featureId:ctx.featureId??null};
  priorQueries.set(normalized,{record,mapping,useCase});
  K('use-cases',useCase);
  return id;
}
function mapAnswer(ctx,key,name,selector,directAnswer,kind='quick') {
  const {topicId,page,sourceId,entityIds,keywordId,intentId,updated,version,featureId=null}=ctx;
  assert(directAnswer && selector, 'Missing raw HTML answer for '+key);
  const id='a-'+key,componentId='c-'+key,passageId='p-'+key;
  const requiresReview = intentId==='temporal' || /demo|patch/i.test(version??'') && !cfg.releaseFacts.mechanicsBaseline.fullGameVerified;
  const status=requiresReview?'freshness_review':'present';
  const queryId=bindQuery(ctx,componentId,id,status,kind==='faq'?'published_faq':'editorial_hypothesis');
  const links={page,componentId,passageId,topicId,entityIds,keywordId,intentId,queryId,featureId,sourceId};
  const sourceUrl=origin+page+(selector.match(/^#[a-zA-Z0-9_-]+/)?.[0]??'');
  K('answers',{id,...links,directAnswer,kind,sourceUrl,lastUpdated:updated,scope:version,
    verificationStatus:requiresReview?'check_version_before_reuse':'published_text_only',
    evidence:selector});
  M('answer',{id,...links});
  M('component',{id:componentId,name,kind,page,selector,topicId,keywordId,entityIds,intentId,queryId,
    answerId:id,sourceId,featureId,purpose:ctx.query,coverage:status,lastUpdated:updated,
    indexability:'parent_in_build_sitemap',renderability:featureId?'static_help_dynamic_interaction':'static_html',
    citationPotential:'untested'});
  M('passage',{id:passageId,title:name,page,selector,componentId,intentId,entityIds,queryId,answerId:id,
    digest:hash(directAnswer)});
  if (kind==='faq') K('faq-library',{id:'faq-'+key,queryId,question:ctx.query,answerId:id,page,selector});
}
const sitemap=read('dist/sitemap.xml');
function loadPage(page) {
  assert.match(page,/^\/(?:(?:guides|tools|settings)\/[a-z0-9-]+\/)?$/);
  assert(sitemap.includes('<loc>'+origin+page+'</loc>'),'Missing from sitemap: '+page);
  const dom=parse(read('dist'+page+'index.html'));
  assert(!all(dom,n=>attr(n,'name')==='robots' && /noindex/i.test(attr(n,'content'))).length,'Noindex: '+page);
  return dom;
}
let published = 0;
const guides = fs.readdirSync('content').filter(f=>f.endsWith('.md')).sort();
for (const file of guides) {
  const raw=read('content/'+file);
  const fm=load(raw.split(/^---\s*$/m)[1]);
  if(fm.draft) continue;
  published++;
  const page=fm.slug, dom=loadPage(page);
  const slug=page.split('/')[2];
  const body=one(dom,hasClass('prose-theme'),page);
  const refs=unique(all(body,tag('a')).map(n=>attr(n,'href')).filter(url=>/^https?:/.test(url)));
  K('sources',{id:slug,file:'content/'+file,url:origin+page,digest:hash(raw),outboundReferences:refs,
    ...(all(dom,byId('faq-heading')).length?{derivedFrom:['site.config.json','src/lib/release.ts']}:{}),
    scope:'Page-level links only. Claim-level verification pending.'});
  const ctx={...makeTopic(slug,fm.category,fm.target_keyword,page,slug),updated:(fm.updated_at instanceof Date?fm.updated_at.toISOString():String(fm.updated_at)).slice(0,10),version:fm.game_version};
  const quick=one(dom,hasClass('quick-answer'),'quick answer');
  const answer=one(quick,n=>tag('p')(n)&&!hasClass('kicker')(n),'direct answer');
  mapAnswer(ctx,slug,fm.title,'article .quick-answer p:not(.kicker)',plain(answer));
  const nodes=body.childNodes.filter(n=>n.tagName);
  const dynamic=all(dom,n=>attr(n,'aria-labelledby')==='faq-heading');
  for(const section of dynamic) {
    for(const [i,h] of all(section,tag('h3')).entries()) {
      const answer=one(h.parentNode,tag('p'),'release FAQ');
      const selector='section[aria-labelledby="faq-heading"] > div > div:nth-child('+(i+1)+') > p';
      mapAnswer({...ctx,query:plain(h),intentId:'temporal',version:'Site releaseFacts record '+cfg.releaseFacts.release.verifiedOn},
        slug+'-'+hash(plain(h)).slice(0,10),plain(h),selector,plain(answer),'faq');
    }
  }
  let faq=false;
  for (const [i,h] of nodes.entries()) {
    if (h.tagName==='h2') faq=plain(h)==='Frequently Asked Questions';
    if (!faq || h.tagName!=='h3') continue;
    const anchor=attr(h,'id');
    assert(anchor && nodes[i+1]?.tagName==='p','Review FAQ structure for '+page);
    one(dom,byId(anchor),anchor);
    const query=plain(h);
    const intentId=/full game|changed in|release status/i.test(query)?'temporal':
      /where/i.test(query)?'navigational':/should|what happens|how do i/i.test(query)?'situational':'informational';
    mapAnswer({...ctx,query,intentId},slug+'-'+hash(anchor).slice(0,10),query,'#'+anchor+' + p',plain(nodes[i+1]),'faq');
  }
}
const tool=one(loadPage(toolPath),byId('tool'),'planner');
const context=(key,keyword)=>({...makeTopic(key,'Tools',cfg.gameName+' '+keyword,toolPath,'planner'),
  updated:null,version:data.version.label,featureId:key});
function feature(id,name,selector) {
  K('features',{id,name,page:toolPath,selector,sourceId:'planner'});
}
const cards=all(tool,n=>attr(n,'data-item-card')!==undefined);
assert.equal(cards.length,data.checklist.length);
const cardCtx=context('checklist-cards','unlock checklist');
feature('checklist-cards','Progress checklist','#tool [data-mixed-checklist]');
for(const item of data.checklist) {
  const card=one(tool,n=>attr(n,'data-item-card')===item.id,item.id);
  const name=plain(one(card,hasClass('unlock-card-title'),item.id));
  const detail=plain(one(card,hasClass('unlock-card-blurb'),item.id));
  assert.equal(norm(name),norm(item.name));
  const entity=addEntity(name);
  rel(entity,'listedIn',addEntity('Unlock checklist'),'planner');
  K('entity-attributes',{id:item.id,entityId:entity,group:item.group,attribute:'checklist detail',value:detail,
    projectStatus:item.status,sourceId:'planner',version:data.version.label});
  mapAnswer({...cardCtx,entityIds:unique([...cardCtx.entityIds,entity]),query:'What does the checklist say about '+name+'?'},
    'card-'+item.id,name,'#tool [data-item-card="'+item.id+'"]',name+' — '+detail,'checklist_card');
}
const costs=data.formulas.suction_power_costs;
const number=key=>Number(plain(one(tool,n=>attr(n,key)!==undefined,key)).replaceAll(',',''));
assert.equal(number('data-suction-next'),costs[0]);
assert.equal(number('data-suction-remaining'),costs.reduce((a,b)=>a+b,0));
assert.equal(all(tool,n=>attr(n,'data-suction-level')!==undefined).length,costs.length+1);
const suction=one(tool,hasClass('hub-kpi-grid'),'cost output');
const suctionCtx=context('suction-cost','Suction Power cost calculator');
feature('suction-cost','Suction Power Cost','#tool .hub-kpi-grid');
const values=all(suction,hasClass('hub-kpi')).map(row=>plain(one(row,hasClass('hub-kpi-label'),'output name'))+' '+plain(one(row,hasClass('hub-kpi-value'),'output value')));
mapAnswer(suctionCtx,'suction-cost','Suction Power · level 0','#tool .hub-kpi-grid',values.join(' / '),'initial_tool_state');
const dockCtx=context('dock-preview','Dock Zone preview');
feature('dock-preview','Dock Zone Footprint','#tool .hub-dock-note');
const shapes=plain(one(tool,hasClass('hub-dock-note'),'shape sequence'));
assert.deepEqual(shapes.split(' → ').map(s=>s.toLowerCase().replaceAll('×','x')),data.formulas.dock_zone_shapes);
mapAnswer(dockCtx,'dock-preview','Dock Zone Footprint','#tool .hub-dock-note',shapes,'tool_help');
const rows=all(tool,n=>attr(n,'data-ledger-row')!==undefined);
const displayed=data.ledger.filter(r=>r.value && !/not published|unreleased/i.test(r.value));
assert.equal(displayed.length,rows.length);
rows.forEach((row,i)=>{
  const cells=all(row,tag('td')).map(plain);
  const {name,value,source}=displayed[i];
  assert.deepEqual([cells[0],cells[2],cells[3]],[name,value,source]);
  K('datasets',{id:'ledger-'+entityId(name),name,value,source,sourceId:'planner',version:data.version.label,
    selector:'#tool .hub-sources tbody tr:nth-child('+(i+1)+')',verificationStatus:'site_snapshot_only'});
});

// Missing costs must stay unanswered until a source is verified for the relevant version.
for(const item of data.ledger.filter(r=>r.value==='Not published')) {
  bindQuery({...cardCtx,query:'What is the confirmed full-game price for '+item.name.replace(/ (?:prices|cost)$/i,'')+'?',
    entityIds:unique([...cardCtx.entityIds,addEntity(item.name.replace(/ (?:prices|cost)$/i,''))]),
    intentId:'informational',page:null,featureId:null},null,null,'gap');
}
for(const [normalized,{record,mapping}] of priorQueries) {
  if(mapping.occurrences.length>1) assert.equal(record.topicId,preferred.find(([p])=>p.test(normalized))[1]);
}
const queries=list('knowledge/queries'), components=list('mapping/component-mapping');
function group(field,id) {
  const rows=queries.filter(q=>field==='entityIds'?q.entityIds.includes(id):q[field]===id);
  const matches=components.filter(c=>field==='entityIds'?c.entityIds.includes(id):c[field]===id);
  const links={id,queryIds:unique([...rows.map(r=>r.id),...matches.map(c=>c.queryId)]),pages:unique(matches.map(c=>c.page)),
    componentIds:matches.map(c=>c.id),answerIds:matches.map(c=>c.answerId),
    featureIds:unique(matches.map(c=>c.featureId).filter(Boolean)),
    gaps:rows.filter(q=>q.status==='gap').map(q=>q.id)};
  return links;
}
for (const [type,field] of [['intent','intentId'],['entity','entityIds'],['keyword','keywordId'],['topic','topicId']]) {
  for (const {id} of list('knowledge/'+(type==='entity'?'entities':type+'s'))) {
    const links=group(field,id);
    M(type,links);
    if(type==='intent') K('intent-clusters',{id,queryIds:links.queryIds});
  }
}
for (const category of cfg.categories) {
  const members=list('knowledge/topics').filter(t=>t.clusterId===category.id);
  if (members.length) K('topic-clusters',{id:category.id,page:'/category/'+category.slug+'/',topicIds:members.map(t=>t.id)});
}

for (const [key,rows] of Object.entries(graph)) {
  assert(rows.length>0 && rows.every(r=>r.id) && unique(rows.map(r=>r.id)).length===rows.length,'Empty or duplicate IDs in '+key);
}
for(const q of queries) {
  for(const [name,id] of [['intents',q.intentId],['topics',q.topicId],['keywords',q.keywordId],...q.entityIds.map(id=>['entities',id])])
    assert(list('knowledge/'+name).some(row=>row.id===id),'Dangling '+name+' for '+q.query);
  if(q.status==='gap') {assert(!q.page && !q.answerId && !q.componentId);continue;}
  assert(components.some(c=>c.id===q.componentId&&c.queryId===q.id&&c.page===q.page));
  assert(list('knowledge/answers').some(a=>a.id===q.answerId&&a.queryId===q.id&&a.page===q.page));
}
for(const mapping of list('mapping/query-mapping')) {
  for(const occurrence of mapping.occurrences) assert(components.some(c=>c.id===occurrence.componentId && c.answerId===occurrence.answerId && c.queryId===mapping.id && c.page===occurrence.page));
}
for(const c of components) {
  assert(list('knowledge/sources').some(row=>row.id===c.sourceId));
  if(c.featureId) assert(list('knowledge/features').some(row=>row.id===c.featureId));
}
const check=process.argv.includes('--check');
const drift=[];
for(const [key,rows] of Object.entries(graph)) {
  const file='seo/'+key+'.json';
  const output='[\n'+rows.map(row=>'  '+JSON.stringify(row)).join(',\n')+'\n]\n';
  if(check) {
    if(!fs.existsSync(file)||read(file)!==output) drift.push(file);
  } else {
    fs.mkdirSync(file.slice(0,file.lastIndexOf('/')),{recursive:true});
    fs.writeFileSync(file,output);
  }
}
assert(!drift.length,'Knowledge drift. Rebuild and review changes: '+drift.join(', '));
console.log(JSON.stringify({mode:check?'check':'write',files:Object.keys(graph).length,guides:published,
  components:components.length,queries:queries.length,publishedFAQs:list('knowledge/faq-library').length,
  gaps:queries.filter(r=>r.status==='gap').length,review:queries.filter(r=>r.status==='freshness_review').length,observedQueries:null}));
