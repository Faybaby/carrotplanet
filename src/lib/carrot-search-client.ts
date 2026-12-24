import type { CPRecord } from "./carrot-search-catalog";
type Option = HTMLAnchorElement | HTMLButtonElement;
const STORAGE="carrot-planet-recent-search-v2";
const rootBase=import.meta.env.BASE_URL;
let loaded:Promise<CPRecord[]>|undefined;
let configured=false;
let queryRoutes:Record<string,string>={};
const strip=(s:unknown)=>String(s||"").normalize("NFKD").toLowerCase().replace(/\p{M}/gu,"").replace(/[’']/g,"").replace(/\bco[ -]op\b/g,"coop").replace(/\bpush[ -]?raker\b/g,"push raker").replace(/[^\p{L}\p{N}]+/gu," ").trim();
const short=(s:string)=>strip(s).replace(/^carrot planet\s+/,"");
const stop=new Set(["how","what","where","why","when","do","does","is","are","a","an","the","to","can","i","my","it","in","on","for","with","from","of","in","you","me","and","this","should","be"]);
const words=(s:string)=>short(s).split(" ").filter(x=>x&&!stop.has(x));
const safe=(u:unknown)=>typeof u==="string"&&u.startsWith("/")&&!u.startsWith("//")&&!/[<>\\\s]/.test(u)&&!u.includes("..");
function distance(a:string,b:string){const d=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){let prev=d[0];d[0]=i;for(let j=1;j<=b.length;j++){const old=d[j];d[j]=Math.min(d[j]+1,d[j-1]+1,prev+(a[i-1]===b[j-1]?0:1));prev=old}}return d[b.length]}
function rank(r:CPRecord,q:string){const t=short(r.title),aliases=(r.aliases||[]).map(short), key=short(q), exactFull=strip(q);
 if(!key)return 0;
 if(queryRoutes[exactFull]===r.id)return 3000;
 if(strip(r.title)===exactFull)return 2100;
 if((r.aliases||[]).some(a=>strip(a)===exactFull))return 2050;
 if(r.id==="home"&&(["carrot planet","carot planet","planet carrots","carrot planet wiki"].includes(exactFull)))return 2500;
 if(t===key)return 1900;
 if(aliases.includes(key))return 1850;
 // Exact meaningful terms are prioritized over typographic similarity and summaries.
 const qt=words(q),rt=words(r.title),all=new Set([...rt,...aliases.flatMap(words)]),swords=new Set(words(r.summary));
 if(qt.length>0&&qt.every(w=>rt.includes(w)))return 1300+Math.min(qt.length,10)*5+(r.type==="Answer"?8:0);
 if(t.startsWith(key)&&key.length>=3)return 1200;
 if(aliases.some(a=>a.startsWith(key))&&key.length>=3)return 1150;
 if(qt.length>=1&&qt.every(w=>all.has(w)))return 1080+qt.length*5;
 if(key.length>=4&&t.includes(key))return 1000;
 if(key.length>=4&&aliases.some(a=>a.includes(key)))return 990;
 if(key.length>=4&&[t,...aliases].some(a=>a.length>3&&Math.abs(a.length-key.length)<=2&&distance(a,key)<=(key.length>=9?2:1)))return 875;
 if(qt.length&&qt.every(w=>[...all].some(a=>a===w||(w.length>=4&&Math.abs(a.length-w.length)<=1&&distance(a,w)<=1))))return 700+qt.length;
 if(qt.length>=2&&qt.every(w=>swords.has(w)||all.has(w)))return 420+qt.length;
 if(key.length>=4&&short(r.summary).includes(key))return 270;
 return 0;
}
function results(records:CPRecord[],q:string){return records.map(r=>({r,s:rank(r,q)})).filter(x=>x.s>0).sort((a,b)=>b.s-a.s||a.r.title.length-b.r.title.length||a.r.title.localeCompare(b.r.title)).map(x=>x.r)}
function el<K extends keyof HTMLElementTagNameMap>(tag:K,cls="",txt=""){const e=document.createElement(tag);if(cls)e.className=cls;if(txt)e.textContent=txt;return e}
function get(){if(!loaded)loaded=fetch(rootBase+"search-index.json").then(async r=>{if(!r.ok)throw Error("Search unavailable");const a=await r.json();const records=Array.isArray(a)?a:a.records;if(!Array.isArray(records))throw Error("Bad index");return records.filter(r=>r?.id&&r.title&&safe(r.url)&&Array.isArray(r.aliases))}).catch(e=>{loaded=undefined;throw e});return loaded}
function getRecent():string[]{try{const a=JSON.parse(localStorage.getItem(STORAGE)||"[]");return Array.isArray(a)?a.filter(x=>typeof x==="string"&&x.length<150).slice(0,6):[]}catch{return[]}}
function remember(q:string){q=q.trim().slice(0,120);if(!q)return;try{localStorage.setItem(STORAGE,JSON.stringify([q,...getRecent().filter(x=>strip(x)!==strip(q))].slice(0,6)))}catch{}}
function clearRecent(){try{localStorage.removeItem(STORAGE)}catch{}}
function ga(name:string,data:Record<string,unknown>){try{const g=(window as any).gtag;if(typeof g==="function"&&localStorage.getItem("cp-analytics-consent")==="granted")g("event",name,data)}catch{}}
function attach(root:HTMLElement){
 const shell=root.closest<HTMLElement>("[data-cp-shell]")!,input=root.querySelector<HTMLInputElement>("[data-cp-input]")!,panel=root.querySelector<HTMLUListElement>("[data-cp-panel]")!,status=root.querySelector<HTMLElement>("[data-cp-status]")!,clear=root.querySelector<HTMLButtonElement>("[data-cp-clear]")!;
 let options:Option[]=[],active=-1,rev=0,shown=5,choice=false,found:CPRecord[]=[],focus=false;
 function expanded(value:boolean){panel.hidden=!value;input.setAttribute("aria-expanded",String(value));if(!value)input.removeAttribute("aria-activedescendant")}
 function reset(){rev++;options=[];active=-1;expanded(false);status.textContent=""}
 function select(i:number){if(!options.length)return;active=(i+options.length)%options.length;options.forEach((o,j)=>o.setAttribute("aria-selected",String(j===active)));input.setAttribute("aria-activedescendant",options[active].id);options[active].scrollIntoView({block:"nearest",behavior:"instant"})}
 function addOption(o:Option){const li=el("li");li.setAttribute("role","none");o.id=panel.id+"-opt-"+options.length;o.setAttribute("role","option");o.setAttribute("aria-selected","false");o.tabIndex=-1;options.push(o);li.append(o);panel.append(li)}
 function head(text:string){const li=el("li","cp-search-caption",text);li.setAttribute("role","presentation");panel.append(li);return li}
 function message(text:string,retry=false){panel.replaceChildren();options=[];active=-1;head(text);if(retry){const b=el("button","cp-search-option","Retry");b.type="button";b.onclick=()=>void run(true);addOption(b)}else{const a=el("a","cp-search-option","Browse guide library →");a.href="/library/";addOption(a)}expanded(true);status.textContent=text}
 function choose(q:string){choice=true;input.value=q;remember(q);input.focus();shown=5;void run(false)}
 function recent(){reset();const a=getRecent();if(!a.length)return;panel.replaceChildren();const caption=head("Recent searches");const btn=el("button","cp-history-clear","Clear history");btn.type="button";btn.onclick=()=>{clearRecent();input.focus();recent()};caption.append(btn);for(const q of a){const b=el("button","cp-search-option cp-history",q);b.type="button";b.onclick=()=>choose(q);addOption(b)}expanded(true);status.textContent="Recent searches on this device"}
 function render(){
  options=[];active=-1;panel.replaceChildren();
  const q=input.value.trim();const relevant=found.slice(0,shown);
  if(!relevant.length){message("No matching answer. Try Bunnybot, Demo or Giant Carrots.");return}
  if(!choice){const labels=[...new Set(relevant.slice(0,4).map(r=>r.title))].filter(t=>strip(t)!==strip(q)).slice(0,3);if(labels.length){head("Search suggestions");for(const title of labels){const b=el("button","cp-search-option cp-typeahead",title);b.type="button";b.onclick=()=>choose(title);addOption(b)}}}
  head(found.length+" matching "+(found.length===1?"answer":"answers"));
  for(const r of relevant){const a=el("a","cp-search-option cp-answer-card");a.href=r.url;const title=el("strong","cp-answer-title",r.title),meta=el("span","cp-answer-meta",r.category+" · "+r.type),summary=el("span","cp-answer-text",r.summary||r.description),scope=el("small","cp-answer-scope",r.scope||r.version),go=el("span","cp-answer-go","Open guide →");a.append(title,meta,summary,scope,go);a.onclick=()=>{remember(q);ga("search_result_click",{search_term:q,answer_id:r.id});};addOption(a)}
  if(found.length>shown){const more=el("button","cp-search-option cp-more","Show more results");more.type="button";more.onclick=()=>{const next=shown+5;input.focus();shown=next;render()};addOption(more)}
  status.textContent=found.length+" matching answers";expanded(true)
 }
 async function run(suggest=true){const n=++rev, q=input.value.trim();clear.hidden=!q;choice=!suggest;if(!q){recent();return}if(!focus)return;
  status.textContent="Searching…";try{const records=await get();if(n!==rev)return;found=results(records,q);render()}catch(e){if(n===rev)message("Search unavailable. Try again.",true)}
 }
 input.addEventListener("focus",()=>{focus=true;shown=5;if(input.value.trim())void run();else recent()});
 input.addEventListener("input",()=>{shown=5;void run()});
 input.addEventListener("keydown",e=>{if(e.isComposing)return;
  if(e.key==="Escape"){e.preventDefault();reset();input.blur();return}
  if(e.key==="Tab"){reset();return}
  if(e.key==="ArrowDown"||e.key==="ArrowUp"){if(!options.length)return;e.preventDefault();select(active+(e.key==="ArrowDown"?1:-1));return}
  if(e.key==="Enter"){e.preventDefault();if(active>=0&&options[active]){options[active].click();return}const q=input.value.trim();if(!q)return;remember(q);ga("view_search_results",{search_term:q,results_count:found.length});void run(false)}
 });
 clear.addEventListener("click",()=>{input.value="";shown=5;clear.hidden=true;reset();input.focus();recent()});
 // Clicking a result/suggestion moves focus inside the search shell, so the panel stays open.
 document.addEventListener("pointerdown",e=>{if(e.target instanceof Node&&!shell.contains(e.target)){focus=false;reset()}});
 document.addEventListener("focusin",e=>{if(e.target instanceof Node&&!shell.contains(e.target)){focus=false;reset()}});
 shell.addEventListener("click",e=>{const target=(e.target as HTMLElement).closest<HTMLAnchorElement>("[data-cp-query]");if(!target||!target.dataset.cpQuery)return;e.preventDefault();input.value=target.dataset.cpQuery;input.focus();focus=true;shown=5;remember(input.value);void run(false);ga("recommendation_click",{search_term:input.value})});
 const initial=new URLSearchParams(location.search).get("q");if(initial&&root.closest("main")&&/\/search\/?$/.test(location.pathname)){input.value=initial;focus=true;void run(false)}
}
export function mountCarrotSearch(){
 const roots=document.querySelectorAll<HTMLElement>("[data-cp-search]");if(!roots.length)return;
 roots.forEach(root=>{if(!root.dataset.cpMounted){root.dataset.cpMounted="true";attach(root)}});
 if(configured)return;configured=true;
 document.addEventListener("keydown",e=>{if(e.key!=="/"||e.isComposing||e.ctrlKey||e.metaKey||e.altKey)return;const t=e.target as HTMLElement;if(t?.isContentEditable||t?.closest?.("input,select,textarea"))return;const input=document.querySelector<HTMLInputElement>(".site-header [data-cp-input]");if(input){e.preventDefault();input.focus()}});
 fetch(rootBase+"search-config.json").then(async r=>{if(!r.ok)return;const c=await r.json();if(c.query_routes&&typeof c.query_routes==="object")queryRoutes=Object.fromEntries(Object.entries(c.query_routes).filter(([,id])=>typeof id==="string").map(([q,id])=>[strip(q),id])) as Record<string,string>;const preferred=Array.isArray(c.recommended_queries)?c.recommended_queries:[], rows=preferred.length?preferred:Array.isArray(c.fallback_queries)?c.fallback_queries:[];if(typeof c.search_placeholder==="string")document.querySelectorAll<HTMLInputElement>("[data-dock] [data-cp-input]").forEach(i=>i.placeholder=c.search_placeholder);document.querySelectorAll<HTMLElement>("[data-cp-recommend]").forEach(row=>{const label=row.querySelector<HTMLElement>("[data-cp-heading]");if(label)label.textContent=preferred.length?"Popular searches":"Suggested searches";const links=rows.filter((x:any)=>typeof x.query==="string"&&typeof x.label==="string"&&safe(x.target_url)&&(!x.anchor||/^[\w-]+$/.test(x.anchor))).slice(0,6);row.querySelectorAll("[data-cp-query]").forEach(a=>a.remove());for(const x of links){const a=el("a");const dot=el("span","cp-query-dot");dot.setAttribute("aria-hidden","true");a.href=x.target_url+(x.anchor?"#"+x.anchor:"");a.dataset.cpQuery=x.query;a.append(dot,document.createTextNode(x.label));row.append(a)}row.hidden=!links.length})}).catch(()=>{}); 
}
