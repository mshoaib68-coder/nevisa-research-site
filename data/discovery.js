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
// Partner catalog metadata is built from reviewed reader pages. No requests
// to the providers are made until the visitor opens a book.
const onlineData=/* online-data:start */{"hosts":{"e":["مدرسهٔ فقاهت","مدرسة الفقاهة","https://lib.eshia.ir/",""],"s":["المکتبة الشاملة","المكتبة الشاملة","https://shamela.ws/book/",""],"f":["دفتر آیت‌الله سیستانی","مكتب السيد السيستاني","https://www.sistani.org/persian/book/","/"]},"categories":{"quran":["قرآن و تفسیر","القرآن والتفسير","علوم قرآن قرآنی تفسیر تفسير المفسرون قرآن پژوهی quran tafsir koran","برای مقایسهٔ تفاسیر، یک آیه را در دو تفسیر باز کنید. میان معنای واژه، روایت نقل‌شده و دیدگاه مفسر فرق بگذارید.","لمقارنة التفاسير، اختر آية واحدة في تفسيرين وميّز بين شرح المفردة والرواية المنقولة ورأي المفسّر."],"fiqh":["فقه و احکام","الفقه والأحكام","فقهی فقه شیعه فقه اسلامی fiqh احکام فتاوی فتاوا","برای استناد به حکم فقهی، مؤلف، باب و شمارهٔ مسئله را از همان چاپ یادداشت کنید. متن استدلالی و رسالهٔ فتوایی کاربرد متفاوتی دارند.","عند توثيق الحكم الفقهي، سجّل اسم المؤلّف والباب ورقم المسألة من الطبعة نفسها. ميّز بين البحث الاستدلالي والرسالة العمليّة."],"usul":["اصول فقه","أصول الفقه","اصول الفقه اصولی استنباط اصول فقه usul","برای مقایسهٔ دو مبنا، نخست تعریف اصطلاح را در هر کتاب پیدا کنید. سپس دلیلی را که نویسنده برای آن می‌آورد با مثال‌هایش بسنجید.","ابدأ بتعريف المصطلح في كل كتاب، ثم قارن الدليل الذي يعتمده المؤلّف بالأمثلة التي يذكرها."],"law":["حقوق","الحقوق والقانون","قانون قوانین حقوق اسلامی حقوقی law قانون اسلامی","در پژوهش حقوقی، میان نظر مؤلف، مستند فقهی و قانون جاری تفکیک کنید. برای استناد قانونی به متن رسمی و آخرین اصلاحات مراجعه کنید.","ميّز بين رأي المؤلّف ودليله الفقهي والقانون النافذ. ارجع إلى النص الرسمي وآخر تعديلاته عند التوثيق القانوني."],"hadith":["حدیث و رجال","الحديث والرجال","علوم حدیث روايات درایه حدیثی روایات hadith rijal","برای پیگیری یک روایت، از نام باب و چند واژهٔ متمایز متن کمک بگیرید. در ارجاع، شمارهٔ حدیث و مشخصات چاپ را کنار جلد و صفحه بیاورید.","استعن باسم الباب وعبارة مميّزة من متن الحديث. عند التوثيق اذكر رقم الحديث والطبعة والجزء والصفحة."],"kalam":["کلام و عقاید","الكلام والعقائد","عقاید عقائد شیعه امامت کلام اسلامی کلامی theology","پیش از نقل یک دیدگاه اعتقادی، بررسی کنید که عبارت بیان نظر مؤلف است یا نقل دیدگاهی که در ادامه آن را نقد می‌کند.","تحقّق من أنّ العبارة تعبّر عن رأي المؤلّف فقد يكون بصدد نقل قول يناقشه في الفقرات التالية."],"history":["تاریخ و سیره","التاريخ والسيرة","تاریخ اسلام سیره سیرت مطالعات تاریخی history sirah","هنگام سنجش یک گزارش، تاریخ رخداد، زمان نگارش منبع و مأخذی را که نویسنده نام برده است جداگانه ثبت کنید.","دوّن تاريخ الواقعة وزمن تأليف المصدر والمرجع الذي أحال إليه المؤلف كلّاً على حدة."],"society":["اقتصاد و سیاست","الاقتصاد والسياسة","مطالعات اجتماعی اقتصاد اسلامی سیاست سیاسی جامعه حکومت اندیشه سیاسی economics politics","برای بررسی یک مسئلهٔ اجتماعی، ابتدا تعریف مؤلف از مسئله را مشخص کنید. سپس شواهد تاریخی، استدلال فقهی و پیشنهاد اجرایی او را جدا بخوانید.","حدّد المسألة كما صاغها المؤلّف ثم ميّز بين شواهده التاريخية وأدلّته الفقهية ومقترحاته العملية."],"religions":["ادیان و مذاهب","الأديان والمذاهب","فرق مذاهب اسلامی شیعه شناسی ادیان تطبیقی religions","برای مطالعهٔ تطبیقی، سخن هر مکتب را با استناد به متن خود آن مکتب بازسازی کنید و سپس با گزارش نویسندگان دیگر بسنجید.","استعرض رأي كل مذهب بالرجوع إلى نصوصه ثم قارنه بما أورده عنه مؤلفون آخرون."]},"books":[["e12016","quran","الميزان في تفسير القرآن","سید محمدحسین طباطبایی","تفسیر المیزان علامه طباطبایی تفسیر قرآن به قرآن al mizan tabatabai تفسیر المیزان فی تفسیر القرآن"],["e50013","law","نظام حقوق زن در اسلام","مرتضی مطهری","حقوق خانواده زنان مطهری"],["e11005","hadith","الكافي (چاپ اسلامیه)","محمد بن یعقوب کلینی","اصول کافی شیخ کلینی فروع کافی روضه کافی کتب اربعه al kafi kulayni کتاب کافی"],["f26577","fiqh","توضیح المسائل جامع، جلد سوم","دفتر آیت‌الله سید علی حسینی سیستانی","معاملات تجارت خرید و فروش 3 ۱۴۰۳"],["e13058","usul","أصول الفقه (چاپ مکتب الإعلام الإسلامي)","الشيخ محمد رضا المظفر","اصول فقه مظفر محمد رضا مظفر"],["s7798","quran","جامع البيان عن تأويل آي القرآن (تفسير الطبري)","محمد بن جریر طبری","تفسیر طبری جامع البیان الطبري تفسير الطبري ابن جرير"],["e86427","society","اقتصادنا","سید محمدباقر صدر","اقتصادنا شهید صدر اقتصاد اسلامی"],["e10216","kalam","آموزش عقاید","محمدتقی مصباح یزدی","کلام عقاید مصباح یزدی"],["e86527","religions","الشيعة في الإسلام","علامه سید محمدحسین طباطبایی","شیعه در اسلام علامه طباطبایی"],["e15334","history","آثار اسلامي مکّه و مدينه","رسول جعفريان",""],["e12011","quran","تفسير التبيان","شیخ طوسی","التبیان فی تفسیر القرآن محمد بن حسن طوسی تفسیر تبیان"],["s23636","quran","المفردات في غريب القرآن","راغب اصفهانی","مفردات راغب واژه لغت قرآن"],["e11031","quran","آشنایی با قرآن (چاپ صدرا)","مرتضی مطهری","تفسیر مطهری"],["e11025","hadith","وسائل الشيعة (چاپ آل البیت)","شیخ حر عاملی","وسایل الشیعه وسائل الشیعه فقه احکام حدیث فقهی"],["e10226","law","نظریهٔ حقوقی اسلام","محمدتقی مصباح یزدی","فلسفه حقوق"],["s5459","usul","المستصفى","ابوحامد غزالی","مستصفی غزالی"],["e10583","law","آیین کیفری اسلام","اكبر ترابى شهرضايى","حقوق جزا مجازات کیفری"],["e12010","quran","البيان في تفسير القرآن","سید ابوالقاسم خویی","البیان علوم قرآن خوئی"],["e10013","fiqh","الحدائق الناضرة في أحكام العترة الطاهرة","یوسف بحرانی","صاحب حدائق فقه استدلالی"],["f26575","fiqh","توضیح المسائل جامع، جلد اول","دفتر آیت‌الله سید علی حسینی سیستانی","احکام تکلیف تقلید طهارت نماز 1 ۱۴۰۳"],["e86547","fiqh","الفقه على المذاهب الخمسة","محمدجواد مغنیه","فقه تطبیقی مذاهب پنجگانه مغنیه"],["e11008","hadith","بحار الأنوار (چاپ مؤسسة الوفاء)","محمدباقر مجلسی","بحار الانوار علامه مجلسی بحارالانوار bihar"],["s23627","quran","الكشاف عن حقائق غوامض التنزيل وعيون الأقاويل في وجوه التأويل","زمخشری","تفسیر کشاف زمخشری"],["s23635","quran","مفاتيح الغيب (التفسير الكبير)","فخر رازی","تفسیر کبیر فخر رازی مفاتیح الغیب"],["e11021","hadith","من لا يحضره الفقيه","شیخ صدوق","من لایحضره الفقیه ابن بابویه کتب اربعه فقه"],["f26576","fiqh","توضیح المسائل جامع، جلد دوم","دفتر آیت‌الله سید علی حسینی سیستانی","احکام روزه 2 ۱۴۰۳"],["f26578","fiqh","توضیح المسائل جامع، جلد چهارم","دفتر آیت‌الله سید علی حسینی سیستانی","روابط اجتماعی خانواده ازدواج 4 ۱۴۰۳"],["s8180","usul","الرسالة","محمد بن ادریس شافعی","الرساله شافعی"],["e11002","hadith","الاستبصار","شیخ طوسی","کتب اربعه استبصار محمد بن حسن شیخ طوسی فقه"],["e26241","quran","آشنایی با تفاسیر و روش‌های تفسیری","حیدر فوقانی",""],["e71738","quran","آلاء الرحمن فى تفسير القرآن","الشيخ محمد جواد البلاغي","تفسیر بلاغی"],["e10543","quran","آیات مشکلهٔ قرآن","جعفر سبحانی","تفسیر سبحانی"],["e41793","quran","اتجاهات التفسير في القرن الرابع عشر","فهد بن عبد الرحمن الرومي",""],["e41796","quran","أحكام القرآن للجصاص (تحقیق قمحاوی)","الجصاص",""],["e41800","quran","أحكام القرآن للطحاوي","الطحاوی",""],["e41802","quran","أخلاق أهل القرآن","أبو بكر الآجري",""],["e41805","quran","أسباب النزول (تحقیق حمیدان)","الواحدي",""],["e41810","quran","أسرار ترتيب القرآن","جلال الدين السيوطي",""],["e26395","fiqh","آشنایی با ابواب فقه","محمد اسماعیل نوری",""],["e71743","quran","آيات الأحكام","محمد بن علي الأسترآبادي",""],["e26376","fiqh","احکام آراستگی ظاهری","محمد تقی رکنی",""],["e26379","fiqh","احکام اقتصادی","نعمت‌الله یوسفیان",""],["e26378","fiqh","احکام اقتصادی خانواده","نعمت‌الله یوسفیان","حقوق خانواده"],["e26383","law","احکام حقوقی اسلام","نعمت الله یوسفیان","فقه حقوق"],["e26385","fiqh","احکام خانواده","نعمت‌الله یوسفیان","حقوق خانواده"],["e26388","fiqh","احکام روزه","نعمت الله یوسفیان",""],["e26390","law","احکام قضایی","نعمت‌الله یوسفیان","آیین دادرسی قضا"],["e26391","fiqh","احکام مالی","مرتضی حسینی فاضل","مال مالی حقوق"],["e12399","law","احكام القصاص في الشريعة الاسلامية الغراء","الشيخ جعفر السبحاني","کیفری جزا قصاص"],["e27523","fiqh","أحكام النساء","ناصر مکارم شیرازی",""],["e10628","fiqh","احکام پزشکان و بیماران","محمد فاضل لنکرانی",""],["e27560","fiqh","احکام پزشکی","ناصر مکارم شیرازی",""],["e71966","fiqh","احکام خانواده و آداب ازدواج","سید محمد تقی مدرسی",""],["e13082","usul","آراؤنا في أصول الفقه","السيد تقي الطباطبائي القمي",""],["e86421","usul","آراء حول مبحث الألفاظ في علم الأصول","علي الفاني الأصفهاني",""],["e13055","usul","اصطلاحات الأصول","الشيخ علي المشكيني","اصطلاحات اصول فقه"],["e13083","usul","أصول الاستنباط في أصول الفقه","السيد علي نقي الحيدري",""],["e10613","usul","اصول فقه شیعه","محمد فاضل لنکرانی",""],["e86429","usul","الاجتهاد و التقليد","الشيخ مرتضى الأنصاري",""],["e86437","usul","الاستصحاب","السيد روح الله الخميني",""],["e10986","usul","الاصولية والاخبارية بين الاسماء والواقع","السيد محمد سعيد الحكيم",""],["e80220","usul","الإحكام في أصول الأحكام","ابن حزم",""],["e13004","usul","التذكرة بأصول الفقه","الشيخ المفيد",""],["e86472","usul","الترتب","السيد محمد رضا الشيرازي",""],["e86475","usul","التعادل والترجيح","السيد روح الله الخميني",""],["e86481","usul","التعليقة على فرائد الأصول","محمد بن أحمد قرجه داغي الكماري",""],["e27277","hadith","آسیب‌شناخت حدیث","عبدالهادی مسعودی",""],["e14002","hadith","اجازات الحديث","العلامة المجلسي",""],["e27327","hadith","احادیث نبوی در متون کهن فارسی","محمد رضا زاد هوش",""],["e40146","hadith","احوال الرجال","الجوزجاني",""],["e27343","hadith","اسباب اختلاف الحديث","محمد احسانی فر لنگرودی","علل اختلاف احادیث"],["e86005","hadith","استناد نهج البلاغة","امتياز عليخان العرشي",""],["e40156","hadith","أسد الغابة (چاپ علمیه)","عزالدین ابن الأثير",""],["e10512","hadith","اصول الحديث وأحكامه في علم الدّراية","الشيخ جعفر السبحاني","درایه الحدیث درایة علم حدیث"],["e12153","hadith","أضبط المقال في ضبط أسماء الرجال","الشيخ حسن حسن زاده الآملي",""],["e71436","kalam","آغاز و انجام","خواجه نصیرالدین طوسی",""],["e27556","kalam","آفریدگار جهان","ناصر مکارم شیرازی",""],["e27520","quran","آيات الولاية في القرآن","الشيخ ناصر مكارم الشيرازي",""],["e27557","quran","آیات ولایت در قرآن","ناصر مکارم شیرازی",""],["e27705","kalam","آية التطهير","السيد علي الحسيني الميلاني",""],["e70278","kalam","آية التطهير في مصادر الفريقين","السيد مرتضى العسكري",""],["e27070","kalam","آية المباهلة","السيد علي الحسيني الميلاني",""],["e27071","kalam","آية الولاية","السيد علي الحسيني الميلاني",""],["e27564","kalam","اسلام در یک نگاه","ناصر مکارم شیرازی",""],["e50042","kalam","اسلام و مقتضیات زمان، جلد اول","مرتضی مطهری",""],["e26539","kalam","اصول إستنباط العقائد و نظرية الإعتبار","الشيخ محمد السند",""],["e26332","kalam","اصول پنجگانه اعتقادی","جمعی از نویسندگان",""],["e71992","law","آزادی و مسؤولیت زن","سید محمد تقی مدرسی",""],["e86466","society","البنك اللاربوي في الإسلام","سید محمدباقر صدر","بانکداری بدون ربا بانک اسلامی اقتصاد"],["e71896","law","التشريع الإسلامي مناهجه و مقاصده","السيد محمد تقي المدرسي",""],["e27536","society","الربا و البنك الاسلامي","الشيخ ناصر مكارم الشيرازي","بانکداری ربا بانک"],["e11041","law","زن و مسائل قضایی و سیاسی (چاپ صدرا)","مرتضی مطهری",""],["e50009","society","مسئلهٔ ربا","مرتضی مطهری","اقتصاد بانکداری"],["e50014","society","نظری به نظام اقتصادی اسلام","مرتضی مطهری","اقتصاد مطهری"],["e10225","society","نظریهٔ سیاسی اسلام","محمد تقی مصباح یزدی","حکومت سیاست مصباح یزدی"],["e10211","history","آذرخشی دیگر از آسمان کربلا","محمد تقی مصباح یزدی","امام حسین عاشورا کربلا"],["e26130","history","آیین نبرد در عصر پیامبر","ضاهر وتر","جنگ سیره پیامبر"],["e26282","history","ارزیابی جنگهای پیامبر","جمعی از نویسندگان",""],["e27190","history","الإمام علي سيرته وقيادته في ضوء المنهج التحليلي","محمد حسين علي الصّغير",""],["e84084","history","الأخلاق الحسينية","جعفر البياتي",""],["e16005","history","الأنوار البهية","الشيخ عباس القمي","شیخ عباس قمی سیره ائمه"],["e12458","law","آشنایی با قانون اساسی جمهوری اسلامی ایران","محمد رضا مجیدی","حقوق عمومی قانون اساسی ایران"],["e26178","society","آشنایی با نظام سیاسی اسلام","مهدی نظر پور، جعفر وفا",""],["e10622","society","آیین کشورداری از دیدگاه امام علی (ع)","محمد فاضل لنکرانی",""],["e26175","law","اسلام و روابط بین‌الملل","لطفعلی لطیفی پاکده","حقوق بین الملل"],["e84496","law","الأحكام السلطانية والولايات الدينية","الماوردي","سیاست حکومت ماوردی"],["e80784","law","الأسير في الإسلام","الشيخ علي الأحمدي الميانجي","حقوق جنگ اسیر"],["e72060","society","الحاكمية بين النص و الديمقراطية","الشيخ محمد السند",""],["e70464","society","الديمقراطيّة على ضوء نظريّة الإمامة والشورى","الشيخ محمد السند",""],["e26341","religions","آینده جهان از دیدگاه ادیان","آیت مظفری",""],["e26329","religions","ادیان الهی و فرق اسلامی","عبدالله ابراهیم زاده، علیرضا علی نوری",""],["e26330","religions","ادیان‌شناسی","جمعی از نویسندگان",""],["e26331","religions","اصول اعتقادات اهل سنت","جمعی از نویسندگان",""],["e86454","religions","الإسلام والمسيحية سفينتان ترسيان على شاطئ الحق","الشيخ محمد جان وهبي أبو جودة",""],["e86528","religions","الشيعة في مسارهم التاريخي","السيد محسن الأمين",""],["e72071","religions","الغلو و الفرق الباطنية، رواة المعارف بين الغلاة و المقصرة","الشيخ محمد السند",""],["e26513","religions","المذاهب الإسلامية","الشيخ جعفر السبحاني",""],["e26284","history","آشنایی با تاریخ تمدن اسلامی","عبدالحسین بینش",""],["e40523","history","أحسن التقاسيم في معرفة الأقاليم","المقدسي البشاري",""],["e44741","kalam","أعلام النبوة","الماوردي",""],["e40011","history","الأخبار الطوال","أبو حنيفة الدِّينَوري",""],["e10103","fiqh","صراط النجاة","میرزا جواد تبریزی","استفتائات"],["e10044","fiqh","المسائل الفقهية","سید عبدالحسین شرف‌الدین موسوی","مسائل فقهی"],["e11004","hadith","الفصول المهمة في أصول الأئمة","شیخ حر عاملی","احادیث اصول"],["e11022","hadith","منتقى الجمان في الأحاديث الصحاح والحسان","حسن بن زین‌الدین عاملی","صاحب معالم"],["e11023","hadith","ميزان الحكمة","محمد محمدی ری‌شهری","میزان الحکمه ری شهری"],["e10051","fiqh","المكاسب المحرمة","سید روح‌الله خمینی","مکاسب محرمه تجارت"],["e12012","quran","التفسير الصافي (چاپ الهادی)","محسن فیض کاشانی","تفسیر صافی"],["e12013","quran","تفسير العياشي","محمد بن مسعود عیاشی","تفسیر عیاشی روایی"],["e12014","quran","تفسير القرآن الكريم","سید مصطفی خمینی","تفسیر مصطفی خمینی"],["e12015","quran","تفسير القمي","علی بن ابراهیم قمی","تفسیر قمی روایی"],["e10040","kalam","المسائل السروية","شیخ مفید","کلام امامیه"],["s12810","quran","تفسير مجاهد","مجاهد بن جبر",""],["s23614","quran","تفسير مقاتل بن سليمان","مقاتل بن سلیمان",""],["s2229","quran","تفسير الثوري","سفيان الثوري",""],["s9182","quran","تفسير الإمام الشافعي","محمد بن ادریس شافعی",""],["s21791","quran","تفسير عبد الرزاق","عبد الرزاق الصنعاني",""],["s95590","quran","تأويلات أهل السنة (تفسير الماتريدي)","أبو منصور الماتريدي",""],["s13231","quran","التفسير البسيط","الواحدي",""],["s12217","quran","تفسير البغوي (چاپ إحياء التراث)","ابومحمد بغوی",""],["s23632","quran","المحرر الوجيز في تفسير الكتاب العزيز","ابن عطية","تفسیر ابن عطیه"],["s23634","quran","معاني القرآن","يحيى بن زياد الفراء","معانی القرآن فراء"],["s23630","quran","مجاز القرآن","أبو عبيدة معمر بن المثنى",""],["s37834","quran","الناسخ والمنسوخ في القرآن العزيز وما فيه من الفرائض والسنن","أبو عبيد القاسم بن سلام",""],["s23596","quran","تأويل مشكل القرآن","ابن قتيبة",""],["s9883","quran","جواهر القرآن","ابوحامد غزالی",""],["s22928","quran","التبيان في إعراب القرآن","أبو البقاء العكبري",""],["s676","usul","الفصول في الأصول","أبو بكر الرازي الجصاص",""],["s7439","usul","البرهان في أصول الفقه","امام الحرمین جوینی",""],["s6297","usul","الورقات","امام الحرمین جوینی",""],["s3960","usul","المنخول من تعليقات الأصول","ابوحامد غزالی",""],["s13179","hadith","معرفة علوم الحديث","أبو عبد الله الحاكم",""],["s13012","hadith","الجامع لأخلاق الراوي وآداب السامع","الخطيب البغدادي",""],["s13020","hadith","الرحلة في طلب الحديث","الخطيب البغدادي",""],["s22870","hadith","مقدمة ابن الصلاح في علوم الحديث","ابن الصلاح","مصطلح الحدیث"],["s5978","hadith","النكت على مقدمة ابن الصلاح","بدر الدين الزركشي",""],["s8316","hadith","النكت على كتاب ابن الصلاح","ابن حجر العسقلاني",""],["f50","fiqh","توضیح المسائل","دفتر آیت‌الله سید علی حسینی سیستانی","احکام رساله عملیه"],["f25938","fiqh","خلاصه‌ای از احکام عبادات","دفتر آیت‌الله سید علی حسینی سیستانی","نماز روزه"],["f53","fiqh","فقه برای غرب‌نشینان","دفتر آیت‌الله سید علی حسینی سیستانی","غرب نشینان مهاجرت"],["f25936","fiqh","آموزش احکام بانوان به زبان ساده","دفتر آیت‌الله سید علی حسینی سیستانی","حیض استحاضه نفاس غسل تیمم"],["f51","fiqh","مناسک حج","دفتر آیت‌الله سید علی حسینی سیستانی","عمره حجاج"],["f52","fiqh","ملحقات مناسک حج","دفتر آیت‌الله سید علی حسینی سیستانی","حج"]]}/* online-data:end */;
const onlineKey=value=>normalize(value).replace(/ة/g,'ه').replace(/[ؤئ]/g,c=>c==='ؤ'?'و':'ی');
const onlineHosts=onlineData.hosts,onlineTopics=onlineData.categories;
const compactText=s=>onlineKey(s).replace(/ /g,'');
const directBooks=onlineData.books.map(([key,subject,title,author,keywords],order)=>{
 const host=key[0],provider=onlineHosts[host];
 const href=provider[2]+key.slice(1)+provider[3];
 const titleKey=compactText(title),authorKey=compactText(author),alias=compactText(keywords);
 const tags=onlineTopics[subject].slice(0,3).map(compactText);
 const blob=[titleKey,authorKey,alias,...tags,compactText(provider[0]),compactText(provider[1])];
 return {key,subject,title,author,order,host,href,blob};
});
function onlineRank(value,subject='all',host='all'){
 const raw=String(value||'').trim(),normalized=onlineKey(raw);
 if(raw&&(!normalized||/^(?:https?:|t\.me\/|@?nevisalibrary\/)/i.test(raw)))return [];
 const query=normalized.replace(/^islamic jurisprudence$/,'فقه').replace(/^islamic studies$/,'علوم اسلامی').replace(/^اصول الفقه$/,'اصول فقه').replace(/^فقه اسلامی$/,'فقه').replace(/^(?:کتاب های|کتابهای|کتاب|کتب|منابع|اثار|کتابخانه|مطالعه|خواندن|متن) +/,'').replace(/^(?:مطالعات اسلامی|علوم اسلامی|الدراسات الاسلامیه|العلوم الاسلامیه)(?: |$)/,'').trim();
 const terms=Array.from(new Set(query.split(' ').filter(t=>t&&!['و','در','های','از','فی','کتاب','کتب','اثر','متن','مستقیم','برخط'].includes(t))));
 const full=query.replace(/ /g,'');
 const found=[];
 for(const item of directBooks){
  if((subject!=='all'&&item.subject!==subject)||(host!=='all'&&item.host!==host))continue;
  const f=item.blob;
  if(!terms.every(t=>f.some(s=>s.includes(t))))continue;
  let score=0;
  if(full){
   score=f[0]===full?120:f[0].includes(full)?80:f[1].includes(full)?60:f[2].includes(full)?50:0;
   for(const t of terms)score+=f[0].includes(t)?9:f[1].includes(t)?7:f[2].includes(t)?5:1;
  }
  found.push({item,score});
 }
 return found.sort((a,b)=>b.score-a.score||a.item.order-b.item.order).map(x=>x.item);
}
const online={books:directBooks,topics:onlineTopics,hosts:onlineHosts,rank:onlineRank};

return {normalize,rank,crossIndex,bookOrder,online,related:()=>[]};
});
