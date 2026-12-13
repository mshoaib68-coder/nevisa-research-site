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
// Cross-index of public works. Each inclusion is editorial and bound to a stable catalog id.
// Terms describe subjects or literary forms, never prerequisites, rankings or citations.
const topicRows=[
 ['bibliography','کتاب‌شناسی و منبع‌شناسی','الببليوغرافيا وحصر المصادر','bibliography',[13,14,42,60]],
 ['hadith','اعتبارسنجی حدیث و رجال','نقد الحديث وعلم الرجال','hadith criticism',[22,39,41,44,45,49,51,53]],
 ['jurisprudence','اجتهاد، اصول فقه و اخباری‌گری','الاجتهاد وأصول الفقه والأخبارية','principles of jurisprudence',[46,48,134,255]],
 ['interpretation','تفسیر و فهم قرآن','تفسير القرآن وفهمه','quranic interpretation',[52,57,133,138,242,256,257]],
 ['scripture','مطالعهٔ تطبیقی متون دینی','الدراسة المقارنة للنصوص الدينية','comparative scripture',[1,2,3,4,5,52]],
 ['movements','بابیه، شیخیه و بهائیت','البابية والشيخية والبهائية','religious movements',[7,8,12,14,47]],
 ['sufism','تاریخ و اصطلاحات تصوف','تاريخ التصوف ومصطلحاته','sufism',[18,19,126,171,228,244]],
 ['iran-history','تاریخ ایران و حکومت‌ها','تاريخ إيران ونظم الحكم','iranian history',[23,156,160,196,202,221,223,224,247]],
 ['history-method','نقد روایت تاریخی','نقد الرواية التاريخية','historiography',[40,161,192,193,194]],
 ['war','جنگ در تاریخ و روایت','الحرب في التاريخ والسرد','war and narrative',[74,180,213,218]],
 ['politics','قدرت و اندیشهٔ سیاسی','السلطة والفكر السياسي','political thought',[24,86,135,162,163,165,168,251]],
 ['knowledge','شناخت، عقل و ذهن','المعرفة والعقل والذهن','epistemology',[21,36,56,166,186,200,222]],
 ['philosophy','تاریخ و آموزش فلسفه','تاريخ الفلسفة وتعليمها','history of philosophy',[21,130,146,176,205,212]],
 ['language','زبان، معنا و ارتباط','اللغة والدلالة والتواصل','language and communication',[51,92,166,195,215,220]],
 ['poetics','زبان شعر و نقد ادبی','لغة الشعر والنقد الأدبي','literary criticism',[54,91,92,102,164,245]],
 ['verse','شعر کلاسیک فارسی','الشعر الفارسي الكلاسيكي','classical persian poetry',[29,30,102,136,143,150,198]],
 ['rumi','آثار و زندگی مولوی','آثار جلال الدين الرومي وحياته','rumi',[29,30,142,143,198]],
 ['children-lit','ادبیات و تصویرگری کودک','أدب الأطفال ورسوم الكتب','children’s literature',[68,70,72,73,104,211]],
 ['family','روابط خانوادگی در داستان','العلاقات الأسرية في القصة','family in fiction',[25,26,114,230,236,237]],
 ['historic-fiction','رمان تاریخی','الرواية التاريخية','historical fiction',[77,79,80,81,82,83,84,122,123,124,130,179,206,207,223,224,233]],
 ['letters','نامه و نامه‌نگاری','الرسائل والمراسلات','correspondence',[76,149,196,241]],
 ['memoir','خاطره و خودزندگی‌نامه','المذكرات والسيرة الذاتية','memoir',[103,128,129,184,213,214,232]],
 ['science','تاریخ علم و اندیشهٔ علمی','تاريخ العلم والفكر العلمي','science and ideas',[55,167,205]],
 ['learning','تعلیم، تربیت و یادگیری','التربية والتعلم','education and learning',[178,216,231,239,241]],
 ['research','پژوهش، نگارش و ویرایش علمی','البحث والكتابة والتحرير الأكاديمي','academic writing',[170,177,189,229]],
 ['tests','منابع و آزمون‌های آموزشی','المراجع والاختبارات التعليمية','educational testing',[117,118,119,120,144,151,152,153,157]],
 ['psyche','انتخاب و رفتار فردی','الاختيار والسلوك الفردي','choice and behavior',[115,116,140,188,197,225]],
 ['psychology','هیجان و سلامت روان','الانفعالات والصحة النفسية','mental health',[116,140,173,183,188,226]],
 ['growth','خودشناسی و رشد اخلاقی','معرفة الذات والنمو الأخلاقي','self knowledge',[239,240,241,243,252,253]],
 ['business','زندگی حرفه‌ای و کارآفرینی','الحياة المهنية وريادة الأعمال','entrepreneurship',[31,112,128,129,147,175,214]]
];
const az=new Intl.Collator('fa',{numeric:true});
const keyFor=id=>'book-'+String(id).padStart(2,'0');
const byTopic=new Map(topicRows.flatMap(([key,fa,ar,en,ids])=>[fa,ar,en].map(term=>[normalize(term),new Set(ids.map(keyFor))])));
function crossIndex(books){
 const records=new Map(books.map(b=>[b.id,b])),byBook=new Map(books.map(b=>[b.id,[]]));
 const topics=[],authors=[],categories=[],seen=new Set();
 const append=(out,key,fa,ar,items,kind)=>{
  if(!items.length)return;
  if(seen.has(key)||new Set(items.map(b=>b.id)).size!==items.length)throw Error('Duplicate library group '+key);
  seen.add(key);
  const group={key,fa,ar,kind,items:[...items].sort((a,b)=>az.compare(a.title,b.title)||a.id.localeCompare(b.id))};
  out.push(group);for(const b of items)byBook.get(b.id).push(group);
 };
 for(const [key,fa,ar,,ids] of topicRows)append(topics,'topic-'+key,fa,ar,ids.map(n=>records.get(keyFor(n))).filter(Boolean),'topic');
 const writers=new Map(),cats=new Map();
 for(const b of books){
  if(!cats.has(b.cat))cats.set(b.cat,[]);
  cats.get(b.cat).push(b);
  if(!b.author?.trim()||b.author==='جمعی از نویسندگان')continue;
  if(!writers.has(b.author))writers.set(b.author,[]);
  writers.get(b.author).push(b);
 }
 for(const [name,items] of writers)if(items.length>1){
  const id=items.map(x=>x.id).sort((a,b)=>az.compare(a,b))[0];
  append(authors,'writer-'+id,name,name,items,'author');
 }
 for(const [cat,items] of cats)append(categories,'category-'+(categories.length+1),cat,cat,items,'category');
 for(const groups of [topics,authors,...byBook.values()])groups.sort((a,b)=>az.compare(a.fa,b.fa));
 return {byBook,topics,authors,categories};
}

function rank(books,query,category='همه'){
 const q=normalize(query).replace(/(^| )(?:عین صاد|عینصاد|ع ص|علی صفا[یئ]ی (?:ال)?حا[یئ]ری|صفا[یئ]ی حا[یئ]ری)(?= |$)/gu,'$1علی صفایی حائری');
 const terms=[...new Set(words(q))].slice(0,12),expanded=groups.filter(g=>g.some(x=>contains(q,x)));
 let list=books.filter(b=>category==='همه'||b.cat===category);
 if(!q)return list;
 const facet=byTopic.get(q);
 if(facet)return list.filter(b=>facet.has(b.id)).sort((a,b)=>az.compare(a.title,b.title));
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
// Disable ordered suggestions on previously cached copies of the home page.
return {normalize,rank,crossIndex,related:()=>[]};
});
