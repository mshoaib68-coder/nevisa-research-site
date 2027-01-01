'use strict';
(() => {
 const byId=id=>document.getElementById(id);
 const all=sel=>[...document.querySelectorAll(sel)];
 const root=byId('papers'), q=byId('paper-q'), author=byId('author');
 const tabs=all('#topics button'), groups=all('.group');
 const fa=n=>n.toLocaleString('fa-IR');
 const norm=v=>v.toLowerCase().normalize('NFKD').replace(/[ىئي]/g,'ی').replace(/ك/g,'ک')
   .replace(/[ةۀ]/g,'ه').replace(/[٠-٩۰-۹]/g,c=>String(c.charCodeAt(0)%16))
   .replace(/[^\p{Letter}\p{Number}]/gu,'');
 const names=JSON.parse(root.dataset.names);
 const byName=new Map(names.flatMap(([slug,...aliases],i)=>aliases.map(s=>[norm(s),String(i)])));
 const paths=names.map(row=>row[0]);
 const cards=all('[data-publication-type]').map(node=>{
   const note=node.querySelector('.note-match');
   const people=[...node.querySelectorAll('.authors a')].map(a=>a.dataset.person);
   const text=norm([...node.querySelectorAll('.tag,h3,.authors,.paper-question,.meta')].map(n=>n.textContent).join(' ')+
       ' '+node.querySelector('.read').dataset.search);
   return {node,topic:node.closest('.group').dataset.topic,people,text,note,reading:norm(note.querySelector('span').textContent)};
 });
 let topic='all';
 function filter(){
   let input=q.value.trim();
   const suffix=input.replace(/^(?:مقالات(?:\s+الباحث)?|مقاله‌های|آثار|اثار|مؤلفات|articles by|papers by)\s+/iu,'');
   if(suffix!==input&&[...byName.keys()].some(key=>norm(suffix).startsWith(key)))input=suffix;
   const person=byName.get(norm(input));
   const words=person===undefined?input.split(/\s+/).map(norm).filter(Boolean):[];
   const who=author.value;
   const focus=who==='all'?(person??root.dataset.owner):who;
   let count=0;
   const sums={all:0};
   for(const item of cards){
     const ok=(who==='all'||(who==='both'?item.people.length===2:item.people.includes(who)))&&
       (person===undefined||item.people.includes(person))&&
       words.every(w=>item.text.includes(w)||item.reading.includes(w));
     if(ok){sums.all++;sums[item.topic]=(sums[item.topic]||0)+1}
     item.node.hidden=!ok||(topic!=='all'&&topic!==item.topic);
     item.note.hidden=item.node.hidden||words.every(w=>item.text.includes(w));
     if(!item.node.hidden)count++;
   }
   for(const b of tabs){
     b.setAttribute('aria-pressed',String(topic===b.dataset.topic));
     b.querySelector('small').textContent=fa(sums[b.dataset.topic]||0);
   }
   for(const g of groups)g.hidden=!g.querySelector('article:not([hidden])');
   // Only show curated examples when the author's whole group is in scope.
   for(const g of all('.focus,.active-bio')){
     g.hidden=!count||words.length>0||(g.dataset.for??root.dataset.owner)!==focus;
   }
   byId('empty').hidden=!!count;
   byId('paper-count').textContent=fa(count)+' مقاله از '+fa(cards.length);
 }
 function reset(){q.value='';author.value='all';topic='all'}
 // The fragment survives refresh, copy and back navigation without sending a search to the server.
 function reflect(){
   filter();
   const params=new URLSearchParams();
   const who=author.value;
   if(who!=='all')params.set('author',paths[who]||who);
   if(topic!=='all')params.set('topic',topic);
   if(q.value.trim())params.set('q',q.value.trim());
   const route=who==='both'&&topic==='all'&&!params.has('q')?'shared':
     who==='all'&&topic!=='all'&&!params.has('q')?'subject-'+topic:
     'papers'+(params.toString()?'?'+params:'');
   if(location.hash!=='#'+route)history.replaceState(history.state,'','#'+route);
 }
 function route(){
   const hash=location.hash.slice(1), target=byId(hash);
   if(target&&hash.startsWith('paper-')&&target.closest('article')){
     reset();filter();target.closest('article').scrollIntoView();return;
   }
   if(hash==='shared'||hash==='papers'||hash.startsWith('papers?')||/^subject-[1-5]$/.test(hash)){
     reset();
     const params=new URLSearchParams(hash.split('?')[1]||'');
     const key=hash==='shared'?'both':params.get('author');
     const pick=key==='both'?'both':String(paths.indexOf(key));
     if([...author.options].some(o=>o.value===pick))author.value=pick;
     const t=hash.startsWith('subject-')?hash.slice(8):params.get('topic');
     const button=tabs.find(b=>b.dataset.topic===t);
     if(button)topic=t;
     q.value=params.get('q')||'';
     filter();root.scrollIntoView({block:'start'});
     (button||(hash==='shared'?author:root)).focus({preventScroll:true});
   }else{
     reset();filter();
   }
 }
 for(const b of tabs)b.onclick=()=>{topic=b.dataset.topic;reflect()};
 for(const b of all('[data-reset]'))b.onclick=()=>{reset();reflect();q.focus()};
 q.addEventListener('input',reflect);
 author.onchange=reflect;
 all('a.jump,a.joint').forEach(a=>a.addEventListener('click',evt=>{
   if(!evt.ctrlKey&&!evt.metaKey&&!evt.shiftKey&&!evt.altKey&&a.hash&&a.hash===location.hash){
     evt.preventDefault();route();
   }
 }));
 byId('filters').hidden=false;byId('topics').hidden=false;
 window.addEventListener('hashchange',route);
 window.addEventListener('pageshow',event=>{if(!event.persisted)filter()});
 route();
})();
