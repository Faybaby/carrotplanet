// Offline bytes. homeGzip is a local compression proxy, not the network payload.
import {gzipSync} from 'node:zlib';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { join } from 'node:path';
const size = p=>fs.statSync(p).size;
const sum = a=>a.reduce((x,y)=>x+y,0);
function measure(root) {
  const files=fs.readdirSync(root,{recursive:true}).map(p=>join(root,p));
  const html=files.filter(p=>p.endsWith('.html'));
  return {home:size(join(root,'index.html')), homeGzip:gzipSync(fs.readFileSync(join(root,'index.html'))).length, largestPage:Math.max(...html.map(size)), totalHtml:sum(html.map(size)),
    css:sum(files.filter(p=>p.endsWith('.css')).map(size)), hero:size(join(root,'images/hero-keyart.jpg')),
    executableJs:sum(files.filter(p=>p.endsWith('.js')).map(size))+
      sum(html.map(p=>sum([...fs.readFileSync(p,'utf8').matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)]
        .filter(m=>!m[1].includes('application/ld+json')).map(m=>Buffer.byteLength(m[2])))))};
}
const file='seo/benchmarks/baseline/bytes.json';
if(process.argv[2]==='--baseline'){
  assert(process.argv[3] && /^[a-f0-9]{40}$/.test(process.argv[4]));
  fs.writeFileSync(file,JSON.stringify({revision:process.argv[4],bytes:measure(process.argv[3])},null,2)+'\n');
}
const baseline=JSON.parse(fs.readFileSync(file));
const bytes=measure('dist');
const rules=JSON.parse(fs.readFileSync('seo/config/quality-rules.json'));
assert(!fs.existsSync('dist/seo'),'Internal datasets cannot be deployed');
for(const [k,v] of Object.entries(bytes)){
  const max=Math.ceil(baseline.bytes[k]*(1+rules.maxRelativeGrowth[k]));
  assert(v<=max, k+' exceeds review threshold: '+v+' > '+max);
}
console.log('Within size budgets', bytes);
if(process.argv.includes('--report')) fs.writeFileSync('seo/technical/performance-audit.json',JSON.stringify({
  baseline,bytes,scope:'Local bytes. homeGzip uses node:zlib, independent of CDN settings. JS counts repeated inline code across pages, excluding JSON-LD. Browser lab timings recorded separately.',
  field:{LCP:null,INP:null,CLS:null},status:'within internal byte thresholds'
},null,2)+'\n');
