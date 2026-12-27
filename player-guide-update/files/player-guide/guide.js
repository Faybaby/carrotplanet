(function(){
const boot=(doc=document)=>{
for(const g of doc.querySelectorAll('.gx:not([data-ready])')){
 g.dataset.ready='1';
 const article=g.closest('.guide-entry');
 if(article)article.dataset.ready='1';
 // Accent, text and surface colors inherit directly from native site tokens.
 const $=q=>g.querySelector(q),all=q=>Array.from(g.querySelectorAll(q));
 const rows=all('.gx-data'),q=$('[data-gx-filter]'),count=$('.gx-count'),todo=all('[data-gx-item]'),save=$('[data-gx-save]');
 const norm=t=>t.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[‘’]/g,"'").toLowerCase();
 function filter(){
  const terms=norm((q?.value||'').trim()).split(/\s+/);
  let n=0;rows.forEach(row=>{let t=norm(row.textContent+' '+(row.querySelector('input[type=text]')?.value||''));row.hidden=!terms.every(x=>t.includes(x));if(!row.hidden)n++});
  if(count)count.textContent=n+' / '+rows.length+' shown';
  if($('.gx-empty'))$('.gx-empty').hidden=n!==0;
 }
 q?.addEventListener('input',filter);$('[data-gx-clear]')?.addEventListener('click',()=>{q.value='';filter();q.focus()});
 q?.addEventListener('keydown',e=>{if(e.key==='Escape'){q.value='';filter()}});
 const key='field-notes.v1.'+g.dataset.key;
 let temp=false,undo;
 const state=()=>Object.fromEntries(todo.map(t=>[t.dataset.gxItem,t.type==='checkbox'?t.checked:t.value]));
 function load(st){for(const el of todo){let v=st?.[el.dataset.gxItem];if(el.type==='checkbox')el.checked=v===true;else el.value=typeof v==='string'?v:''}}
 function status(){if(save){let checks=todo.filter(t=>t.type==='checkbox');save.textContent=(checks.length?checks.filter(t=>t.checked).length+' / '+checks.length+' complete · ':'')+(temp?'Temporary session':'Saved in this browser')}}
 function persist(){try{localStorage.setItem(key,JSON.stringify(state()));temp=false}catch{temp=true}status();filter()}
 if(todo.length){try{load(JSON.parse(localStorage.getItem(key)));localStorage.setItem(key,JSON.stringify(state()))}catch{temp=true}status();
 for(let t of todo)t.addEventListener('input',()=>{undo=null;$('[data-gx-reset]').textContent='Reset progress';persist()});
 $('[data-gx-reset]').onclick=function(){if(undo){load(undo);undo=null;this.textContent='Reset progress'}else{undo=state();load({});this.textContent='Undo reset'}persist()};
 }
 const images=all('button.gx-image');
 for (const btn of images) btn.addEventListener('click',()=>{
   const list=images.filter(b=>!b.closest('[hidden]'));
   let which=list.indexOf(btn);
   const v=document.createElement('dialog');v.className='gx-viewer';
   v.setAttribute('aria-label','Image viewer');
   v.innerHTML='<header><button type="button" data-close autofocus>Close ×</button><span aria-live="polite"></span><div><button type="button" aria-label="Previous image">←</button> <button type="button" aria-label="Next image">→</button></div></header><div class="gx-screen"></div><footer><span></span> <a target="_blank" rel="noopener">Image source ↗</a></footer>';
   const [close,prev,next]=v.querySelectorAll('button');
   function show(k){
     which=(k+list.length)%list.length;
     const active=list[which],frame=active.querySelector('.gx-frame').cloneNode(true);
     frame.querySelector('img').loading='eager';
     v.querySelector('.gx-screen').replaceChildren(frame);
     v.querySelector('header span').textContent=(which+1)+' / '+list.length;
     v.querySelector('footer span').textContent=active.dataset.description;
     v.querySelector('footer a').href=active.dataset.credit;
   }
   next.parentElement.hidden=list.length<2;
   close.onclick=()=>v.close();prev.onclick=()=>show(which-1);next.onclick=()=>show(which+1);
   v.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='ArrowRight')show(which+1);if(e.key==='ArrowLeft')show(which-1);if(e.key==='Escape'){e.preventDefault();v.close()}});
   v.onclick=e=>{if(e.target===v)v.close()};
   v.addEventListener('close',()=>{v.remove();btn.focus({preventScroll:true})},{once:true});
   document.body.appendChild(v);show(which);v.showModal();
 });

 if(q)filter();
 const calc=$('.gx-calc');if(calc)calc.oninput=()=>{const [sale,cost,fees]=all('.gx-calc input').map(t=>t.valueAsNumber),fmt=n=>n.toLocaleString('en-US',{maximumFractionDigits:2});$('output').textContent=[sale,cost,fees].every(n=>Number.isFinite(n)&&n>=0)?'Net profit '+fmt(sale-cost-fees)+' · Break-even '+fmt(cost+fees):'Enter three non-negative amounts.'};
 }
};
window.mountGameNotes=boot;boot();
})();
