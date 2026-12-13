/* Public catalog discovery only. No private corpus, credentials, network or tracking. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.NEVISA_DISCOVERY=api;})(typeof window==='object'?window:globalThis,function(){
'use strict';
const normalize=s=>String(s||'').normalize('NFKC').replace(/[۰-۹٠-٩]/g,c=>String(c.charCodeAt(0)%16)).replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/[أإآ]/g,'ا').replace(/[\u064b-\u065f\u0670\u0640\u202a-\u202e\u2066-\u2069]/g,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const groups=[
 ['فقه','الفقه','فقهای','فقها','fiqh','islamic jurisprudence'],
 ['اصول فقه','أصول الفقه','usul al fiqh','principles of jurisprudence'],
 ['اجتهاد','الاجتهاد','مجتهد','ijtihad'],
 ['قرآن','قرآنی','القرآن','quran','koran'],
 ['تفسیر','تفسير','tafsir','quranic exegesis'],
 ['حدیث','احادیث','الحديث','hadith'],
 ['رجال','علم الرجال','isnad'],
 ['عقاید','علم کلام','علم الكلام','theology'],
 ['فلسفه','الفلسفة','philosophy'],
 ['عرفان','تصوف','التصوف','sufism','mysticism'],
 ['امامیه','شیعه','الشيعة','imami','shiism'],
 ['اهل سنت','أهل السنة','sunni'],
 ['تاریخ','التاريخ','history'],
 ['ادبیات','الأدب','literature'],
 ['رمان','رواية','novel'],
 ['شعر','الشعر','poetry'],
 ['روان شناسی','روانشناسی','علم النفس','psychology'],
 ['علوم شناختی','العلوم المعرفية','cognitive science'],
 ['روش تحقیق','روش پژوهش','مناهج البحث','research methods','research methodology'],
 ['هوش مصنوعی','الذكاء الاصطناعي','artificial intelligence','machine learning'],
 ['سیاست','علوم سیاسی','السياسة','political science','politics'],
 ['حقوق','القانون','law'],
 ['آموزش و پرورش','آموزش‌وپرورش','التعليم','education'],
 ['دانشنامه','دایرةالمعارف','دایره المعارف','الموسوعة','encyclopedia']
].map(xs=>[...new Set(xs.map(normalize))]);
const stop=new Set('از به در با که را و یا برای درباره این آن کتاب منابع منبع چگونه چیست the of and for in about book books what is a an في من عن و على كتاب'.split(' '));
const words=s=>normalize(s).split(' ').filter(x=>x.length>1&&!stop.has(x));
const contains=(hay,needle)=>!!needle&&(' '+hay+' ').includes(' '+needle+' ');
const fieldCache=new WeakMap();
const fields=b=>{if(!fieldCache.has(b)){const f={title:normalize(b.title),author:normalize(b.author),body:normalize([b.descriptionFa,b.descriptionAr].join(' ')),cat:normalize(b.cat)};f.concepts=new Set(groups.filter(g=>groupHits(f,g)));f.titleWords=new Set(words(b.title));fieldCache.set(b,f);}return fieldCache.get(b);};
const groupHits=(f,g)=>g.some(t=>contains(f.title,t)||contains(f.body,t)||contains(f.cat,t));
function rank(books,query,category='همه'){
 const q=normalize(query).replace(/(^| )(?:عین صاد|عینصاد|ع ص|علی صفائی حائری|علی صفایی حایری|علی صفائی حایری|علی صفایی حائری|صفائی حائری)(?= |$)/gu,'$1علی صفایی حائری');
 const terms=[...new Set(words(q))].slice(0,12),expanded=groups.filter(g=>g.some(x=>contains(q,x)));
 let list=books.filter(b=>category==='همه'||b.cat===category);
 if(!q)return list;
 // A specific title, author or multi-word title fragment beats partial token matches.
 // Preserve the expanded multilingual search when the literal phrase is absent.
 if(q.includes('علی صفایی حائری')){
  const fragment=q.replace('علی صفایی حائری','').trim();
  list=list.filter(b=>fields(b).author==='علی صفایی حائری'&&(!fragment||fields(b).title.includes(fragment)));
 }
 const specific=list.filter(b=>{
  const f=fields(b);
  return f.title===q||f.author===q||(terms.length>=2&&(contains(f.title,q)||contains(f.author,q)));
 });
 if(specific.length)list=specific;
 return list.map((b,i)=>{
  const f=fields(b);let score=0,exact=0;
  if(f.title===q)score+=80;
  else if(f.title.includes(q))score+=20;
  else if(q.length>=3&&f.title.replaceAll(' ','').includes(q.replaceAll(' ','')))score+=18;
  if(f.author.includes(q))score+=16;
  else if(q.length>=3&&f.author.replaceAll(' ','').includes(q.replaceAll(' ','')))score+=14;
  if(f.body.includes(q))score+=8;
  if(f.cat===q)score+=7;
  for(const t of terms){let hit=false;for(const [k,w] of [['title',5],['author',4],['body',2],['cat',2]])if(contains(f[k],t)){score+=w;hit=true;}if(hit)exact++;}
  // Do not let a single generic word dominate a multi-term query.
  if(terms.length>1&&exact===1&&expanded.length===0)score*=0.35;
  for(const g of expanded)if(f.concepts.has(g))score+=4;
  return {b,i,score};
 }).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||a.i-b.i).map(x=>x.b);
}
function related(books,b,limit=3){
 const f=fields(b),terms=new Set(words(b.title+' '+b.descriptionFa+' '+b.descriptionAr)),matched=[...f.concepts];
 return books.filter(x=>x.id!==b.id&&x.link!==b.link).map(x=>{
  const a=fields(x),shared=matched.filter(g=>a.concepts.has(g)).length;
  const overlap=[...a.titleWords].filter(t=>terms.has(t)).length;
  const author=!!f.author&&a.author===f.author;
  const same=x.cat===b.cat;
  return {b:x,score:shared*3+overlap*2+(author?5:0)+(same?1:0),strong:shared||overlap||author};
 }).filter(x=>x.strong&&x.score>=3).sort((a,b)=>b.score-a.score||a.b.id.localeCompare(b.b.id)).slice(0,limit).map(x=>x.b);
}
return {normalize,rank,related};
});
