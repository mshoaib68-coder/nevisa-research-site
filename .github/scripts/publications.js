'use strict';
(() => {
 const byId = id => document.getElementById(id);
 const copy = byId('copy');
 if (copy) {
   copy.hidden = false;
   copy.onclick = async () => {
     const target = byId('citation');
     try {
       await navigator.clipboard.writeText(target.innerText);
       byId('notice').textContent = 'استناد کپی شد.';
     } catch {
       const range = document.createRange();
       range.selectNodeContents(target);
       getSelection().removeAllRanges();
       getSelection().addRange(range);
       byId('notice').textContent = 'متن انتخاب شد. از گزینهٔ کپی مرورگر استفاده کنید.';
     }
   };
   return;
 }
 const q = byId('paper-q'), author = byId('author');
 const all = selector => [...document.querySelectorAll(selector)];
 const groups = all('.group'), topics = all('.topics button');
 const fa = n => n.toLocaleString('fa-IR');
 function norm(v){
   return v.toLowerCase().normalize('NFKD').replace(/[ىئي]/g,'ی').replace(/ك/g,'ک')
    .replace(/[ةۀ]/g,'ه').replace(/[٠-٩۰-۹]/g,c=>String(c.charCodeAt(0)%16))
    .replace(/[^\p{Letter}\p{Number}]/gu,'');
 }
 const cards = all('[data-publication-type]').map(node => ({
   node, topic:node.closest('.group').dataset.topic,
   people:[...node.querySelectorAll('.authors a')].map(a=>a.dataset.person),
   text:norm(node.textContent+' '+node.querySelector('.read').dataset.search)
 }));
 let topic = 'all';
 function filter(){
   const words = q.value.split(/\s+/).map(norm).filter(Boolean);
   const who = author.value;
   let count = 0;
   const sums = {all:0};
   for(const item of cards){
     const ok = (who==='all'||(who==='both'?item.people.length===2:item.people.includes(who))) && words.every(w=>item.text.includes(w));
     if(ok){sums.all++;sums[item.topic]=(sums[item.topic]||0)+1}
     item.node.hidden = !ok || (topic!=='all' && topic!==item.topic);
     if(!item.node.hidden)count++;
   }
   for(const b of topics){
     b.setAttribute('aria-pressed',String(topic===b.dataset.topic));
     b.querySelector('small').textContent=fa(sums[b.dataset.topic]||0);
   }
   for(const g of groups)g.hidden=!g.querySelector('article:not([hidden])');
   byId('empty').hidden=!!count;
   byId('paper-count').textContent=fa(count)+' مقاله از '+fa(cards.length);
 }
 function reset(){q.value='';author.value='all';topic='all';filter()}
 for(const b of topics)b.onclick=()=>{topic=b.dataset.topic;filter()};
 for(const el of all('[data-reset]'))el.onclick=()=>{reset();q.focus()};
 q.addEventListener('input',filter);
 author.onchange=filter;
 function reveal(){
   const id=location.hash.slice(1),target=byId(id);
   if(target && id.startsWith('paper-') && target.closest('article')){
     reset();target.closest('article').scrollIntoView();
   }
 }
 byId('filters').hidden=false;
 byId('topics').hidden=false;
 window.addEventListener('hashchange',reveal);
 window.addEventListener('pageshow',filter);
 filter();reveal();
})();
