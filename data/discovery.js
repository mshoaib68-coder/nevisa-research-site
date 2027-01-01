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
 ['iran-history','تاریخ ایران و حکومت‌ها','تاريخ إيران ونظم الحكم','iranian history',[23,37,156,159,160,196,202,221,223,224,247,271,299,321,322]],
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
 ['memoir','خاطره و خودزندگی‌نامه','المذكرات والسيرة الذاتية','memoir',[103,128,129,184,213,214,232,321,322]],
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
 ['behavior','شخصیت و تبیین رفتار','الشخصية وتفسير السلوك','personality psychology',[266,280,283,298,320]],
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

// A volume number must match the bibliographic title. Numbers in a blurb
// and isolated digits in titles such as 1984 are not volume selectors.
const ordinals=new Map();
[
 ['اول','یک','یکم','الأول'],['دوم','دو','الثاني'],['سوم','سه','الثالث'],
 ['چهارم','چهار','الرابع'],['پنجم','پنج','الخامس'],['ششم','شش','السادس'],
 ['هفتم','هفت','السابع'],['هشتم','هشت','الثامن'],['نهم','نه','التاسع'],
 ['دهم','ده','العاشر'],['یازدهم','یازده','الحادي عشر'],
 ['دوازدهم','دوازده','الثاني عشر'],['سیزدهم','سیزده','الثالث عشر']
].forEach((forms,i)=>forms.forEach(name=>ordinals.set(normalize(name),i+1)));
const volumePattern=new RegExp('(?:^| )(?:(?:جلد|مجلد|المجلد|جزء|الجزء|ج) *([0-9]+)|(?:جلد|مجلد|المجلد|جزء|الجزء) ('+
 [...ordinals.keys()].sort((a,b)=>b.length-a.length).join('|')+'))(?= |$)','u');
