'use strict';
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..');
const crypto=require('node:crypto');
function assetVersion(file){const bytes=fs.readFileSync(path.join(root,file));return crypto.createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex').slice(0,12);}
const {parseContent}=require('./import-reviewed.cjs');
const {validateEditorial}=require('./editorial-quality.cjs');
require('./reading-index.cjs').build();
const external=require('./online-index.cjs');
const engine=path.join(root,'data/discovery.js');
const before=fs.readFileSync(engine,'utf8'),after=external.patchSearch(before);
if(after!==before)fs.writeFileSync(engine,after);
const discovery=require('../../data/discovery.js');
const d=parseContent(fs.readFileSync(path.join(root,'data/content.js'),'utf8'));
const manifest=JSON.parse(fs.readFileSync(path.join(root,'data/library-seo.json'),'utf8'));
const detailRoutes=new Map(manifest.entries.map(e=>[e.id,'library-'+e.slug+'.html']));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const a=d.libraryAccess;
if(a?.mode!=='channel-free'||a.joinUrl!=='https://t.me/NevisaLibrary'||a.postBase!==a.joinUrl||a.baleChannelUrl!=='https://ble.ir/nevisalibrary')throw Error('Invalid public library configuration');;
const ids=new Set(),links=new Set();
for(const b of d.books){if(!/^book-[0-9]+$/.test(b.id)||ids.has(b.id)||links.has(b.link)||b.access!=='channel-free'||!b.link.startsWith(a.postBase+'/')||!/^[1-9]\d*$/.test(b.link.slice(a.postBase.length+1))||!b.basis)throw Error('Invalid library entry');validateEditorial(b);ids.add(b.id);links.add(b.link);}

const render=(d,h)=>{const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));const a=d.libraryAccess;const graph=discovery.crossIndex(d.books);const cats=graph.categories;const intro='<p>در کتابخانهٔ نویسا، آثار را بر پایهٔ عنوان، موضوع یا پدیدآورنده پیدا کنید. در بخش برخط، اثر در پایگاه مبدأ باز می‌شود. برای منابع کانال، پیوند تلگرام شما را به پیام اصلی می‌رساند و در بله باید عنوان را در کانال جست‌وجو کنید.</p><p><a class="cta" href="'+esc(a.joinUrl)+'" target="_blank" rel="noopener">کتابخانه در تلگرام</a> <a class="cta" href="'+esc(a.baleChannelUrl)+'" target="_blank" rel="noopener">کتابخانه در بله</a></p><p>مدخل‌های کانال نویسا '+d.books.length.toLocaleString('fa-IR')+' · معرفی مستقل: '+manifest.entries.length.toLocaleString('fa-IR')+' · <a href="./#books">جست‌وجو و پالایش کتاب‌ها</a> · <a href="sources.html">راهنمای منابع علوم اسلامی</a> · <a href="#topics">نمایهٔ موضوعی</a> · <a href="#comparisons">پیوندهای مفهومی</a> · <a href="#writers">پدیدآورندگان</a></p><p><strong>فهرست آثار نویسندگان:</strong> <a href="library-author-nader-ebrahimi.html">نادر ابراهیمی</a> · <a href="library-author-ali-safaei-haeri.html">علی صفایی حائری (عین صاد)</a></p><nav aria-label="موضوعات کتابخانه">'+cats.map(({key,fa})=>'<a href="#'+key+'">'+esc(fa)+'</a>').join('')+'</nav>';
const related=b=>{const items=graph.byBook.get(b.id).filter(t=>t.kind!=='category');return items.length?'<p>در نمایهٔ کتابخانه · '+items.map(t=>'<a href="#'+t.key+'">'+(t.kind==='author'?'آثار ':'')+esc(t.fa)+'</a>').join(' · ')+'</p>':'';};
const formats={ScholarlyArticle:'مقالهٔ پژوهشی',CreativeWork:'جزوه',LearningResource:'اسلاید آموزشی'};
const articles=cats.map(({key,fa})=>'<section id="'+key+'"><h2>'+esc(fa)+'</h2>'+d.books.filter(b=>b.cat===fa).map(b=>'<article id="'+esc(b.id)+'"><h3>'+esc(b.title)+'</h3>'+(formats[b.workType]?'<p><strong>'+formats[b.workType]+'</strong></p>':'')+(b.author?'<p><strong>پدیدآورنده:</strong> '+esc(b.author)+'</p>':'')+(b.descriptionFa?'<p>'+esc(b.descriptionFa)+'</p>':'')+'<p><a class="cta" href="'+esc(b.link)+'" target="_blank" rel="noopener">دریافت فایل از تلگرام</a>'+(b.baleAvailable===true?' <a class="cta" data-bale-channel="true" href="'+esc(a.baleChannelUrl)+'" target="_blank" rel="noopener">یافتن کتاب در کانال بله</a>':' <a href="'+esc(a.baleChannelUrl)+'" target="_blank" rel="noopener">کتابخانه در بله (انتقال تأیید نشده)</a>')+'</p>'+related(b)+'</article>').join('')+'</section>').join('');
h=h.replace(/(<main><h1>[\s\S]*?<\/h1>)[\s\S]*?(<section class="contact">)/,(_,a,b)=>a+'<section id="lookup" aria-label="جست‌وجوی کتابخانه" hidden><label for="titleSearch">یافتن کتاب در فهرست</label><div class="row"><input id="titleSearch" maxlength="180" type="search" placeholder="عنوان یا نام پدیدآورنده" autocomplete="off" aria-controls="matches"><button type="button" id="lookupClear">پاک کردن</button></div><output id="hitCount" role="status"></output><div id="matches" hidden></div><button id="moreTitles" hidden type="button">نمایش بیشتر</button></section>'+'<a href="#online" id="openReaders"><b>مطالعهٔ مستقیم علوم اسلامی ←</b><span>'+external.total.toLocaleString('fa-IR')+' مدخل برخط، بدون نیاز به پیام‌رسان</span></a>'+intro+articles+external.render()+b);
h=h.replace(/src="data\/discovery\.js(?:\?v=[a-f0-9]+)?"/g,'src="data/discovery.js?v='+assetVersion('data/discovery.js')+'"');
h=h.replaceAll('دسترسی رایگان به پیام‌های منابع در کانال کتابخانه نویسا.','معرفی کتاب‌ها و نویسندگان، دسته‌بندی موضوعی و پیوند مستقیم به کانال عمومی کتابخانه نویسا.').replaceAll('استعلام شرایط دسترسی.','معرفی کتاب‌ها و نویسندگان، دسته‌بندی موضوعی و پیوند مستقیم به کانال عمومی کتابخانه نویسا.');
const schema=JSON.stringify({"@context":"https://schema.org","@type":"ItemList",name:"فهرست منابع کتابخانه نویسا",numberOfItems:d.books.length,itemListElement:d.books.map((b,i)=>({"@type":"ListItem",position:i+1,name:b.title,url:"https://nevisaresearch.ir/"+(detailRoutes.get(b.id)||"library.html#"+b.id)}))}).replace(/</g,"\\u003c");
h=h.replace(/<script id="library-item-list" type="application\/ld\+json">[\s\S]*?<\/script>/,'').replace('</head>','<script id="library-item-list" type="application/ld+json">'+schema+'</script></head>');
return require('./render-library-seo.cjs').applyLibrarySeo(h,d,manifest);};
const p=path.join(root,'library.html');const h=render(d,fs.readFileSync(p,'utf8'));if((h.match(/<article id="book-/g)||[]).length!==d.books.length)throw Error('Static library generation failed');fs.writeFileSync(p,h);console.log(JSON.stringify({staticLibrary:d.books.length}));

const indexPath=path.join(root,'index.html');let index=external.home(fs.readFileSync(indexPath,'utf8'));for(const file of ['data/content.js','data/shop.js','data/discovery.js']){const re=new RegExp('src="'+file.replaceAll('.','\\.')+'(?:\\?v=[a-f0-9]+)?"','g');if(!re.test(index))throw Error('Missing asset '+file);index=index.replace(re,'src="'+file+'?v='+assetVersion(file)+'"');}
const guides={};
for(const e of manifest.entries){
 if(!ids.has(e.id)||guides[e.id]||!/^[a-z0-9-]+$/.test(e.slug))throw Error('Invalid reading guide');
 guides[e.id]='library-'+e.slug+'.html';
}
const pattern=/\/\* guide-paths \*\/[\s\S]*?\/\* end-guide-paths \*\//;
if(!pattern.test(index))throw Error('Missing guide map');
index=index.replace(pattern,'/* guide-paths */'+JSON.stringify(guides)+'/* end-guide-paths */');
fs.writeFileSync(indexPath,index);

// Keep independent reviewed library pages synchronized with the public catalog.
require('./render-library-seo.cjs').run();
require('./render-subjects.cjs').run();
