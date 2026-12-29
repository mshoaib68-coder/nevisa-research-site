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
 ['hadith','اعتبارسنجی حدیث و رجال','نقد الحديث وعلم الرجال','hadith criticism',[22,39,41,44,45,49,51,53,281]],
 ['jurisprudence','اجتهاد، اصول فقه و اخباری‌گری','الاجتهاد وأصول الفقه والأخبارية','principles of jurisprudence',[46,48,134,255,288,289]],
 ['interpretation','تفسیر و فهم قرآن','تفسير القرآن وفهمه','quranic interpretation',[52,57,59,133,138,242,256,257,304]],
 ['scripture','مطالعهٔ تطبیقی متون دینی','الدراسة المقارنة للنصوص الدينية','comparative scripture',[1,2,3,4,5,52]],
 ['movements','بابیه، شیخیه و بهائیت','البابية والشيخية والبهائية','religious movements',[7,8,11,12,13,14,47]],
 ['sufism','تاریخ و اصطلاحات تصوف','تاريخ التصوف ومصطلحاته','sufism',[18,19,34,37,126,171,228,244,307]],
 ['iran-history','تاریخ ایران و حکومت‌ها','تاريخ إيران ونظم الحكم','iranian history',[23,37,156,159,160,196,202,221,223,224,247,271,299]],
 ['history-method','نقد روایت تاریخی','نقد الرواية التاريخية','historiography',[40,161,192,193,194,247,259,265,271,285,286,293,295]],
 ['war','جنگ در تاریخ و روایت','الحرب في التاريخ والسرد','war and narrative',[74,180,213,218,265,285,286]],
 ['politics','قدرت و اندیشهٔ سیاسی','السلطة والفكر السياسي','political thought',[24,86,135,162,163,165,168,251,297]],
 ['knowledge','شناخت، عقل و ذهن','المعرفة والعقل والذهن','epistemology',[21,36,56,166,186,200,222,268,272,279,287,316]],
 ['philosophy','تاریخ و آموزش فلسفه','تاريخ الفلسفة وتعليمها','history of philosophy',[21,130,146,176,205,212]],
 ['language','زبان، معنا و ارتباط','اللغة والدلالة والتواصل','language and communication',[51,92,166,195,215,220,266,273]],
 ['poetics','زبان شعر و نقد ادبی','لغة الشعر والنقد الأدبي','literary criticism',[54,88,91,92,101,102,164,227,235,245,282,284,303]],
 ['verse','شعر کلاسیک فارسی','الشعر الفارسي الكلاسيكي','classical persian poetry',[29,30,102,136,143,150,198]],
 ['rumi','آثار و زندگی مولوی','آثار جلال الدين الرومي وحياته','rumi',[29,30,142,143,198,307]],
 ['children-lit','ادبیات و تصویرگری کودک','أدب الأطفال ورسوم الكتب','children’s literature',[68,69,70,71,72,73,104,211,217]],
 ['family','روابط خانوادگی در داستان','العلاقات الأسرية في القصة','family in fiction',[25,26,114,187,230,236,237,290,294]],
 ['historic-fiction','رمان تاریخی','الرواية التاريخية','historical fiction',[77,79,80,81,82,83,84,122,123,124,130,179,203,206,207,223,224,233,278,311]],
 ['letters','نامه و نامه‌نگاری','الرسائل والمراسلات','correspondence',[76,149,196,241]],
 ['memoir','خاطره و خودزندگی‌نامه','المذكرات والسيرة الذاتية','memoir',[103,128,129,184,213,214,232]],
 ['science','تاریخ علم و اندیشهٔ علمی','تاريخ العلم والفكر العلمي','science and ideas',[55,167,205,268,283,318]],
 ['learning','تعلیم، تربیت و یادگیری','التربية والتعلم','education and learning',[172,178,216,231,239,241,254,267,274,279,309]],
 ['research','پژوهش، نگارش و ویرایش علمی','البحث والكتابة والتحرير الأكاديمي','academic writing',[170,177,189,229]],
 ['tests','منابع و آزمون‌های آموزشی','المراجع والاختبارات التعليمية','educational testing',[117,118,119,120,144,151,152,153,157,314]],
 ['psyche','انتخاب و رفتار فردی','الاختيار والسلوك الفردي','choice and behavior',[115,116,140,188,197,225,269,280,298]],
 ['psychology','هیجان و سلامت روان','الانفعالات والصحة النفسية','mental health',[116,140,172,173,183,188,226]],
 ['growth','خودشناسی و رشد اخلاقی','معرفة الذات والنمو الأخلاقي','self knowledge',[239,240,241,243,252,253]],
 ['mahdi','مهدویت و مدعیان قائمیت','المهدوية ومدّعو القائمية','mahdism',[9,10,17,281]],
 ['imamiyya','امامت و تاریخ تشیع','الإمامة وتاريخ التشيع','imamism and shia history',[17,32,39,40,41,45,50,238,285,286]],
 ['prophecy','نبوت و وحی','النبوّة والوحي','revelation and prophethood',[52,57,139,141]],
 ['divinity','خداشناسی و حدود معرفت','معرفة الله وحدود المعرفة','knowledge of god',[16,36,43,56,204,256,287,318]],
 ['mysticism','نقد و بررسی جریان‌های عرفانی','دراسة التيارات العرفانية ونقدها','religious mysticism',[20,34,35,228,244]],
 ['texts','روش فهم متون دینی','مناهج فهم النصوص الدينية','religious hermeneutics',[51,59,133,242,258,260,281]],
 ['reference','دانشنامه‌ها و فرهنگ‌های تخصصی','الموسوعات والمعاجم المتخصصة','encyclopedias and dictionaries',[32,54,86,93,94,95,96,97,98,99,105,106,107,108,109,110,171,301]],
 ['biography','زندگی‌نامه و سرگذشت‌نگاری','التراجم والسير','biography',[15,28,32,44,49,137,142,201,205,219,259,278,283,293]],
 ['social-change','تحول اجتماعی و نقد تمدن','التحوّل الاجتماعي ونقد الحضارة','social change',[6,47,90,155,158,271,297]],
 ['technology','علم، فناوری و آیندهٔ انسان','العلم والتقنية ومستقبل الإنسان','science and technology',[113,125,155,186]],
 ['women','زنان و نقش‌های اجتماعی','المرأة والأدوار الاجتماعية','women and society',[25,26,154,174,218]],
 ['fiction','داستان‌نویسی معاصر ایران','السرد الإيراني المعاصر','contemporary iranian fiction',[25,26,38,61,62,63,64,65,67,78,85,87,88,111,121,125,127,131,132,292,296,305]],
 ['short','داستان کوتاه و حکایت','القصة القصيرة والحكاية','short stories',[33,63,85,131,169,209,292]],
 ['drama','نمایشنامه و قصهٔ نمایشی','المسرح والحكاية الدرامية','drama',[66,181]],
 ['justice','عدالت و داوری در داستان','العدالة والحكم الأخلاقي في السرد','justice in fiction',[67,181,182,185,236,237,302]],
 ['institutions','فرد و نهادهای قدرت در ادبیات','الفرد ومؤسسات السلطة في الأدب','power in literature',[145,164,181,182,277,312]],
 ['love','عشق و دلبستگی در ادبیات','الحب والتعلّق في الأدب','love in literature',[61,76,114,179,208,230,290,294,311,317]],
 ['essay','جستار و نثر شخصی','المقالة الأدبية والنثر الذاتي','personal essays',[100,169,178,190]],
 ['modern-verse','شعر معاصر فارسی','الشعر الفارسي الحديث','modern persian poetry',[89,91,102,104,235,245,284]],
 ['narrator','صدا و زاویهٔ دید در داستان','صوت الراوي ووجهة النظر في القصة','narrative perspective',[132,148,182,185,199,302,305,317]],
 ['resilience','پایداری و مواجهه با دشواری','الصمود ومواجهة الشدائد','perseverance',[75,199,213]],
 ['selfhelp','عادت‌ها و خودیاری','العادات ومساعدة الذات','self help',[27,183,188,191,197,234,269,270,273,274,275,276,279,291,306,308,310]],
 ['wisdom','اخلاق و حکمت عملی','الأخلاق والحكمة العملية','practical wisdom',[101,178,190,210,313,315]],
 ['medical-texts','اصطلاحات و دیدگاه‌های طب سنتی','مصطلحات الطب التقليدي وآراؤه','traditional medicine texts',[246,248,249,250,262,263,264]],
 ['imagery','تصویر و زبان در ادبیات فارسی','الصورة واللغة في الأدب الفارسي','imagery and language in persian literature',[63,89,92,102,104,235,284]],
 ['portraits','بازآفرینی چهره‌های اسطوره‌ای و تاریخی','إعادة تصوير الشخصيات الأسطورية والتاريخية','historical and mythological figures in literature',[65,122,123,124,148,203,219,278]],
 ['debates','نقد و مناقشه در اندیشهٔ دینی معاصر','النقد والجدل في الفكر الديني المعاصر','contemporary religious debates',[16,20,57,58,60,316]],
 ['business','زندگی حرفه‌ای و کارآفرینی','الحياة المهنية وريادة الأعمال','entrepreneurship',[31,112,128,129,147,175,214,274,275]],
 ['quran-history','تاریخ قرآن و مطالعات خاورشناسی','تاريخ القرآن والدراسات الاستشراقية','history of quranic studies',[60,260,261]],
 ['early-islam','سیره و تاریخ صدر اسلام','السيرة وتاريخ صدر الإسلام','early Islamic history',[247,265,285,286]],
 ['conversation','تحلیل گفت‌وگو و برداشت مخاطب','تحليل الحوار وفهم المخاطب','conversation analysis',[266,272,284]],
 ['behavior','شخصیت و تبیین رفتار','الشخصية وتفسير السلوك','personality psychology',[266,280,283,298]],
 ['attention','توجه، حافظه و یادگیری','الانتباه والذاكرة والتعلّم','attention and memory',[274,279]],
 ['organization','برنامه‌ریزی و مدیریت زمان','التخطيط وإدارة الوقت','time management',[269,274,275,276,310]],
 ['health-culture','فرهنگ سلامت و باورهای عمومی','ثقافة الصحّة والمعتقدات الشائعة','health beliefs',[262,263,264,270]],
 ['archaeology','باستان‌شناسی و تحول انسان','علم الآثار وتطوّر الإنسان','human evolution',[268]],
 ['anatomy','کالبدشناسی و آموزش ورزشی','علم التشريح والتعليم الرياضي','sports anatomy',[267]],
 ['dystopia','تمثیل سیاسی و ادبیات پادآرمان‌شهری','الرمز السياسي وأدب الديستوبيا','dystopian fiction',[135,277]],
 ['life-writing','چهره‌نگاری و زندگی‌نامهٔ ادبی','التراجم والسيرة الأدبية','literary biography',[91,259,278]],
 ['critique','روش نقد و ارزیابی شواهد','مناهج النقد وتقويم الشواهد','evidence evaluation',[53,60,260,281,282]]
];
const az=new Intl.Collator('fa',{numeric:true});
const bookOrder=(a,b)=>az.compare(a.title,b.title)||az.compare(a.id,b.id);
const keyFor=id=>'book-'+String(id).padStart(2,'0');
const byTopic=new Map(topicRows.flatMap(([key,fa,ar,en,ids])=>[fa,ar,en].map(term=>[normalize(term),new Set(ids.map(keyFor))])));
// Preserve all published fragment identifiers even if the next import changes row order.
const legacyCategories=['ادیان و فرق','علوم عقلی','تاریخ و جغرافیا','عقاید','علوم حدیث','ادبیات','علوم جدید','سیره','قرآنی','معاجم','فقه','سیاسی','اخلاق','مجله‌ها','اصول فقه'];
function categoryKey(label){
 const i=legacyCategories.indexOf(label);
 if(i!==-1)return 'category-'+(i+1);
 // Stable numeric suffix for future labels. An actual collision fails the group check.
 let hash=2166136261;
 for(const c of label.normalize('NFC'))hash=Math.imul(hash^c.codePointAt(0),16777619);
 return 'category-'+(1000+(hash>>>0));
}
function crossIndex(books){
 const records=new Map(books.map(b=>[b.id,b])),byBook=new Map(books.map(b=>[b.id,[]]));
 const topics=[],authors=[],categories=[],seen=new Set();
 const append=(out,key,fa,ar,items,kind)=>{
  if(!items.length)return;
  if(seen.has(key)||new Set(items.map(b=>b.id)).size!==items.length)throw Error('Duplicate library group '+key);
  seen.add(key);
  const group={key,fa,ar,kind,items:[...items].sort(bookOrder)};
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
 for(const [cat,items] of cats)append(categories,categoryKey(cat),cat,cat,items,'category');
 for(const groups of [topics,authors,...byBook.values()])groups.sort((a,b)=>az.compare(a.fa,b.fa));
 return {byBook,topics,authors,categories};
}

function rank(books,query,category='همه'){
 // Resolve a public source locally. Do not load a pasted URL or treat an unrelated link as keywords.
 const raw=String(query||'').trim().replace(/[\u200e\u200f\u2066-\u2069]/g,'').replace(/[۰-۹٠-٩]/g,c=>String(c.charCodeAt(0)%16));
 const post=raw.match(/^(?:(?:https?:\/\/)?t\.me\/(?:s\/)?)?@?nevisalibrary\/([1-9]\d*)\/?(?:[?#][^\s]*)?$/i);
 if(post){
  const source='https://t.me/NevisaLibrary/'+post[1];
  return books.filter(b=>(category==='همه'||b.cat===category)&&b.link===source);
 }
 if(/^(?:https?:\/\/|t\.me\/|@?nevisalibrary\/)/i.test(raw))return [];
 const q=normalize(query).replace(/(^| )(?:عین صاد|عینصاد|ع ص|علی صفا[یئ]ی (?:ال)?حا[یئ]ری|صفا[یئ]ی حا[یئ]ری)(?= |$)/gu,'$1علی صفایی حائری');
 const terms=[...new Set(words(q))].slice(0,24),expanded=groups.filter(g=>g.some(x=>contains(q,x)));
 // An equivalent subject phrase can satisfy its own words only. For example
 // "Islamic jurisprudence" matches فقه but a surname still needs a match.
 const synonyms=terms.map(term=>expanded.filter(group=>group.some(alias=>contains(q,alias)&&contains(alias,term))));
 let list=books.filter(b=>category==='همه'||b.cat===category);
 if(!q)return list;
 const facet=byTopic.get(q);
 if(facet)return list.filter(b=>facet.has(b.id)).sort(bookOrder);
 // Keep title + author lookups independent of word order, spacing and ZWNJ.
 // Compare entire normalized components, never one common word in the blurb.
 const compact=q.replaceAll(' ','');
 const lookup=q.replace(/^(?:کتاب|book) +/u,'').replaceAll(' ','');
 const byName=(value,t,a)=>value===t+a||value===a+t;
 const pair=list.filter(b=>{
  const f=fields(b);
  if(!f.author||!f.title)return false;
  const t=f.title.replaceAll(' ',''),a=f.author.replaceAll(' ','');
  if(byName(compact,t,a)||byName(lookup,t,a))return true;
  // Accept the whole last name only alongside a complete title. Never
  // promote a suffix of an unrelated author's name or a lone given name.
  const surname=f.author.split(' ').at(-1);
  return surname.length>=3&&surname!==a&&byName(lookup,t,surname);
 });
 if(pair.length)return pair.sort(bookOrder);
 // A title may itself start with کتاب. Preserve literal title matches.
 const literal=list.filter(b=>fields(b).title.replaceAll(' ','')===compact);
 if(literal.length)return literal.sort(bookOrder);
 if(lookup!==compact){
  const named=list.filter(b=>fields(b).title.replaceAll(' ','')===lookup);
  if(named.length)return named.sort(bookOrder);
 }
 // Use explicit bibliographic fields for edited works and subtitles. A
 // contributor's role stays distinct from the byline and the author index.
 const labels=list.filter(b=>{
  const f=fields(b);
  const main=normalize(b.title.split(/[؛:]/u,1)[0]).replaceAll(' ','');
  const editor=normalize(b.editor);
  if((main&&main===lookup)||(editor&&editor===q))return true;
  if(!main||!lookup.includes(main))return false;
  const people=[f.author,editor,...(b.contributors||[]).map(normalize)];
  return people.some(name=>{
   if(!name)return false;
   const family=name.split(' ').at(-1);
   return byName(lookup,main,name.replaceAll(' ',''))||
    (family.length>=3&&byName(lookup,main,family));
  });
 });
 if(labels.length)return labels.sort(bookOrder);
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
  // Ranking alone cannot fix a false attribution. Discard partial hits when
  // a multi-word query has unmatched words, preserving joined spellings.
  if(score>0||expanded.length){
   if(terms.length>1&&exact<terms.length){
    const text=[f.title,f.author,f.body,f.cat].join(' ').replaceAll(' ','');
    const complete=terms.every((t,k)=>text.includes(t)||synonyms[k].some(g=>f.concepts.has(g)));
    if(!complete)return {b,i,score:0};
   }
  }
  for(const g of expanded)if(f.concepts.has(g))score+=4;
  return {b,i,score};
 }).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||a.i-b.i).map(x=>x.b);
}
// Disable ordered suggestions on previously cached copies of the home page.
return {normalize,rank,crossIndex,bookOrder,related:()=>[]};
});