function volumeOf(text){
 const found=volumePattern.exec(text);
 if(!found)return null;
 return {number:found[1]?Number(found[1]):ordinals.get(found[2]),rest:text.replace(volumePattern,' ').trim()};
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
 const volume=volumeOf(normalize(query));
 if(volume){
  if(!Number.isSafeInteger(volume.number)||volume.number<1||volumeOf(volume.rest))return [];
  const subset=books.filter(b=>volumeOf(fields(b).title)?.number===volume.number);
  return rank(subset,volume.rest,category);
 }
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
// The small curated set is embedded. Larger first-party indexes load on demand.
const onlineData=/* online-data:start */{"citations":[["تحلیل تطبیقی مبانی تفسیر فقهی فریقین در استظهار معنای «الصلاة الوسطى»","paper-magiran-3050977","میثم شعیب، رضا ملازاده یامچی"],["تحلیل ساختارگرای شبکۀ معناییِ «واژۀ زور» در قرآن‌کریم","paper-noormags-3341637","رضا ملازاده یامچی، علی محمدیان"],["تحلیل فرآیند ارتقای منتظران از سطح مهدی‌باوری به مرتبه مهدی‌یاوری بر اساس الگوی رضوی","paper-43df455781","رضا ملازاده یامچی، میثم شعیب"],["تحول الهیاتی در فهم آیه «وَ جَعَلْنا مِنْهُمْ أَئِمَّةً یَهْدُونَ بِأَمْرِنا»: از روایت تاریخی تا تفسیر وجودی","paper-noormags-3226614","رضا ملازاده یامچی، فرزاد دهقانی"],["کلاله از منظر تفسیر تطبیقی: بازخوانی چالش‌های تعریفی و تاثیر آن بر واگرایی‌های فقهی در نظام ارث اسلامی","paper-noormags-3336831","میثم شعیب"],["ابطال ناپذیری حقانیت نبوی در پرتو قرائت امیرالمؤمنین (ع) از آیه «لَا یَکْذِبُونَکَ» (انعام: ۳۳)","paper-c5b2080c15","رضا ملازاده یامچی"],["اخلاق و چالش‌های استفاده از هوش مصنوعی در مطالعات علوم اسلامی و انسانی","paper-noormags-2873062","رضا ملازاده یامچی، میثم شعیب"],["از ابطال مفاخر نسبی تا برساختن دکترین وحدت: بازخوانی استراتژیک آیه کرامت (حجرات: ۱۳) در گفتمان سیاسی آیت الله خامنه ای «مدظله العالی»","paper-magiran-2942302","میثم شعیب، رضا ملازاده یامچی"],["از خوانش تاریخی تا تأویل باطنی: تبارشناسی تفسیری «بنی اسرائیل» در آیه ۴۷ سوره بقره","paper-35caae8dbb","فرزاد دهقانی، رضا ملازاده یامچی"],["از متنی روایی تا کارکردی دعایی؛ تحلیل فرآیند تبدیل گزاره قرآنی «لا تخف نجوت من القوم الظّالمین» از زمینه داستانی به ابزاری حرزی","paper-noormags-3215911","رضا ملازاده یامچی، علی محمدیان، میثم شعیب"],["از نگاه تفسیری تا بنیاد فقهی: تحلیل تطور آیه ۹۹ سوره توبه به‌مثابه شرطیت «قصد قربت»","paper-28b36832aa","میثم شعیب، رضا ملازاده یامچی"],["بازتعریف نسبت ابتلاء و نصر در آیه ۲۱۴ بقره؛ تحلیل کارکرد نحوی-کلامی حرف «حتی»","paper-7bea44aca2","رضا ملازاده یامچی"],["بازخوانی مناقشه ابو ذر و حاکمیت بر سر آیه کنز به مثابه تلاقی دو الگوواره رقیب در فقه اقتصادی اسلام","paper-noormags-2473227","میثم شعیب، رضا ملازاده یامچی، روح الله افضلی"],["بررسی فقهی - روایی «سُحْت» در قرآن و روایات و انطباق آن با مسائل اقتصادی - اجتماعی معاصر","paper-62eb95cb0d","رضا ملازاده یامچی، میثم شعیب"],["تبارشناسی قدرت و معرفت در نظام اطلاعاتی قرآن؛ بازخوانی تفسیری آیه ۸۳ سوره نساء","paper-9b8c1c6051","رضا ملازاده یامچی، میثم شعیب"],["تدمیر عرش یا عریش: مطالعه تطبیقی رویکردهای لغوی کلامی به مفهوم یعرشون و دلالت آن بر تصویر تمدن فرعونی","paper-6b220b77a5","رضا ملازاده یامچی، میثم شعیب"],["تطبيق مبادئ إدارة المعلومات القرآنية في الحوكمة الحديثة","paper-d5a67080fd","رضا ملازاده یامچی، میثم شعیب"],["تطور معنای وِراثَت ارض در تفاسیر؛ گذار از تبیین سرزمینی ـ اخروی به حاکمیت جهانی صالحان","paper-9ebe33fab2","رضا ملازاده یامچی، میثم شعیب"],["تفسیر تطبیقی پدیده «فزع ملائکی» (سبأ: ۲۳) در نگاه فریقین: تحلیل مبانی روایی، کلامی و فلسفی","paper-877dd02898","رضا ملازاده یامچی"],["خوانش تطبیقی عبارت «لا نفرق بین احد من رسله»؛ گذار از انحصارگرایی کلامی به پلورالیسم اجتماعی","paper-5fcb0ce923","رضا ملازاده یامچی"],["دیالکتیک «تَعارُف» و «اِعتصام» صورت‌بندی الگوی قرآنیِ هم‌گرایی هویت ملی و امت اسلامی در اندیشۀ آیت‌الله خامنه‌ای(مد ظله العالی)","paper-noormags-3213956","رضا ملازاده یامچی، میثم شعیب"],["دیالکتیک «فَلا تُطِعِ الْکافِرِینَ» و «وَ جاهِدْهُمْ بِهِ»: مبانی قرآنی مقاومت و عدم تبعیت از کافران در پرتو آیه ۵۲ سوره فرقان","paper-magiran-2900096","رضا ملازاده یامچی، میثم شعیب"],["رمزگشایی از تناقض ظاهری نفی تکذیب پیامبر و اثبات انکار آیات الهی در گفتمان تفسیری","paper-4ac0441d10","رضا ملازاده یامچی، میثم شعیب"],["سیر تطور فهم مفسران از آیه ۲۸ سوره حج «لِیَشْهَدُوا مَنَافِعَ لَهُمْ» با تأکید بر بیانات حضرت آیت‌الله‌العظمی خامنه‌ای (مدظله‌العالی)","paper-c231695163","میثم شعیب، رضا ملازاده یامچی"],["سیره علوی در مواجهه با مخالفان؛ الگویی برای تضمین حقوق بشر در پرتو عدالت و انصاف","paper-aa99b7d6ad","علی محمدیان، رضا ملازاده یامچی"],["شرط ارتکازی استیلاد در نکاح دائم: تحلیلی بر مبانی فقهی و آثار حقوقی آن","paper-f27d6d5b7f","محمود اکبری، احسان یاوری، میثم شعیب"],["بررسی شرطیت اشهاد و نقش کارکردهای اثباتی و پیشگیرانه آن در طلاق در پرتو مطالعه تطبیقی دیدگاه‌های امامیه و اهل سنت با تأکید بر استحکام خانواده","paper-noormags-3339688","رضا ملازاده یامچی، میثم شعیب، خاطره شاهین‌فرد"],["نقش آفرینی تأویلی اهل بیت در تعمیق معنایی نقصان ارض: الگوی حیات و ممات تمدنی","paper-2b247c741f","رضا ملازاده یامچی"],["همگرایی و واگرایی خوف و طمأنینه در مواجهه با ذکر الهی","paper-d94ca43107","رضا ملازاده یامچی، میثم شعیب"],["هویت دینی فراملی در منظومه قرآنی: الگویی برای سیاست گذاری فرهنگی در جمهوری اسلامی ایران","paper-f3c156243c","رضا ملازاده یامچی"],["واکاوی رویکرد حکومت اسلامی به کثرت‌گرایی فرهنگی و زبانی در پرتو اصل قرآنی تعارف و احترام به تنوعات بشری به مثابه آیات الهی","paper-magiran-2916262","رضا ملازاده یامچی، میثم شعیب"],["واکاوی مبانی اختلاف مفسران در شناسایی دشمنان پنهان و دلالت‌های آن بر نظریه امنیت در اسلام (با محوریت آیه ۶۰ انفال)","paper-ff26589f60","رضا ملازاده یامچی، حسین براتی"],["واکاوی مبانی معرفت شناختی اختلاف در تاویل عبارت (عهدی) در آیه ۴۰ سوره بقره از دیدگاه امامیه و اهل سنت","paper-magiran-2971924","رضا ملازاده یامچی"],["پژوهشی در شرطیت «دوام» در صحّت وقف","paper-1f683c4a5e","میثم شعیب، محمود اکبری، احمد امی"],["چالش دلبستگی به دنیا و راهکار تربیت قرآنی با تأکید بر مفهوم «مدّ العینین» و «رزق ربّانی»","paper-54ad442345","رضا ملازاده یامچی، میثم شعیب"],["تبیین دلالت آیه «وَ مَا یُعَمَّرُ مِنْ مُعَمَّرٍ...» بر امکان طول عمر انسان با تأکید بر ابعاد کلامی حیات امام مهدی (عج)","paper-7c60620d7b","میثم شعیب، رضا ملازاده یامچی"],["تحلیل رهیافت های اقتصادی در آیات ۱۵۱–۱۵۳ سوره انعام (با تأکید بر منع فقر، مدیریت مال یتیم و عدالت در معاملات)","paper-6cad953cf3","رضا ملازاده یامچی، میثم شعیب"],["حکمت نهی از پرسش‌های بی‌مورد در قرآن: تحلیل اخلاقی، اجتماعی و فقهی آیه ۱۰۱ سوره مائده","paper-magiran-2876754","رضا ملازاده یامچی، میثم شعیب، عباس اسماعیلی‌زاده"],["خوانش دوگانه «صغار» در آیه جزیه: واکاوی تقابل منطق ارشادی ـ روان‌شناختی و منطق انقیاد ـ حقوقی در سنت اسلامی","paper-006dd89740","رضا ملازاده یامچی، میثم شعیب"],["درنگی در دلالت روایات «کلب الصید» با تکیه بر انگاره امام خمینی (ره)","paper-e64831b4f2","میثم شعیب، سیدمحمدتقی قبولی درافشان، محمدحسن حائری"],["قرائت تمدنی از وصایای عشر در مواجهه با فروپاشی نهادهای اخلاقی در جوامع مدرن","paper-12d75ec7cd","رضا ملازاده یامچی، میثم شعیب"],["مبانی فقهی فرهنگ سازی عبادی، اجتماعی و سیاسی «احسان»","paper-magiran-2789182","میثم شعیب، علی عبدالله زاده"],["مبانی و اصول حکمرانیِ توحیدی در قرآن کریم","paper-magiran-2822554","عباسعلی فرزندی، میثم شعیب"],["کثرت مبنا، تکثر معنا: تحلیل روش‌شناختی اختلاف در تفسیر «الصلاة الوسطی»","paper-2ff11bed4a","میثم شعیب، خاطره شاهین‌فرد، رضا ملازاده یامچی"],["نقد و ارزیابی مقاله «یوسف و زلیخا» دائره المعارف لیدن","paper-magiran-2502368","کیوان احسانی، فرهاد امرایی، رضا ملازاده یامچی"],["تأملی در انگاره عدم ربا در معدودات","paper-c9d1fb6f77","میثم شعیب، سیدمحمدتقی قبولی درافشان، محمدحسن حائری"],["امکان سنجی مالکیت شخص حقوقی نسبت به عین موقوفه با رویکردی به نظر امام خمینی (ره)","paper-65391eed4a","سیدمحمدتقی قبولی درافشان، مسعود جهان دوست دالنجان، میثم شعیب"],["بررسی تطبیقی مبانی کلامی سید قطب و سلفیه در مباحث توحید و تکفیر","paper-magiran-1756816","رضا ملازاده یامچی، حمید ایماندار"],["نقد مستندات قرآنی و روایی چله نشینی","paper-754c58bdff","عباس اسماعیلی‌زاده، میثم شعیب، رضا ملازاده یامچی"],["نقد و بررسی دلالت های آیه حیلولت با تاکید بر آراء علامه طباطبایی","paper-magiran-2208972","رضا ملازاده یامچی، میثم شعیب"],["واکاوی موانع ترانزیت کالاهای حرام به کفار در فقه امامیه","paper-magiran-1613778","محمدتقی فخلعی، احسان علی اکبری بابوکانی، میثم شعیب"],["واکاوی پدیده «فرقه سازی درون مذهبی» در جریان سلفیه معاصر","paper-magiran-1735795","حمید ایماندار، رضا ملازاده یامچی"],["The Methodological Divide in Comprehending the Prophecy of the Defeat and Victory of al-Rūm (Q.30:2-4): A Comparative Analysis of Historical Reading and Esoteric Interpretation","paper-ee678a9c1b","رضا ملازاده یامچی، منصوره ارجمندی‌فرد، محمدصادق هدایت‌زاده"],["نظرة تربوية إلى الآيات المتعلقة بـ«الصنع» في القرآن الكريم كمؤشر لتربية الإدارة الإلهية","paper-magiran-2705642","رضا ملازاده یامچی، عباس اسماعیلی‌زاده، سهیلا پیروز فر"],["الگوی ابراهیمیِ گذار از شرک به توحید در آیات ۷۴–۷۹ سوره انعام: تحلیل جامع ابعاد روایی، کلامی و عرفانی یک استدلال معرفت‌شناختی","paper-abraham-monotheism","رضا ملازاده یامچی، میثم شعیب"],["بررسی حکم متعه با تأکید بر تبیین مناهج اجتهادی فریقین در تحلیل مفاد آیه ۲۴ نساء","paper-mutah-nisa-24","میثم شعیب، علی محمدیان، رضا ملازاده یامچی"],["تبارشناسی مفهوم «سیر در ارض» در تفاسیر قرآن: گذار از «عبرت تاریخی» به «تحقیق میدانی»","paper-travel-and-inquiry","میثم شعیب، رضا ملازاده یامچی"],["تبارشناسی یک متناقض نما؛ تحلیل حرص بر حیات به مثابه مکانیزم دفاعی در برابر معرفت","paper-magiran-2935002","میثم شعیب، رضا ملازاده یامچی"],["کارکردشناسی فریضه امر به معروف در تأسیس ولایت متقابل: مسئولیت عمومی و آزادی عمل فردی","paper-mutual-responsibility","رضا ملازاده یامچی، خاطره شاهین‌فرد، میثم شعیب"],["التفسیر الدینامیکي لمبدأ «إعداد القوة»: تحوله المفاهیمي من «رباط الخیل» لیشمل التقنیات الدفاعیة الحدیثة ومقتضیات الأمن الشامل","paper-defence-anfal","رضا ملازاده یامچی، میثم شعیب"],["درنگی در ادله دیدگاه مشهور فقیهان در معیار مکیل و موزون","paper-magiran-1954437","میثم شعیب، سیدمحمدتقی قبولی درافشان، محمدحسن حائری"],["واکاوی ادله تکلیف کفار به فروعات در احکام شرعیه","paper-magiran-1870785","میثم شعیب"],["تبیین الگوی دگردیسی فضیلت‌های اخلاقی فردی به کنشگری‌های همبسته جمعی در جهت صیانت از بافت اجتماعی از منظر وحی","paper-virtue-solidarity","رضا ملازاده یامچی، سید علی نقی ایازی"],["امکان‌سنجی یک تأویل تلفیقی برساختن مدلی هرمنوتیکی برای فهم عهد ولایت به مثابه مقام رهبت","paper-magiran-2935962","رضا ملازاده یامچی"],["بررسی نقش امام رضا علیه‌السلام در شکوفایی علمی تمدن اسلامی","paper-magiran-3001378","رضا ملازاده یامچی، سید مهدی مصطفوی"],["عقلانیت در برهان قرآنی: تحلیل ساختار سلسله‌مراتبی قرآن در ابطال شرک (آیات ۲۲-۲۳ سورۀ سبأ)","paper-magiran-2928609","رضا ملازاده یامچی، علی محمدیان"],["سلفی‌گری در رویکرد کلامی ابن‌کثیر دمشقی با محوریت واکاوی آراء وی در امور ماورائی","paper-magiran-1845683","حمید ایماندار، رضا ملازاده یامچی"],["آموزه‌های قرآنی عاملیت زوجه در تعلیق یا انحلال تکالیف زوجیت: خوانش فقهی ـ تفسیری دعای آسیه(س) در پرتو مستندات شرعی","paper-asiyah-family-law","علی محمدیان، رضا ملازاده یامچی"],["العدالة مولِّدةً للمشاركة: تحليل آليّات الحوكمة العلويّة في تفعيل المجال الاجتماعيّ","paper-justice-participation","علی محمدیان، رضا ملازاده یامچی"],["نقد تفاسیر جبری و اختیاری آیه ۲۴ سوره انفال: تبیین ارتباط انسان با خدا در متون تفسیری","paper-magiran-3048131","رضا ملازاده یامچی، میثم شعیب، مجید مجیدی"],["منشور تأسیس امت: تحلیل کارکرد اجتماعی «وصایای دهگانه» (انعام: ۱۵۱–۱۵۳) در گذار از عصبیت جاهلی به قرارداد اجتماعی توحیدی","paper-magiran-2981797","رضا ملازاده یامچی، میثم شعیب"],["واکاوی انتقادی تقطیع نظام‌مند حدیث ثقلین در صحیح مسلم و تأثیر آن بر دلالت‌های امامت","paper-magiran-2998185","محمدحسین پارسی مود، رضا سرابی، رضا ملازاده یامچی"],["نقد و بررسی استدلال قرآنی سلفیه بر تحریم استغاثه با تکیه بر آیه ۱۸ سوره جن از منظر مکتب اهل بیت علیهم السلام و آرای مفسران","paper-magiran-3000597","رضا ملازاده یامچی، منصوره ارجمندی‌فرد، حمید ایماندار"],["بررسی تطبیقی مفهوم «نور رب» در آیه ۶۹ زمر و دلالت‌های آن بر عدالت فراگیر در عصر ظهور امام مهدی (عج)","paper-magiran-3010323","رضا ملازاده یامچی"],["تاریخ‌مندی فهم «تهلکه»: بازسازی گفتمان مفسران در تطبیق نهی قرآنی بر صلح حسنی و قیام حسینی","paper-magiran-3017147","رضا ملازاده یامچی، علی یحیایی"],["قرآن و ادبیات پایداری تأثیر مؤلفه‌های دینی و تاریخی در شکل‌گیری هویت جمعی و مقاومت فرهنگی","paper-magiran-3055439","رضا ملازاده یامچی"],["بررسی تبارشناسی مفهوم «إمساک سماوات و ارض» در گذر از تفسیر کلامی به تحلیل فلسفی","paper-magiran-2930147","رضا ملازاده یامچی"]],"connections":{"e86547":["paper-magiran-3050977","paper-mutah-nisa-24"],"s23636":["paper-noormags-3341637","paper-magiran-2705642"],"e11008":["paper-43df455781","paper-7c60620d7b","paper-magiran-3010323"],"e27557":["paper-noormags-3226614"],"e71743":["paper-noormags-3336831","paper-magiran-2789182"],"x1":["paper-noormags-3336831","paper-f27d6d5b7f","paper-noormags-3339688","paper-1f683c4a5e","paper-65391eed4a"],"e12011":["paper-c5b2080c15","paper-9b8c1c6051","paper-ff26589f60","paper-defence-anfal"],"s13012":["paper-noormags-2873062"],"e11031":["paper-magiran-2942302","paper-magiran-2916262","paper-travel-and-inquiry","paper-magiran-2981797"],"s7798":["paper-35caae8dbb","paper-magiran-2971924"],"e12012":["paper-noormags-3215911"],"e41796":["paper-28b36832aa","paper-006dd89740"],"e12016":["paper-7bea44aca2","paper-9ebe33fab2","paper-magiran-2900096","paper-magiran-2876754","paper-magiran-2208972","paper-magiran-3048131"],"e86427":["paper-noormags-2473227"],"e10051":["paper-62eb95cb0d","paper-magiran-1613778"],"s23634":["paper-6b220b77a5"],"e10225":["paper-d5a67080fd"],"s23635":["paper-877dd02898","paper-magiran-2935962"],"e26329":["paper-5fcb0ce923","paper-magiran-1735795"],"e26175":["paper-noormags-3213956","paper-f3c156243c"],"s23627":["paper-4ac0441d10","paper-magiran-2935002"],"e15334":["paper-c231695163"],"e86005":["paper-aa99b7d6ad"],"e71966":["paper-f27d6d5b7f","paper-mutah-nisa-24"],"e26385":["paper-noormags-3339688"],"e12013":["paper-2b247c741f"],"e11023":["paper-d94ca43107","paper-12d75ec7cd","paper-754c58bdff"],"e26395":["paper-1f683c4a5e"],"e41802":["paper-54ad442345","paper-virtue-solidarity"],"e50014":["paper-6cad953cf3"],"e11025":["paper-e64831b4f2"],"e72060":["paper-magiran-2822554","paper-justice-participation"],"e26241":["paper-2ff11bed4a","paper-magiran-2502368"],"e50009":["paper-c9d1fb6f77"],"e27536":["paper-c9d1fb6f77","paper-magiran-1954437"],"e26383":["paper-65391eed4a"],"e26513":["paper-magiran-1756816"],"e40011":["paper-ee678a9c1b"],"e27556":["paper-abraham-monotheism","paper-magiran-2930147"],"e27520":["paper-mutual-responsibility"],"e10613":["paper-magiran-1870785"],"e26284":["paper-magiran-3001378"],"e26332":["paper-magiran-2928609","paper-magiran-3000597"],"e41793":["paper-magiran-1845683"],"e50013":["paper-asiyah-family-law"],"e26378":["paper-asiyah-family-law"],"e10512":["paper-magiran-2998185"],"e10211":["paper-magiran-3017147"],"e50042":["paper-magiran-3055439"]},"hosts":{"e":["مدرسهٔ فقاهت","مدرسة الفقاهة","https://lib.eshia.ir/",""],"s":["المکتبة الشاملة","المكتبة الشاملة","https://shamela.ws/book/",""],"f":["دفتر آیت‌الله سیستانی","مكتب السيد السيستاني","https://www.sistani.org/persian/book/","/"],"m":["فقاهت اهل سنت","مكتبة أهل السنة","https://lib.efatwa.ir/",""],"g":["گوتنبرگ","مشروع غوتنبرغ","https://www.gutenberg.org/ebooks/",""],"u":["یونیسف ایران","يونيسف إيران","https://www.unicef.org/iran/",""],"l":["دانشنامهٔ قوانین ایران","موسوعة القوانين الإيرانية","https://mehdigoudarzi.com/post/",""],"x":["اختبار · بازنشر غیردولتی","اختبار · إعادة نشر غير رسمية","https://www.ekhtebar.ir/",""]},"categories":{"quran":["قرآن و تفسیر","القرآن والتفسير","علوم قرآن قرآنی تفسیر تفسير المفسرون قرآن پژوهی quran tafsir koran","برای مقایسهٔ تفاسیر، یک آیه را در دو تفسیر باز کنید. میان معنای واژه، روایت نقل‌شده و دیدگاه مفسر فرق بگذارید.","لمقارنة التفاسير، اختر آية واحدة في تفسيرين وميّز بين شرح المفردة والرواية المنقولة ورأي المفسّر."],"fiqh":["فقه و احکام","الفقه والأحكام","فقهی فقه شیعه فقه اسلامی fiqh احکام فتاوی فتاوا","برای استناد به حکم فقهی، مؤلف، باب و شمارهٔ مسئله را از همان چاپ یادداشت کنید. متن استدلالی و رسالهٔ فتوایی کاربرد متفاوتی دارند.","عند توثيق الحكم الفقهي، سجّل اسم المؤلّف والباب ورقم المسألة من الطبعة نفسها. ميّز بين البحث الاستدلالي والرسالة العمليّة."],"usul":["اصول فقه","أصول الفقه","اصول الفقه اصولی استنباط اصول فقه usul","برای مقایسهٔ دو مبنا، نخست تعریف اصطلاح را در هر کتاب پیدا کنید. سپس دلیلی را که نویسنده برای آن می‌آورد با مثال‌هایش بسنجید.","ابدأ بتعريف المصطلح في كل كتاب، ثم قارن الدليل الذي يعتمده المؤلّف بالأمثلة التي يذكرها."],"law":["حقوق","الحقوق والقانون","قانون قوانین حقوق اسلامی حقوقی law قانون اسلامی","در پژوهش حقوقی، میان نظر مؤلف، مستند فقهی و قانون جاری تفکیک کنید. برای استناد قانونی به متن رسمی و آخرین اصلاحات مراجعه کنید.","ميّز بين رأي المؤلّف ودليله الفقهي والقانون النافذ. ارجع إلى النص الرسمي وآخر تعديلاته عند التوثيق القانوني."],"hadith":["حدیث و رجال","الحديث والرجال","علوم حدیث روايات درایه حدیثی روایات hadith rijal","برای پیگیری یک روایت، از نام باب و چند واژهٔ متمایز متن کمک بگیرید. در ارجاع، شمارهٔ حدیث و مشخصات چاپ را کنار جلد و صفحه بیاورید.","استعن باسم الباب وعبارة مميّزة من متن الحديث. عند التوثيق اذكر رقم الحديث والطبعة والجزء والصفحة."],"kalam":["کلام و عقاید","الكلام والعقائد","عقاید عقائد شیعه امامت کلام اسلامی کلامی theology","پیش از نقل یک دیدگاه اعتقادی، بررسی کنید که عبارت بیان نظر مؤلف است یا نقل دیدگاهی که در ادامه آن را نقد می‌کند.","تحقّق من أنّ العبارة تعبّر عن رأي المؤلّف فقد يكون بصدد نقل قول يناقشه في الفقرات التالية."],"history":["تاریخ و سیره","التاريخ والسيرة","تاریخ اسلام سیره سیرت مطالعات تاریخی history sirah","هنگام سنجش یک گزارش، تاریخ رخداد، زمان نگارش منبع و مأخذی را که نویسنده نام برده است جداگانه ثبت کنید.","دوّن تاريخ الواقعة وزمن تأليف المصدر والمرجع الذي أحال إليه المؤلف كلّاً على حدة."],"society":["اقتصاد و سیاست","الاقتصاد والسياسة","مطالعات اجتماعی اقتصاد اسلامی سیاست سیاسی جامعه حکومت اندیشه سیاسی economics politics","برای بررسی یک مسئلهٔ اجتماعی، ابتدا تعریف مؤلف از مسئله را مشخص کنید. سپس شواهد تاریخی، استدلال فقهی و پیشنهاد اجرایی او را جدا بخوانید.","حدّد المسألة كما صاغها المؤلّف ثم ميّز بين شواهده التاريخية وأدلّته الفقهية ومقترحاته العملية."],"religions":["ادیان و مذاهب","الأديان والمذاهب","فرق مذاهب اسلامی شیعه شناسی ادیان تطبیقی religions","برای مطالعهٔ تطبیقی، سخن هر مکتب را با استناد به متن خود آن مکتب بازسازی کنید و سپس با گزارش نویسندگان دیگر بسنجید.","استعرض رأي كل مذهب بالرجوع إلى نصوصه ثم قارنه بما أورده عنه مؤلفون آخرون."],"ethics":["اخلاق و عرفان","الأخلاق والتصوف","عرفان تصوف آداب سلوک اخلاق اسلامی اخلاق mysticism sufism","برای پژوهش اخلاقی، میان متن موعظه، رسالهٔ سلوکی و بحث نظری تمایز بگذارید.","ميّز بين الموعظة ورسائل السلوك والبحث النظري في الأخلاق."],"philosophy":["فلسفه و منطق","الفلسفة والمنطق","فلسفه اسلامی حکمت منطق فلسفة logic philosophy","اصطلاحات هر مکتب را در متن خود آن مکتب پیگیری کنید.","تتبّع مصطلحات المدرسة في نصوصها الأصلية."],"biography":["تراجم و طبقات","التراجم والطبقات","رجال انساب راویان تراجم زندگینامه طبقات","برای تشخیص افراد هم‌نام، استادان، شاگردان و دورهٔ زندگی را تطبیق دهید.","قارن بين الشيوخ والتلاميذ والعصر عند تشابه الأسماء."],"reference":["فرهنگ‌ها و فهرست‌ها","المعاجم والفهارس","معجم فرهنگ لغت کتابشناسی dictionary","برای یافتن مدخل‌های لغوی، صورت‌های مختلف ریشهٔ واژه را هم بررسی کنید.","ابحث عن صيغ الجذر المختلفة عند مراجعة المعاجم."]},"assets":{"catalog-e.json":"8b3a2287d905","catalog-m.json":"7fe82d501d81","catalog-s.json":"651d63066ab0","concordance.json":"32ab6f02abcb","tanzil.txt":"35dfe9ccd82f","law-index.json":"398c08ac5e2c","reading-search.json":"1fabb882cd9a"},"specific":{"u1":"https://www.unicef.org/iran/%DA%AF%D8%B2%D8%A7%D8%B1%D8%B4%20%D9%87%D8%A7/%D9%BE%DB%8C%D9%85%D8%A7%D9%86%E2%80%8C%D9%86%D8%A7%D9%85%D9%87-%D8%AD%D9%82%D9%88%D9%82-%DA%A9%D9%88%D8%AF%DA%A9","l1":"https://mehdigoudarzi.com/post/%D9%85%D8%AA%D9%86-%DA%A9%D8%A7%D9%85%D9%84-%D8%AA%D8%AC%D8%A7%D8%B1%D8%AA","x1":"https://www.ekhtebar.ir/%D9%82%D8%A7%D9%86%D9%88%D9%86-%D9%85%D8%AF%D9%86%DB%8C/","x2":"https://www.ekhtebar.ir/%e2%80%8c%d9%82%d8%a7%d9%86%d9%88%d9%86-%d8%a2%d8%a6%d9%8a%d9%86-%d8%af%d8%a7%d8%af%d8%b1%d8%b3%d9%8a-%d8%af%d8%a7%d8%af%da%af%d8%a7%d9%87%d9%87%d8%a7%d9%8a-%d8%b9%d9%85%d9%88%d9%85%d9%8a-%d9%88/","x3":"https://www.ekhtebar.ir/%d9%82%d8%a7%d9%86%d9%88%d9%86-%d8%a2%db%8c%db%8c%d9%86-%d8%af%d8%a7%d8%af%d8%b1%d8%b3%db%8c-%da%a9%db%8c%d9%81%d8%b1%db%8c-%d9%85%d8%b5%d9%88%d8%a8-1392-2/","x4":"https://www.ekhtebar.ir/%d9%85%d8%aa%d9%86-%d9%82%d8%a7%d9%86%d9%88%d9%86-%d9%85%d8%ac%d8%a7%d8%b2%d8%a7%d8%aa-%d8%a7%d8%b3%d9%84%d8%a7%d9%85%db%8c-%da%a9%d8%aa%d8%a7%d8%a8-%d8%a7%d9%88%d9%84-%d8%aa%d8%a7-%da%86%d9%87%d8%a7/","u2":"https://www.unicef.org/iran/%DA%AF%D8%B2%D8%A7%D8%B1%D8%B4%20%D9%87%D8%A7/%D8%AD%D9%82%D9%88%D9%82-%DA%A9%D9%88%D8%AF%DA%A9%D8%A7%D9%86-%D9%88-%D8%A7%D8%B5%D9%88%D9%84-%DA%A9%D8%B3%D8%A8-%D9%88-%DA%A9%D8%A7%D8%B1"},"sizes":{"e":5293,"m":4713,"s":5408},"chapters":["الفاتحة","البقرة","آل عمران","النساء","المائدة","الأنعام","الأعراف","الأنفال","التوبة","يونس","هود","يوسف","الرعد","ابراهيم","الحجر","النحل","الإسراء","الكهف","مريم","طه","الأنبياء","الحج","المؤمنون","النور","الفرقان","الشعراء","النمل","القصص","العنكبوت","الروم","لقمان","السجدة","الأحزاب","سبإ","فاطر","يس","الصافات","ص","الزمر","غافر","فصلت","الشورى","الزخرف","الدخان","الجاثية","الأحقاف","محمد","الفتح","الحجرات","ق","الذاريات","الطور","النجم","القمر","الرحمن","الواقعة","الحديد","المجادلة","الحشر","الممتحنة","الصف","الجمعة","المنافقون","التغابن","الطلاق","التحريم","الملك","القلم","الحاقة","المعارج","نوح","الجن","المزمل","المدثر","القيامة","الانسان","المرسلات","النبإ","النازعات","عبس","التكوير","الإنفطار","المطففين","الإنشقاق","البروج","الطارق","الأعلى","الغاشية","الفجر","البلد","الشمس","الليل","الضحى","الشرح","التين","العلق","القدر","البينة","الزلزلة","العاديات","القارعة","التكاثر","العصر","الهمزة","الفيل","قريش","الماعون","الكوثر","الكافرون","النصر","المسد","الإخلاص","الفلق","الناس"],"total":15602,"books":[["e12016","quran","الميزان في تفسير القرآن","سید محمدحسین طباطبایی","تفسیر المیزان علامه طباطبایی تفسیر قرآن به قرآن al mizan tabatabai تفسیر المیزان فی تفسیر القرآن"],["e50013","law","نظام حقوق زن در اسلام","مرتضی مطهری","حقوق خانواده زنان مطهری"],["e11005","hadith","الكافي (چاپ اسلامیه)","محمد بن یعقوب کلینی","اصول کافی شیخ کلینی فروع کافی روضه کافی کتب اربعه al kafi kulayni کتاب کافی"],["f26577","fiqh","توضیح المسائل جامع، جلد سوم","دفتر آیت‌الله سید علی حسینی سیستانی","معاملات تجارت خرید و فروش 3 ۱۴۰۳"],["e13058","usul","أصول الفقه (چاپ مکتب الإعلام الإسلامي)","الشيخ محمد رضا المظفر","اصول فقه مظفر محمد رضا مظفر"],["s7798","quran","جامع البيان عن تأويل آي القرآن (تفسير الطبري)","محمد بن جریر طبری","تفسیر طبری جامع البیان الطبري تفسير الطبري ابن جرير"],["e86427","society","اقتصادنا","سید محمدباقر صدر","اقتصادنا شهید صدر اقتصاد اسلامی"],["e10216","kalam","آموزش عقاید","محمدتقی مصباح یزدی","کلام عقاید مصباح یزدی"],["e86527","religions","الشيعة في الإسلام","علامه سید محمدحسین طباطبایی","شیعه در اسلام علامه طباطبایی"],["e15334","history","آثار اسلامي مکّه و مدينه","رسول جعفريان",""],["e12011","quran","تفسير التبيان","شیخ طوسی","التبیان فی تفسیر القرآن محمد بن حسن طوسی تفسیر تبیان"],["s23636","quran","المفردات في غريب القرآن","راغب اصفهانی","مفردات راغب واژه لغت قرآن"],["e11031","quran","آشنایی با قرآن (چاپ صدرا)","مرتضی مطهری","تفسیر مطهری"],["e11025","hadith","وسائل الشيعة (چاپ آل البیت)","شیخ حر عاملی","وسایل الشیعه وسائل الشیعه فقه احکام حدیث فقهی"],["e10226","law","نظریهٔ حقوقی اسلام","محمدتقی مصباح یزدی","فلسفه حقوق"],["s5459","usul","المستصفى","ابوحامد غزالی","مستصفی غزالی"],["e10583","law","آیین کیفری اسلام","اكبر ترابى شهرضايى","حقوق جزا مجازات کیفری"],["e12010","quran","البيان في تفسير القرآن","سید ابوالقاسم خویی","البیان علوم قرآن خوئی"],["e10013","fiqh","الحدائق الناضرة في أحكام العترة الطاهرة","یوسف بحرانی","صاحب حدائق فقه استدلالی"],["f26575","fiqh","توضیح المسائل جامع، جلد اول","دفتر آیت‌الله سید علی حسینی سیستانی","احکام تکلیف تقلید طهارت نماز 1 ۱۴۰۳"],["e86547","fiqh","الفقه على المذاهب الخمسة","محمدجواد مغنیه","فقه تطبیقی مذاهب پنجگانه مغنیه"],["e11008","hadith","بحار الأنوار (چاپ مؤسسة الوفاء)","محمدباقر مجلسی","بحار الانوار علامه مجلسی بحارالانوار bihar"],["s23627","quran","الكشاف عن حقائق غوامض التنزيل وعيون الأقاويل في وجوه التأويل","زمخشری","تفسیر کشاف زمخشری"],["s23635","quran","مفاتيح الغيب (التفسير الكبير)","فخر رازی","تفسیر کبیر فخر رازی مفاتیح الغیب"],["e11021","hadith","من لا يحضره الفقيه","شیخ صدوق","من لایحضره الفقیه ابن بابویه کتب اربعه فقه"],["f26576","fiqh","توضیح المسائل جامع، جلد دوم","دفتر آیت‌الله سید علی حسینی سیستانی","احکام روزه 2 ۱۴۰۳"],["f26578","fiqh","توضیح المسائل جامع، جلد چهارم","دفتر آیت‌الله سید علی حسینی سیستانی","روابط اجتماعی خانواده ازدواج 4 ۱۴۰۳"],["s8180","usul","الرسالة","محمد بن ادریس شافعی","الرساله شافعی"],["e11002","hadith","الاستبصار","شیخ طوسی","کتب اربعه استبصار محمد بن حسن شیخ طوسی فقه"],["e26241","quran","آشنایی با تفاسیر و روش‌های تفسیری","حیدر فوقانی",""],["e71738","quran","آلاء الرحمن فى تفسير القرآن","الشيخ محمد جواد البلاغي","تفسیر بلاغی"],["e10543","quran","آیات مشکلهٔ قرآن","جعفر سبحانی","تفسیر سبحانی"],["e41793","quran","اتجاهات التفسير في القرن الرابع عشر","فهد بن عبد الرحمن الرومي",""],["e41796","quran","أحكام القرآن للجصاص (تحقیق قمحاوی)","الجصاص",""],["e41800","quran","أحكام القرآن للطحاوي","الطحاوی",""],["e41802","quran","أخلاق أهل القرآن","أبو بكر الآجري",""],["e41805","quran","أسباب النزول (تحقیق حمیدان)","الواحدي",""],["e41810","quran","أسرار ترتيب القرآن","جلال الدين السيوطي",""],["e26395","fiqh","آشنایی با ابواب فقه","محمد اسماعیل نوری",""],["e71743","quran","آيات الأحكام","محمد بن علي الأسترآبادي",""],["e26376","fiqh","احکام آراستگی ظاهری","محمد تقی رکنی",""],["e26379","fiqh","احکام اقتصادی","نعمت‌الله یوسفیان",""],["e26378","fiqh","احکام اقتصادی خانواده","نعمت‌الله یوسفیان","حقوق خانواده"],["e26383","law","احکام حقوقی اسلام","نعمت الله یوسفیان","فقه حقوق"],["e26385","fiqh","احکام خانواده","نعمت‌الله یوسفیان","حقوق خانواده"],["e26388","fiqh","احکام روزه","نعمت الله یوسفیان",""],["e26390","law","احکام قضایی","نعمت‌الله یوسفیان","آیین دادرسی قضا"],["e26391","fiqh","احکام مالی","مرتضی حسینی فاضل","مال مالی حقوق"],["e12399","law","احكام القصاص في الشريعة الاسلامية الغراء","الشيخ جعفر السبحاني","کیفری جزا قصاص"],["e27523","fiqh","أحكام النساء","ناصر مکارم شیرازی",""],["e10628","fiqh","احکام پزشکان و بیماران","محمد فاضل لنکرانی",""],["e27560","fiqh","احکام پزشکی","ناصر مکارم شیرازی",""],["e71966","fiqh","احکام خانواده و آداب ازدواج","سید محمد تقی مدرسی",""],["e13082","usul","آراؤنا في أصول الفقه","السيد تقي الطباطبائي القمي",""],["e86421","usul","آراء حول مبحث الألفاظ في علم الأصول","علي الفاني الأصفهاني",""],["e13055","usul","اصطلاحات الأصول","الشيخ علي المشكيني","اصطلاحات اصول فقه"],["e13083","usul","أصول الاستنباط في أصول الفقه","السيد علي نقي الحيدري",""],["e10613","usul","اصول فقه شیعه","محمد فاضل لنکرانی",""],["e86429","usul","الاجتهاد و التقليد","الشيخ مرتضى الأنصاري",""],["e86437","usul","الاستصحاب","السيد روح الله الخميني",""],["e10986","usul","الاصولية والاخبارية بين الاسماء والواقع","السيد محمد سعيد الحكيم",""],["e80220","usul","الإحكام في أصول الأحكام","ابن حزم",""],["e13004","usul","التذكرة بأصول الفقه","الشيخ المفيد",""],["e86472","usul","الترتب","السيد محمد رضا الشيرازي",""],["e86475","usul","التعادل والترجيح","السيد روح الله الخميني",""],["e86481","usul","التعليقة على فرائد الأصول","محمد بن أحمد قرجه داغي الكماري",""],["e27277","hadith","آسیب‌شناخت حدیث","عبدالهادی مسعودی",""],["e14002","hadith","اجازات الحديث","العلامة المجلسي",""],["e27327","hadith","احادیث نبوی در متون کهن فارسی","محمد رضا زاد هوش",""],["e40146","hadith","احوال الرجال","الجوزجاني",""],["e27343","hadith","اسباب اختلاف الحديث","محمد احسانی فر لنگرودی","علل اختلاف احادیث"],["e86005","hadith","استناد نهج البلاغة","امتياز عليخان العرشي",""],["e40156","hadith","أسد الغابة (چاپ علمیه)","عزالدین ابن الأثير",""],["e10512","hadith","اصول الحديث وأحكامه في علم الدّراية","الشيخ جعفر السبحاني","درایه الحدیث درایة علم حدیث"],["e12153","hadith","أضبط المقال في ضبط أسماء الرجال","الشيخ حسن حسن زاده الآملي",""],["e71436","kalam","آغاز و انجام","خواجه نصیرالدین طوسی",""],["e27556","kalam","آفریدگار جهان","ناصر مکارم شیرازی",""],["e27520","quran","آيات الولاية في القرآن","الشيخ ناصر مكارم الشيرازي",""],["e27557","quran","آیات ولایت در قرآن","ناصر مکارم شیرازی",""],["e27705","kalam","آية التطهير","السيد علي الحسيني الميلاني",""],["e70278","kalam","آية التطهير في مصادر الفريقين","السيد مرتضى العسكري",""],["e27070","kalam","آية المباهلة","السيد علي الحسيني الميلاني",""],["e27071","kalam","آية الولاية","السيد علي الحسيني الميلاني",""],["e27564","kalam","اسلام در یک نگاه","ناصر مکارم شیرازی",""],["e50042","kalam","اسلام و مقتضیات زمان، جلد اول","مرتضی مطهری",""],["e26539","kalam","اصول إستنباط العقائد و نظرية الإعتبار","الشيخ محمد السند",""],["e26332","kalam","اصول پنجگانه اعتقادی","جمعی از نویسندگان",""],["e71992","law","آزادی و مسؤولیت زن","سید محمد تقی مدرسی",""],["e86466","society","البنك اللاربوي في الإسلام","سید محمدباقر صدر","بانکداری بدون ربا بانک اسلامی اقتصاد"],["e71896","law","التشريع الإسلامي مناهجه و مقاصده","السيد محمد تقي المدرسي",""],["e27536","society","الربا و البنك الاسلامي","الشيخ ناصر مكارم الشيرازي","بانکداری ربا بانک"],["e11041","law","زن و مسائل قضایی و سیاسی (چاپ صدرا)","مرتضی مطهری",""],["e50009","society","مسئلهٔ ربا","مرتضی مطهری","اقتصاد بانکداری"],["e50014","society","نظری به نظام اقتصادی اسلام","مرتضی مطهری","اقتصاد مطهری"],["e10225","society","نظریهٔ سیاسی اسلام","محمد تقی مصباح یزدی","حکومت سیاست مصباح یزدی"],["e10211","history","آذرخشی دیگر از آسمان کربلا","محمد تقی مصباح یزدی","امام حسین عاشورا کربلا"],["e26130","history","آیین نبرد در عصر پیامبر","ضاهر وتر","جنگ سیره پیامبر"],["e26282","history","ارزیابی جنگهای پیامبر","جمعی از نویسندگان",""],["e27190","history","الإمام علي سيرته وقيادته في ضوء المنهج التحليلي","محمد حسين علي الصّغير",""],["e84084","history","الأخلاق الحسينية","جعفر البياتي",""],["e16005","history","الأنوار البهية","الشيخ عباس القمي","شیخ عباس قمی سیره ائمه"],["e12458","law","آشنایی با قانون اساسی جمهوری اسلامی ایران","محمد رضا مجیدی","حقوق عمومی قانون اساسی ایران"],["e26178","society","آشنایی با نظام سیاسی اسلام","مهدی نظر پور، جعفر وفا",""],["e10622","society","آیین کشورداری از دیدگاه امام علی (ع)","محمد فاضل لنکرانی",""],["e26175","law","اسلام و روابط بین‌الملل","لطفعلی لطیفی پاکده","حقوق بین الملل"],["e84496","law","الأحكام السلطانية والولايات الدينية","الماوردي","سیاست حکومت ماوردی"],["e80784","law","الأسير في الإسلام","الشيخ علي الأحمدي الميانجي","حقوق جنگ اسیر"],["e72060","society","الحاكمية بين النص و الديمقراطية","الشيخ محمد السند",""],["e70464","society","الديمقراطيّة على ضوء نظريّة الإمامة والشورى","الشيخ محمد السند",""],["e26341","religions","آینده جهان از دیدگاه ادیان","آیت مظفری",""],["e26329","religions","ادیان الهی و فرق اسلامی","عبدالله ابراهیم زاده، علیرضا علی نوری",""],["e26330","religions","ادیان‌شناسی","جمعی از نویسندگان",""],["e26331","religions","اصول اعتقادات اهل سنت","جمعی از نویسندگان",""],["e86454","religions","الإسلام والمسيحية سفينتان ترسيان على شاطئ الحق","الشيخ محمد جان وهبي أبو جودة",""],["e86528","religions","الشيعة في مسارهم التاريخي","السيد محسن الأمين",""],["e72071","religions","الغلو و الفرق الباطنية، رواة المعارف بين الغلاة و المقصرة","الشيخ محمد السند",""],["e26513","religions","المذاهب الإسلامية","الشيخ جعفر السبحاني",""],["e26284","history","آشنایی با تاریخ تمدن اسلامی","عبدالحسین بینش",""],["e40523","history","أحسن التقاسيم في معرفة الأقاليم","المقدسي البشاري",""],["e44741","kalam","أعلام النبوة","الماوردي",""],["e40011","history","الأخبار الطوال","أبو حنيفة الدِّينَوري",""],["e10103","fiqh","صراط النجاة","میرزا جواد تبریزی","استفتائات"],["e10044","fiqh","المسائل الفقهية","سید عبدالحسین شرف‌الدین موسوی","مسائل فقهی"],["e11004","hadith","الفصول المهمة في أصول الأئمة","شیخ حر عاملی","احادیث اصول"],["e11022","hadith","منتقى الجمان في الأحاديث الصحاح والحسان","حسن بن زین‌الدین عاملی","صاحب معالم"],["e11023","hadith","ميزان الحكمة","محمد محمدی ری‌شهری","میزان الحکمه ری شهری"],["e10051","fiqh","المكاسب المحرمة","سید روح‌الله خمینی","مکاسب محرمه تجارت"],["e12012","quran","التفسير الصافي (چاپ الهادی)","محسن فیض کاشانی","تفسیر صافی"],["e12013","quran","تفسير العياشي","محمد بن مسعود عیاشی","تفسیر عیاشی روایی"],["e12014","quran","تفسير القرآن الكريم","سید مصطفی خمینی","تفسیر مصطفی خمینی"],["e12015","quran","تفسير القمي","علی بن ابراهیم قمی","تفسیر قمی روایی"],["e10040","kalam","المسائل السروية","شیخ مفید","کلام امامیه"],["s12810","quran","تفسير مجاهد","مجاهد بن جبر",""],["s23614","quran","تفسير مقاتل بن سليمان","مقاتل بن سلیمان",""],["s2229","quran","تفسير الثوري","سفيان الثوري",""],["s9182","quran","تفسير الإمام الشافعي","محمد بن ادریس شافعی",""],["s21791","quran","تفسير عبد الرزاق","عبد الرزاق الصنعاني",""],["s95590","quran","تأويلات أهل السنة (تفسير الماتريدي)","أبو منصور الماتريدي",""],["s13231","quran","التفسير البسيط","الواحدي",""],["s12217","quran","تفسير البغوي (چاپ إحياء التراث)","ابومحمد بغوی",""],["s23632","quran","المحرر الوجيز في تفسير الكتاب العزيز","ابن عطية","تفسیر ابن عطیه"],["s23634","quran","معاني القرآن","يحيى بن زياد الفراء","معانی القرآن فراء"],["s23630","quran","مجاز القرآن","أبو عبيدة معمر بن المثنى",""],["s37834","quran","الناسخ والمنسوخ في القرآن العزيز وما فيه من الفرائض والسنن","أبو عبيد القاسم بن سلام",""],["s23596","quran","تأويل مشكل القرآن","ابن قتيبة",""],["s9883","quran","جواهر القرآن","ابوحامد غزالی",""],["s22928","quran","التبيان في إعراب القرآن","أبو البقاء العكبري",""],["s676","usul","الفصول في الأصول","أبو بكر الرازي الجصاص",""],["s7439","usul","البرهان في أصول الفقه","امام الحرمین جوینی",""],["s6297","usul","الورقات","امام الحرمین جوینی",""],["s3960","usul","المنخول من تعليقات الأصول","ابوحامد غزالی",""],["s13179","hadith","معرفة علوم الحديث","أبو عبد الله الحاكم",""],["s13012","hadith","الجامع لأخلاق الراوي وآداب السامع","الخطيب البغدادي",""],["s13020","hadith","الرحلة في طلب الحديث","الخطيب البغدادي",""],["s22870","hadith","مقدمة ابن الصلاح في علوم الحديث","ابن الصلاح","مصطلح الحدیث"],["s5978","hadith","النكت على مقدمة ابن الصلاح","بدر الدين الزركشي",""],["s8316","hadith","النكت على كتاب ابن الصلاح","ابن حجر العسقلاني",""],["f50","fiqh","توضیح المسائل","دفتر آیت‌الله سید علی حسینی سیستانی","احکام رساله عملیه"],["f25938","fiqh","خلاصه‌ای از احکام عبادات","دفتر آیت‌الله سید علی حسینی سیستانی","نماز روزه"],["f53","fiqh","فقه برای غرب‌نشینان","دفتر آیت‌الله سید علی حسینی سیستانی","غرب نشینان مهاجرت"],["f25936","fiqh","آموزش احکام بانوان به زبان ساده","دفتر آیت‌الله سید علی حسینی سیستانی","حیض استحاضه نفاس غسل تیمم"],["f51","fiqh","مناسک حج","دفتر آیت‌الله سید علی حسینی سیستانی","عمره حجاج"],["f52","fiqh","ملحقات مناسک حج","دفتر آیت‌الله سید علی حسینی سیستانی","حج"],["u1","law","پیمان‌نامهٔ حقوق کودک و سه پروتکل الحاقی","یونیسف ایران و مرجع ملی کنوانسیون حقوق کودک","حقوق کودک حقوق کودکان کنوانسیون حقوق الطفل کودک و خانواده حقوق بین الملل"],["l1","law","قانون تجارت ایران (مصوب ۱۳۱۱)","مجلس شورای ملی","حقوق تجارت قانون تجارت اسناد تجاری شرکتها معاملات حقوق بازرگانی قانون تجاری ایران"],["g10738","history","Mahomet, Founder of Islam","Draycott, Gladys M.","سیره پیامبر انگلیسی english"],["g11198","religions","Christianity and Islam","Becker, Carl Heinrich","اسلام مسیحیت انگلیسی english"],["g14064","history","Mohammed, The Prophet of Islam","Hayes, Herbert E. E. (Herbert Edward Elton)","سیره پیامبر اسلام انگلیسی english"],["g15262","history","Christianity and Islam in Spain, A.D. 756-1031","Haines, Charles Reginald","اندلس اسلام مسیحیت انگلیسی english"],["g17213","society","The Future of Islam","Blunt, Wilfrid Scawen","آینده اسلام انگلیسی english"],["g20660","religions","The Faith of Islam","Sell, Edward","عقاید اسلام انگلیسی english"],["g24314","ethics","Mystics and Saints of Islam","Field, Claud","تصوف عرفان اسلامی انگلیسی english"],["g25254","religions","Notes on Islam","Hussain, Ahmed, Sir","اسلام پژوهی انگلیسی english"],["g26473","history","The Arts of Persia & Other Countries of Islam","Kevorkian, Hagop K.","تاریخ هنر اسلامی ایران انگلیسی english"],["g58424","religions","The Islam of Mohamed","Khuda Bukhsh, S. (Salahuddin)","اسلام پژوهی انگلیسی english"],["g61526","reference","A Dictionary of Islam","Hughes, Thomas Patrick","فرهنگ اسلام دانشنامه فرهنگ لغت هیوز انگلیسی english"],["g66566","philosophy","The History of Philosophy in Islam","Boer, T. J. de (Tjitze J.)","تاریخ فلسفه در اسلام فلسفه اسلامی دبوئر انگلیسی english"],["g66960","history","The Preaching of Islam","Arnold, Thomas Walker, Sir","تاریخ گسترش اسلام انگلیسی english"],["g67388","ethics","The Mystics of Islam","Nicholson, Reynold Alleyne","عارفان اسلام تصوف عرفان اسلامی نیکلسون انگلیسی english"],["g70136","religions","Islâm","Ali, Syed Ameer","اسلام پژوهی انگلیسی english"],["g77789","religions","Islam and the Divine comedy","Asín Palacios, Miguel","اسلام و کمدی الهی انگلیسی english"],["g79978","religions","The Bible and Islam","Smith, Henry Preserved","کتاب مقدس و اسلام انگلیسی english"],["g16955","quran","Three translations of the Koran (Al-Qur'an) side by side","Abdullah Yusuf Ali · Marmaduke Pickthall · M. H. Shakir","ترجمه انگلیسی قرآن مقایسه ترجمه های قرآن انگلیسی english"],["x1","law","قانون مدنی ایران","ایران · متن قانون برای پژوهش","حقوق مدنی قانون مدنی ایران عقد قرارداد وقف ارث خانواده نکاح طلاق اموال معاملات تعهدات"],["x2","law","قانون آیین دادرسی دادگاه‌های عمومی و انقلاب در امور مدنی","ایران · متن قانون برای پژوهش","قانون آیین دادرسی مدنی دعوای حقوقی دادخواست فرجام و تجدید نظر"],["x3","law","قانون آیین دادرسی کیفری","ایران · متن قانون برای پژوهش","آیین دادرسی کیفری تحقیقات مقدماتی دادسرا دادگاه کیفری"],["x4","law","قانون مجازات اسلامی، کتاب اول تا چهارم","ایران · متن قانون برای پژوهش","حقوق جزا مجازات کیفری حدود قصاص دیات جنایت"],["u2","law","حقوق کودکان و اصول کسب‌وکار","یونیسف ایران","حقوق کودک حقوق کودکان کار مسئولیت شرکت‌ها اصول کسب و کار حقوق تجارت حمایت از کودک"]]}/* online-data:end */;
const onlineKey=v=>normalize(v).replace(/ة/g,'ه').replace(/[ؤئ]/g,c=>c==='ؤ'?'و':'ی').replace(/ٱ/g,'ا');
const compact=v=>onlineKey(v).replace(/ /g,'');
const {hosts, categories:topics, specific, assets, chapters, total}=onlineData;
const directBooks=[],byKey=new Map(),people=new Map(),titles=new Map(),termsByTopic={};
for(const [key,tags] of Object.entries(topics))termsByTopic[key]=tags.slice(0,3).map(compact).join('|');
const bookURL=k=>{
 if(Object.hasOwn(specific,k))return specific[k];
 if(!/^[esfmg][1-9]\d{0,8}$/.test(k))throw Error('Unknown reader');
 return hosts[k[0]][2]+k.slice(1)+hosts[k[0]][3];
};
const nicknames={
 e10102:'شرح لمعه شرح اللمعة شهید ثانی روضه بهیه',e10034:'لمعه دمشقیه شهید اول',
 e10088:'جواهر الکلام فی شرح شرایع الاسلام صاحب جواهر محمد حسن نجفی',
 e10099:'شرایع الاسلام شرائع الاسلام محقق حلی شرایع محقق حلی',
 e71613:'شرایع الاسلام محقق حلی',e10036:'المبسوط شیخ طوسی مبسوط طوسی',
 e27575:'تفسیر نمونه ناصر مکارم شیرازی',e27583:'فقه مقارن فقه تطبیقی الفقه المقارن',
 s11435:'الموافقات شاطبی مقاصد شریعت',m47361:'مقاصد الشریعه مقاصد شریعت ابن عاشور',
 e12016:'تفسیر المیزان علامه طباطبایی al mizan tabatabai',
 s7798:'تفسیر طبری ابن جریر tafsir tabari',e11005:'کلینی اصول کافی al kafi kulaini',
 e13058:'اصول فقه مظفر محمدرضا المظفر',e86547:'فقه مقارن فقه تطبیقی فقه مذاهب خمسه'
};
const synonyms=[
 ['فقه مقارن','فقه تطبیقی','الفقه المقارن','فقه المقارن','comparative fiqh'],
 ['حقوق کودک','حقوق کودکان','حقوق الطفل','حقوق الاطفال','child rights'],
 ['حقوق تجارت','حقوق بازرگانی','قانون تجارت','القانون التجاري','commercial law'],
 ['شرایع الاسلام','شرائع الاسلام','شرایع اسلام','شرائع الإسلام'],
 ['مقاصد الشریعه','مقاصد شریعت','مقاصد الشريعة','مقاصدالشریعه','maqasid'],
 ['علم رجال','علم الرجال','رجال حدیث'],['اصول فقه','اصول الفقه','اصولفقه','usul al fiqh'],
 ['حقوق زن','حقوق زنان','حقوق المرأة'],['تفسير نمونه','تفسیرنمونه'],
 ['نهج البلاغه','نهجالبلاغه','nahj al balagha'],['صحیفه سجادیه','الصحیفه السجادیه','صحیفه السجادیه'],
 ['خمس','الخمس'],['جواهر الکلام','جواهرکلام','جواهر الکلام نجفی'],
 ['ولایت فقیه','ولایه الفقیه'],['تاریخ اسلام','التاريخ الاسلامي','islamic history'],
 ['مبانی تفسیر','اصول التفسیر'],['فلسفه اسلامی','الفلسفه الاسلامیه','islamic philosophy']
].map(a=>[...new Set(a.map(onlineKey))]);
const archive=(map,key,b)=>{if(!map.has(key))map.set(key,[]);map.get(key).push(b)};
function addRows(rows){
 for(const [key,subject,title,author,keywords,alternates=[]] of rows){
  if(byKey.has(key))continue;
  const host=key[0],t=compact(title),a=compact(author);
  const item={key,subject,title,author,host,order:directBooks.length,href:bookURL(key),alternates,
    blob:[t,a,compact(keywords)+'|'+compact(nicknames[key]),termsByTopic[subject],compact(hosts[host][0])+'|'+compact(hosts[host][1])]};
  directBooks.push(item);byKey.set(key,item);
  archive(people,a,item);archive(titles,compact(title.split(/\s+(?:[-–]\s*ط|ط\s|[（(]چاپ)/)[0]),item);
 }
}
addRows(onlineData.books);
function parseQuery(v){
 let s=onlineKey(v).replace(/^عین صاد$/,'علی صفایی حائری').replace(/^islamic jurisprudence$/,'فقه').replace(/^فقه اسلامی$/,'فقه').replace(/^(?:کتاب های|کتابهای|کتاب|کتب|منابع|اثار|کتابخانه|مطالعه|خواندن|متن) +/,'').replace(/^(?:مطالعات اسلامی|علوم اسلامی|الدراسات الاسلامیه|العلوم الاسلامیه|islamic studies)(?: |$)/,'').trim();
 const variantes=[s];
 for(const group of synonyms){
  const term=group.find(t=>(' '+s+' ').includes(' '+t+' '));
  if(!term)continue;
  for(const alt of group)if(alt!==term)variantes.push((' '+s+' ').replace(' '+term+' ',' '+alt+' ').trim());
  break;
 }
 return variantes.map(x=>({full:x.replace(/ /g,''),parts:[...new Set(x.split(' ').filter(t=>t&&!['و','در','های','از','فی','کتاب','کتب','اثر','متن','مستقیم','برخط'].includes(t)))]}));
}
function onlineRank(value,subject='all',host='all',field='all'){
 const raw=String(value||'').trim();
 if(raw&&(!onlineKey(raw)||/^(?:https?:|t\.me\/|@?nevisalibrary\/)/i.test(raw)))return [];
 const queries=parseQuery(raw),found=[],empty=!queries[0].full;
 // An ignored word alone cannot establish a match with every book.
 if(!empty&&!queries.some(q=>q.parts.length))return [];
 const allowed=field==='author'?[1]:field==='title'?[0]:[0,1,2,3,4];
 for(const item of directBooks){
  if((subject!=='all'&&item.subject!==subject)||(host!=='all'&&item.host!==host&&!item.alternates.some(k=>k[0]===host)))continue;
  if(empty){found.push({item,score:0});continue}
  const f=item.blob;let best=-1;
  for(const {full,parts} of queries){
   if(!parts.length)continue;
   let n=0,ok=true;
   for(const word of parts){
    let weight=0;
    for(const ix of allowed)if(f[ix].includes(word)){weight=[9,7,5,1,1][ix];break}
    if(!weight){ok=false;break}n+=weight;
   }
   if(!ok)continue;
   const exact=field!=='author'&&f[0]===full?180:field!=='author'&&f[0].includes(full)?90:field!=='title'&&f[1].includes(full)?65:field==='all'&&f[2].includes(full)?64:0;
   best=Math.max(best,n+exact+(nicknames[item.key]&&field==='all'?40:0)+(item.order<onlineData.books.length?6:0));
  }
  if(best>=0)found.push({item,score:best});
 }
 if(!empty)found.sort((a,b)=>b.score-a.score||a.item.order-b.item.order);
 return found.map(x=>x.item);
}
const assetUrl=name=>'data/'+name+'?v='+assets[name];
const readAsset=async(name,asText=false)=>{
 if(!Object.hasOwn(assets,name))throw Error('Unknown index');
 const response=await fetch(assetUrl(name),{credentials:'omit',...(globalThis.AbortSignal?.timeout?{signal:AbortSignal.timeout(25000)}:{})});
 if(!response.ok)throw Error(name);
 return asText?response.text():response.json();
};
function ingest(id,rows){
 if(!Array.isArray(rows)||rows.length!==onlineData.sizes[id])throw Error('Incomplete '+id);
 const ids=new Set();
 for(const row of rows){
  if(!Array.isArray(row)||row.length!==6)throw Error('Shape');
  const [key,topic,title,author,tag,alts]=row;
  if(typeof key!=='string'||key[0]!==id||!Object.hasOwn(topics,topic)||ids.has(key)||![title,author,tag].every(t=>typeof t==='string'&&t.length<=220)||!Array.isArray(alts)||!alts.every(k=>typeof k==='string'&&/^[ems][1-9]\d{0,8}$/.test(k)))throw Error('Row');
  ids.add(key);bookURL(key);
 }
 addRows(rows);
}
let pending;
const ingested=new Set();
const loadCatalog=()=>{
 if(!pending)pending=Promise.allSettled(['e','m','s'].filter(id=>!ingested.has(id)).map(async id=>[id,await readAsset('catalog-'+id+'.json')])).then(results=>{
  for(const r of results)if(r.status==='fulfilled')try{ingest(...r.value);ingested.add(r.value[0])}catch{}
  const done=directBooks.length===total;
  if(!done)pending=null;
  return done;
 });
 return pending;
};
const linksToPapers=onlineData.citations.map(([title,slug,credit])=>({title,slug,credit,key:compact(title)}));
const papersBySlug=new Map(linksToPapers.map(row=>[row.slug,row]));
const conceptGroups=[
 ['مقاصد الشريعة','مقاصد شریعت'],['جزیه','الجزية'],['قرآن','قران','التفسیر','تفسیر'],['فقه','استنباط'],['سیره نبوی','سیره النبویه','سیره پیامبر'],['کلام','عقیده','عقاید'],['ازدواج','نکاح','الزواج'],['اخلاق','فضیلت'],['وقف','اوقاف'],['کلاله','الکلالة','فرائض','میراث'],['شرک','توحید'],['تجارت','ترانزیت','تجاری'],['زن در اسلام','زنان','حقوق زن','زوجه'],['حدیث','روایت','روایی'],['ابن کثیر','ابن‌کثیر'],['شیعه','الشیعه'],['علوی','امام علی','نهج البلاغه'],['امام رضا','الرضا علیه'],['تطبیقی','مقارن'],['مذاهب','ادیان','فرقه'],['امامت','الإمامة']
].map(g=>g.map(compact));
function peers(b){
 const a=people.get(b.blob[1])||[];
 const editions=titles.get(compact(b.title.split(/\s+(?:[-–]\s*ط|ط\s|[（(]چاپ)/)[0]))||[];
 const concepts=conceptGroups.filter(g=>g.some(w=>b.blob[0].includes(w)));
 const reviewed=onlineData.connections[b.key];
 const papers=reviewed?reviewed.map(slug=>papersBySlug.get(slug)):linksToPapers.map(p=>[p,concepts.filter(g=>g.some(w=>p.key.includes(w))).length])
  .filter(([p,n])=>n>0).sort((a,b)=>b[1]-a[1]).slice(0,2).map(([p])=>p);
 return {papers,same:editions.filter(t=>t!==b),author:b.host==='x'||/جمعی از|مجموعة|گروهی|جمع من|مجموعه من|هیئت/.test(b.author)?[]:a.filter(t=>t!==b)};
}
// Local concordances; these are loaded only after an explicit search.
const lawAliases={
 x1:['قانون مدنی ایران','قانون مدنی','القانون المدني','مدنی'],
 x2:['قانون آیین دادرسی دادگاه های عمومی و انقلاب در امور مدنی','قانون آیین دادرسی مدنی','آیین دادرسی مدنی','دادرسی مدنی'],
 x3:['قانون آیین دادرسی کیفری','آیین دادرسی کیفری','دادرسی کیفری'],
 x4:['قانون مجازات اسلامی','مجازات اسلامی','قانون مجازات']
};
function statuteMatches(data,query,scope='all'){
 let value=onlineKey(query).replace(/^(?:در|متن) /,'').replace(/(?:^| )(?:ماده|الماده|مواد|شماره)(?= |[0-9]|$)/g,' ').trim();
 const aliases=Object.entries(lawAliases).flatMap(([key,list])=>list.map(n=>[key,onlineKey(n)])).sort((a,b)=>b[1].length-a[1].length);
 let inferred='';
 for(const [key,name] of aliases){
   if(!(' '+value+' ').includes(' '+name+' '))continue;
   if(name==='مدنی'&&!/\d/.test(value))continue;
   value=(' '+value+' ').replace(' '+name+' ',' ').trim();
   inferred=key;break;
 }
 const nums=value.match(/\d+/g)||[];
 if(nums.length>1)return [];
 const number=nums.length?String(Number(nums[0])):'';
 const extra=/مکرر/.test(value);
 const words=[...new Set(value.replace(/\d+|مکرر/g,' ').split(/\s+/).filter(t=>t&&!['و','در','از','به','را','با','که','برای'].includes(t)))];
 if(!words.length&&!number&&!inferred&&!extra)return [];
 const rows=[];
 for(const key of ['x1','x2','x3','x4']){
   if((scope!=='all'&&scope!==key)||(inferred&&inferred!==key))continue;
   const src=data[key],book=byKey.get(key);
   if(src.url!==book.href||src.labels.length!==src.sections.length)throw Error('Stale law index');
   const matches=words.map(w=>new Set(Object.hasOwn(src.terms,w)?src.terms[w]:[]));
   for(const [i,label] of src.labels.entries()){
     const n=label.replace(/r$/,'');
     if(number&&(n!==number||label.endsWith('r')!==extra)||extra&&!label.endsWith('r')||!matches.every(set=>set.has(i)))continue;
     const anchor=src.anchors[src.sections[i]];
     rows.push({key,num:+n,repeat:label.endsWith('r'),section:anchor.replace(/_/g,' '),
       href:book.href+(anchor?'#'+encodeURIComponent(anchor):'')});
   }
 }
 return rows;
}
const indexedNotes=new WeakMap();
function readingMatches(data,query,scope='all'){
 const needle=onlineKey(query),quoted=/^["«].+["»]$/.test(query.trim());
 if(!needle)return [];
 const words=quoted?[needle]:[...new Set(needle.split(' ').filter(w=>!['و','در','که','با','از','را','به','فی'].includes(w)))];
 if(!words.length)return [];
 if(!indexedNotes.has(data)){
   indexedNotes.set(data,data.map(([kind,href,title,author,subject,passages])=>{
     if(!/^(?:library\.html#book-\d+|(?:paper|library)-[a-z0-9-]+\.html)$/.test(href))throw Error('Invalid reading route');
     return {kind,href,title,author,subject,passages,fields:[title,author,subject,...passages].map(x=>onlineKey(x))};
   }));
 }
 const matches=[];
 for(const row of indexedNotes.get(data)){
   if(scope!=='all'&&scope!==row.kind)continue;
   if(!words.every(w=>row.fields.some(x=>x.includes(w)||(!quoted&&w.length>=4&&x.replace(/ /g,'').includes(w)))))continue;
   const scores=row.fields.map(x=>words.reduce((n,w)=>n+Number(x.includes(w)),0));
   const best=Math.max(...scores.slice(3));
   const hit=scores.indexOf(best,3)-3;
   const score=Number(row.fields[0]===needle)*100+scores[0]*6+scores[1]*3+best*2+
     Number(row.fields.slice(3).some(s=>s.includes(needle)))*4;
   matches.push({kind:row.kind,href:row.href,title:row.title,author:row.author,subject:row.subject,
      body:row.passages[hit],score,terms:words});
 }
 return matches.sort((a,b)=>b.score-a.score);
}
const online={statuteMatches,readingMatches,books:directBooks,topics,hosts,rank:onlineRank,bookURL,byKey,people,peers,chapters,ingest,total,load:loadCatalog,readAsset,normalize:onlineKey};
return {normalize,rank,crossIndex,bookOrder,online,related:()=>[]};
});
