import { publishedAnswers } from "./portal";
import { publishedGuides, guidePath, guideMarkdown } from "./guides";
import { extractSteps, extractToc } from "./markdown";
import { cardEyebrow, cardTitle, cardPreview } from "./card-topics";
import { slug } from "github-slugger";
export type CPRecord = {
 id:string, title:string, url:string, description:string, summary:string, category:string,
 type:"Guide"|"Answer"|"Tool"|"Directory"|"Entity", keywords:string[], aliases:string[],
 scope:string, version:string, source:string, image?:string, relations:string[]
};
const clean=(s:string)=>String(s||"").replace(/\*\*/g,"").replace(/<[^>]+>/g,"").replace(/\s+/g," ").trim();
const guideAliases:Record<string,string[]> = {
 "carrot-planet-beginner-bunny-terminal":["beginner","bunny terminal","first harvest","upgrades","get started"],
 "carrot-planet-giant-carrots-orders":["giant carrots","giant carrot","harvest giant carrots","mothership orders"],
 "carrot-planet-bunnybots-dock-zone":["bunnybot","bunnybots","dock zone","robot automation","bunny bot"],
 "carrot-planet-conveyor-splitters":["conveyor","conveyor belts","belt splitter","splitters","sorter"],
 "carrot-planet-demo-vs-full-game":["carrot planet demo","demo","demo saves","save transfer","full game"],
 "carrot-planet-coop-host":["co op","co-op","coop","multiplayer","host duties","host game"],
 "carrot-planet-release-date":["release date","carrot planet steam","steam release","launch"],
 "carrot-planet-planting-mode":["planting","seedbot","seedbots","planting mode","sprinkler"],
 "carrot-planet-vehicles-villagers-coop":["villagers","vehicle","vehicles","teleport"],
 "carrot-planet-explosive-carrots-safe-harvest":["explosive carrots","safe harvest","boomer carrots"],
 "carrot-planet-slot-machine-shrines":["slot machine","shrines","three carrots"],
 "carrot-planet-voice-chat":["voice chat","voice","push to talk","mute"],
 "carrot-planet-build-messages":["build messages","placement error","cannot build"],
 "carrot-planet-controller-camera":["controller","camera","settings"],
 "upgrade-machine-unlock-checklist":["checklist","upgrade checklist","unlock checklist","progression tool"]
};
const faqAliases:Record<string,string[]> = {
 "does-carrot-planet-demo-progress-carry-into-the-full-game":["does demo progress transfer","demo save transfer","carry demo save","are demo saves carried over"],
 "how-many-players-can-join-one-planet":["how many players","maximum players","player limit","16 players","multiplayer limit"],
 "when-do-carrot-rockets-unlock-for-bunnybots":["carrot rockets unlock","how to unlock rockets","5 percent mastered"],
 "where-do-i-buy-early-upgrades-in-carrot-planet":["where to buy upgrades","buy early upgrades"],
 "where-should-conveyor-belts-connect-in-carrot-planet":["where to connect belts","belt sockets"],
 "what-key-is-push-to-talk-in-carrot-planet":["what is push to talk key","push to talk key","ptt key"],
 "do-bunnybots-need-giant-grip-for-giant-carrots":["giant grip","do bunnybots need giant grip"],
 "can-i-harvest-giant-carrots-without-a-vehicle":["how to harvest giant carrots without vehicle","giant carrot without vehicle"],
 "how-much-is-the-push-raker-mothership-order":["push raker payout","push raker reward"],
 "how-does-rabbitor-range-work-in-the-full-game":["rabbitor","rabbitor range","where to place rabbitor","rabbitor station","rabbitor planet wide"],
 "how-do-i-switch-to-planting-mode":["how to switch planting mode","switch planting mode"],
 "why-cant-i-place-a-machine-next-to-the-station":["cant place machine","cannot place machine"],
 "what-happens-if-the-versions-do-not-match-when-i-join":["version mismatch","join friend version prompt"],
 "where-can-the-host-turn-voice-chat-off-for-everyone":["disable voice chat","host voice chat off"],
};
export async function carrotSearchRecords():Promise<CPRecord[]> {
 const guides=await publishedGuides();
 const byUrl=new Map<string,CPRecord>();
 const make=(r:Omit<CPRecord,"summary"|"keywords"|"source"|"relations"> & Partial<Pick<CPRecord,"relations">>):CPRecord=>{
  const keywords=[...new Set([r.title,...r.aliases])];return {...r,description:clean(r.description),summary:clean(r.description),keywords,source:r.url,relations:r.relations??[]}
 };
 const records=guides.map(g=>{
  const url=guidePath(g), leaf=url.split("/").filter(Boolean).at(-1)!;
  const rec=make({id:"guide-"+leaf,title:cardTitle(g),url,description:g.data.quickAnswer||g.data.description,category:cardEyebrow(g).label,type:leaf==="upgrade-machine-unlock-checklist"?"Tool":"Guide",aliases:[g.data.title,g.data.target_keyword,...(guideAliases[leaf]||[]),...(g.data.keywords||[])].filter(Boolean),scope:g.data.game_version||"Guide source",version:g.data.game_version||"Guide source",image:cardPreview(g)});
  byUrl.set(url,rec);return rec;
 });
 for(const a of publishedAnswers(guides)){
  const path=a.href.split("#")[0], parent=byUrl.get(path);
  // The canonical FAQ hub preserves each stable question ID even for guides with a shared generated FAQ section.
  const url=a.href.includes("#faq-heading") ? "/faq/#"+a.id : a.href;
  const rec=make({id:"answer-"+a.id,title:a.question,url,description:a.text,category:parent?.category||"FAQ",type:"Answer",aliases:[...(faqAliases[a.id]||[]),a.question],scope:a.scope,version:a.scope,relations:parent?[parent.id]:[]});
  if(parent)parent.relations.push(rec.id);records.push(rec);
 }
 const giants=guides.find(g=>guidePath(g).includes("giant-carrots-orders"));
 if(giants){
   const md=guideMarkdown(giants),step=extractSteps(md).find(x=>x.heading.includes("Use the Push Raker"));
   const target=extractToc(md).find(x=>x.text===step?.heading);
   if(step&&target){
     const parent=byUrl.get(guidePath(giants))!;
     const rec=make({id:"answer-push-raker-order",title:"Push Raker mothership order",url:guidePath(giants)+"#"+target.id,description:step.text,category:"Giant Carrots",type:"Entity",aliases:["push raker","pushraker","push raker order","pushraker mothership"],scope:parent.scope,version:parent.version,relations:[parent.id]});
     parent.relations.push(rec.id);records.push(rec);
   }
 }
 const release=guides.find(g=>guidePath(g).includes("carrot-planet-release-date"));
 if(release){
  const target=extractToc(guideMarkdown(release)).find(x=>x.text==="How to enable Twitch integration (Update 1.6)");
  if(target){const parent=byUrl.get(guidePath(release))!;const rec=make({id:"answer-twitch-integration",title:"How to enable Twitch integration",url:guidePath(release)+"#"+target.id,description:"In Update 1.6, open Settings → Twitch and enter your Twitch channel name; no login is needed. Configure the baby rabbit viewers and the !carrot / !harvest commands. Twitch interaction is separate from native multiplayer.",category:"Settings",type:"Answer",aliases:["twitch integration","twitch settings","twitch chat commands","enable twitch","baby rabbits viewers","!bunny","!baby","!carrot","!harvest","carrot planet twitch"],scope:"Official Update 1.6, Dec 17",version:"1.6",relations:[parent.id]});parent.relations.push(rec.id);records.push(rec);}
 }
 const dirs=[
   {id:"home",title:"Carrot Planet Wiki & Guides",url:"/",description:"Co-op automation guides, Bunnybot layouts, and a progression checklist.",aliases:["carrot planet","carot planet","planet carrots","carrot planet wiki"],category:"Home"},
   {id:"library",title:"Carrot Planet Guide Library",url:"/library/",description:"Browse all guides by task and topic.",aliases:["library","all guides","guide index"],category:"Directory"},
   {id:"faq",title:"Carrot Planet FAQ",url:"/faq/",description:"Find direct answers, then open the relevant guide. Check which version the answer covers.",aliases:["faq","questions","answers","help"],category:"Directory"},
 ];
 dirs.forEach(d=>records.push(make({...d,type:"Directory",scope:"Guide library",version:"Guide library"})));
 return records;
}
