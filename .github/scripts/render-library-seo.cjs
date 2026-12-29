'use strict';
const fs=require('node:fs'),path=require('node:path');const root=path.resolve(__dirname,'../..');
// This page is an alphabetical reference index. It does not prescribe a sequence.
const {crossIndex}=require('../../data/discovery.js');
const networkBase='https://nevisaresearch.ir/library.html#';
const linksOf=(graph,b,esc,prefix='library.html')=>graph.byBook.get(b.id).map(x=>
 '<a href="'+prefix+'#'+x.key+'">'+(x.kind==='author'?'آثار ':'')+esc(x.fa)+'</a>').join(' · ');
// A comparison is an undirected editorial connection, never a citation or a prerequisite.
function validateManifest(m){
 if(!Array.isArray(m.entries))throw Error('Missing editorial entries');
 const ids=new Set(),slugs=new Set(['author-nader-ebrahimi','author-ali-safaei-haeri']);
 for(const e of m.entries){
  if(typeof e.id!=='string'||!/^book-[0-9]+$/.test(e.id)||ids.has(e.id))throw Error('Invalid or duplicate editorial book ID: '+e.id);
  if(typeof e.slug!=='string'||!/^[a-z0-9-]+$/.test(e.slug)||slugs.has(e.slug))throw Error('Invalid, duplicate or reserved editorial slug: '+e.slug);
  ids.add(e.id);slugs.add(e.slug);
 }
}
function testManifest(){
 const assert=require('node:assert/strict');
 const entries=Array.from({length:10000},(_,i)=>({id:'book-'+(i+1),slug:'test-work-'+(i+1)}));
 assert.doesNotThrow(()=>validateManifest({entries}));
 for(const bad of [{id:entries[0].id,slug:'unique'},{id:'book-10001',slug:entries[0].slug},{id:'book-10001',slug:'author-nader-ebrahimi'},{id:'book-10001',slug:'../index'},{id:'not-a-book',slug:'unique'}])
  assert.throws(()=>validateManifest({entries:[...entries,bad]}));
}
function comparisonIndex(m){
 validateManifest(m);
 const adjacency=new Map(m.entries.map(e=>[e.id,[]])),seen=new Set();
 for(const edge of m.comparisons||[]){
  const {a,b,title,note}=edge,key=[a,b].sort().join('/');
  if(!adjacency.has(a)||!adjacency.has(b)||a===b||seen.has(key)||!title?.trim()||!note?.trim())throw Error('Invalid comparison '+key);
  seen.add(key);
  adjacency.get(a).push({...edge,other:b});
  adjacency.get(b).push({...edge,other:a});
 }
 return adjacency;
}
function renderNetwork(d,m,esc){
 const graph=crossIndex(d.books),paths=new Map(m.entries.map(e=>[e.id,'library-'+e.slug+'.html']));
 const books=new Map(d.books.map(b=>[b.id,b]));
 const work=id=>'<a href="'+paths.get(id)+'">'+esc(books.get(id).title)+'</a>';
 const comparisons=(m.comparisons||[]).map(({a,b,title,note})=>
  '<details class="comparison"><summary>'+esc(title)+'</summary><p>'+work(a)+' و '+work(b)+'</p><p>'+esc(note)+'</p></details>'
 ).join('');
 const compare=comparisons?'<section id="comparisons" class="catalog-index"><h2>پیوندهای مفهومی میان آثار</h2><p>هر عنوان را باز کنید تا دو اثر و وجه مقایسهٔ آن‌ها را ببینید. این پیوندها برداشت تحریریه‌اند و بر ارجاع مستقیم نویسندگان به یکدیگر دلالت ندارند.</p><div class="term-groups">'+comparisons+'</div></section>':'';
 const digits=n=>n.toLocaleString('fa-IR');
 const sections=groups=>groups.map(g=>{
  const links=g.items.map(b=>'<li><a href="'+(paths.get(b.id)||'#'+b.id)+'">'+esc(b.title)+'</a>'+(g.kind!=='author'&&b.author?' — '+esc(b.author):'')+'</li>').join('');
  return '<details class="subject-set" id="'+g.key+'"><summary>'+esc(g.fa)+' <span>('+digits(g.items.length)+')</span></summary><ul>'+links+'</ul></details>';
 }).join('');
 const schema={'@context':'https://schema.org','@type':'DefinedTermSet','@id':networkBase+'topics',name:'موضوع‌های کتابخانهٔ نویسا',
  hasDefinedTerm:graph.topics.map(t=>({'@type':'DefinedTerm','@id':networkBase+t.key,name:t.fa,alternateName:t.ar,url:networkBase+t.key}))};
 const machine='<script type="application/ld+json">'+JSON.stringify(schema).replace(/</g,'\\u003c')+'</script>';
 const style='<style>.comparison{background:white;border-radius:12px;padding:10px 15px;overflow-wrap:anywhere}.comparison summary{color:#075a54;font-weight:700;cursor:pointer}.comparison[open]{grid-column:1/-1}.comparison a{text-decoration:underline}#comparisons{scroll-margin-top:70px}.catalog-index{margin:24px 0;padding:22px;background:#f1f7f5;border:1px solid #c7ded9;border-radius:18px}.catalog-index h2{margin-top:0}.catalog-index h3{margin-bottom:10px}.term-groups{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:8px;align-items:start}.subject-set{background:#fff;border-radius:10px;padding:4px 14px;scroll-margin-top:60px}.subject-set summary{cursor:pointer;color:#075a54;font-weight:bold;padding:8px 0;overflow-wrap:anywhere}.subject-set summary span{color:#576679;font-weight:400}.subject-set[open]{grid-column:1/-1}.subject-set:target{outline:2px solid #0d7369}.subject-set ul{margin-block:6px 14px;padding-inline-start:22px}.subject-set li{margin:6px 0}.catalog-index a{text-underline-offset:4px}article:target{outline:2px solid #0d7369;scroll-margin-top:60px}@media(max-width:600px){.catalog-index{padding:12px}}</style>';
 const behavior='<script>(()=>{function openTerm(){const el=document.getElementById(location.hash.slice(1));if(!el||!el.classList.contains("subject-set"))return;el.open=true;requestAnimationFrame(()=>el.scrollIntoView({block:"start"}))}window.addEventListener("hashchange",openTerm);window.addEventListener("pageshow",openTerm);document.addEventListener("click",e=>{const a=e.target.closest("a");if(a&&a.hash===location.hash)openTerm()})})();</script>';
 return style+'<section class="catalog-index" id="topics" aria-labelledby="topic-title"><h2 id="topic-title">نمایهٔ موضوعی و پدیدآورندگان</h2><p>یک اثر ممکن است در چند موضوع دیده شود. عنوان هر موضوع را باز کنید تا کتاب‌های آن را به‌ترتیب الفبا ببینید. این نمایه با افزوده‌شدن آثار گسترش می‌یابد.</p><h3>موضوع‌ها</h3><div class="term-groups">'+sections(graph.topics)+'</div><h3 id="writers">پدیدآورندگان با بیش از یک عنوان</h3><p><a href="library-author-ali-safaei-haeri.html">معرفی آثار علی صفایی حائری (عین صاد)</a> · <a href="library-author-nader-ebrahimi.html">معرفی آثار نادر ابراهیمی</a></p><div class="term-groups">'+sections(graph.authors)+'</div></section>'+compare+machine+behavior;
}
function naderHub(works,urls,esc,base,hub){
 const volumes=['اول','دوم','سوم','چهارم','پنجم','ششم','هفتم'];
 const groups=['آتش بدون دود','بر جاده‌های آبی سرخ'].map(title=>({title,books:works.filter(b=>volumes.some(v=>b.title===title+' — جلد '+v)).sort((a,b)=>volumes.indexOf(a.title.split(' — جلد ')[1])-volumes.indexOf(b.title.split(' — جلد ')[1]))})).filter(g=>g.books.length);
 const grouped=new Set(groups.flatMap(g=>g.books.map(b=>b.id))),other=works.filter(b=>!grouped.has(b.id));
 const href=b=>urls.get(b.id)||'library.html#'+b.id,number=n=>n.toLocaleString('fa-IR');
 const title='کتاب‌های نادر ابراهیمی؛ فهرست آثار و جلدها';
 const description='فهرست '+number(works.length)+' مدخل نادر ابراهیمی در کتابخانه نویسا؛ جلدهای آتش بدون دود و بر جاده‌های آبی سرخ، دیگر آثار، معرفی و پیوند دسترسی.';
 const groupBody=groups.length?'<section class="panel" id="nader-volumes"><h2>آثار چندجلدی</h2><p>جلدهای موجود در نمایه، به شمارهٔ جلد فهرست شده‌اند. این ترتیب صرفاً کتاب‌شناختی است.</p>'+groups.map(g=>'<h3>'+esc(g.title)+'</h3><ul>'+g.books.map(b=>'<li><a href="'+esc(href(b))+'">'+esc(b.title)+'</a></li>').join('')+'</ul>').join('')+'</section>':'';
 const body='<section class="panel"><p>این صفحه '+number(works.length)+' مدخل ثبت‌شده از نادر ابراهیمی در کتابخانه نویسا را گرد آورده است. شماره جلدها جداگانه شمرده شده‌اند؛ این فهرست ادعای پوشش کامل آثار نویسنده ندارد.</p><p>هر عنوان به معرفی مستقل یا مدخل کتابخانه می‌رسد؛ مشخصات چاپ و امکان دسترسی را در صفحه همان اثر بررسی کنید.</p><nav aria-label="بخش‌های فهرست آثار">'+(groups.length?'<a href="#nader-volumes">آثار چندجلدی</a>':'')+'<a href="#nader-titles">دیگر عنوان‌ها</a><a href="library.html#topics">نمایه موضوعی کتابخانه</a></nav></section>'+groupBody+'<section class="panel" id="nader-titles"><h2>دیگر عنوان‌های موجود (به ترتیب الفبا)</h2><ul>'+other.map(b=>'<li><a href="'+esc(href(b))+'"><strong>'+esc(b.title)+'</strong></a><p>'+esc(b.descriptionFa)+'</p></li>').join('')+'</ul></section>';
 const ordered=[...groups.flatMap(g=>g.books),...other];
 const schema={'@context':'https://schema.org','@type':'CollectionPage',name:'کتاب‌های نادر ابراهیمی',url:base+hub,inLanguage:'fa',about:{'@type':'Person','@id':base+hub+'#author',name:'نادر ابراهیمی'},mainEntity:{'@type':'ItemList',numberOfItems:ordered.length,itemListElement:ordered.map((b,i)=>({'@type':'ListItem',position:i+1,name:b.title,url:base+href(b)}))}};
 return {title,description,body,schema};
}
function buildPages(d,m){
 const adjacency=comparisonIndex(m);
 const graph=crossIndex(d.books);
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));const json=o=>JSON.stringify(o).replace(/</g,'\\u003c');const base='https://nevisaresearch.ir/';const map=new Map(d.books.map(b=>[b.id,b]));const urls=new Map(m.entries.map(e=>[e.id,'library-'+e.slug+'.html']));const hub='library-author-nader-ebrahimi.html';const pages={};const css='*{box-sizing:border-box}body{margin:0;background:#f7f6f2;color:#1f2937;font:17px/1.95 Vazirmatn,Tahoma,Arial,sans-serif}header,main,footer{max-width:900px;margin:auto;padding:18px}nav{display:flex;flex-wrap:wrap;gap:12px}a{color:#075f57}h1,h2{color:#183152;line-height:1.55}h1{font-size:clamp(1.7rem,5vw,2.4rem)}h2{font-size:1.35rem}.panel{background:white;border:1px solid #e4e2dd;border-radius:16px;padding:22px;margin:16px 0}p{margin:0 0 12px}.cta{display:inline-block;background:#0d6e66;color:#fff;padding:9px 15px;border-radius:10px;text-decoration:none}a:focus-visible{outline:3px solid #ad7416;outline-offset:3px}li{margin:6px 0}.muted{color:#4b5563}@media(max-width:600px){header,main,footer{padding:12px}.panel{padding:15px}}';
 const shell=(file,title,desc,heading,body,schema)=>`<!doctype html>\n<html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(title)} | نویسا</title><meta name="description" content="${esc(desc)}"><meta name="robots" content="index, follow"><link rel="canonical" href="${base+file}"><meta property="og:type" content="website"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${base+file}"><meta property="og:locale" content="fa_IR"><script type="application/ld+json">${json(schema)}</script><style>${css}</style></head><body><header><nav aria-label="مسیر صفحه"><a href="/">نویسا پژوهش</a><a href="library.html">کتابخانه نویسا</a></nav></header><main><h1>${esc(heading)}</h1>${body}</main><footer><nav><a href="library.html">فهرست کتاب‌ها</a><a href="research-training.html">آموزش پژوهش</a><a href="https://ble.ir/nevisalibrary" target="_blank" rel="noopener">کتابخانه در بله</a><a href="/">صفحه اصلی</a></nav></footer></body></html>\n`;
 for(const e of m.entries){const b=map.get(e.id);if(!b||!b.author||!b.descriptionFa||!/^library-[a-z0-9-]+\.html$/.test(urls.get(e.id))||!['copyedited','evidence-reviewed'].includes(b.editorialStatus)||b.access!=='channel-free'||!/^https:\/\/t\.me\/NevisaLibrary\/[1-9]\d*$/.test(b.link))throw Error('Unverified editorial page '+e.id);if(e.context.length<170||e.reading.length<150)throw Error('Thin content '+e.id);
 const file=urls.get(e.id),author=b.author;const facets=graph.byBook.get(b.id),terms=facets.filter(t=>t.kind==='topic');const evidenceNote=e.editorialBasis&&!e.editionNote?'<p class="muted">معرفی در سطح اثر، بر پایه اطلاعات کتاب‌شناختی کتابخانه؛ پرسش‌ها و راهنمای خواندن، پیشنهاد تحریریه نویسا هستند. مشخصات چاپ و ترجمه این نسخه باید جداگانه احراز شوند.</p>':'';const refs=e.sources.length?'<section class="panel"><h2>منابع معرفی اثر</h2><ul>'+e.sources.map((u,i)=>'<li><a href="'+esc(u)+'" rel="noopener" target="_blank">'+(u.includes('parand.se')?'معرفی و مشخصات اثر در راوی حکایت باقی':u.includes('koodak.tv')?'گزارش تجدید چاپ آثار نادر ابراهیمی':u.includes('penguinrandomhouse')?'معرفی ناشر':u.includes('lepetitprince')?'وبگاه رسمی اثر':'منبع کتاب‌شناختی '+(i+1))+'</a></li>').join('')+'</ul></section>':'';
 const edges=adjacency.get(e.id);
 const comparison=edges.length?'<section class="panel"><h2>پیوندهای مفهومی</h2>'+edges.map(x=>'<h3>'+esc(x.title)+'</h3><p>'+esc(x.note)+'</p><p>اثر مرتبط · <a href="'+urls.get(x.other)+'">'+esc(map.get(x.other).title)+'</a></p>').join('')+'<a href="library.html#comparisons">همهٔ مقایسه‌های تحریریه</a></section>':'';
 const format=({ScholarlyArticle:'مقاله',LearningResource:'مجموعهٔ آموزشی'})[b.workType]||'کتاب';
 const enhanced=e.enhanced===true;
 const relatedIds=new Set();
 let enhancedBody='',faqSchema=null;
 if(enhanced){
  const sameAuthor=d.books.filter(x=>x.id!==b.id&&x.author===author&&urls.has(x.id));
  const myTerms=new Set(terms.map(t=>t.key));
  const sameCat=d.books.filter(x=>x.id!==b.id&&x.cat===b.cat&&urls.has(x.id))
   .map(x=>({x,score:graph.byBook.get(x.id).filter(t=>t.kind==='topic'&&myTerms.has(t.key)).length}))
   .sort((p,q)=>q.score-p.score||p.x.title.localeCompare(q.x.title,'fa')).slice(0,6).map(o=>o.x);
  for(const x of [...sameAuthor,...sameCat])relatedIds.add(x.id);
  const li=x=>'<li><a href="'+urls.get(x.id)+'"><strong>'+esc(x.title)+'</strong></a> — '+esc(x.author)+'<p>'+esc(x.descriptionFa)+'</p></li>';
  const authorSec=sameAuthor.length?'<section class="panel"><h2>آثار دیگر '+esc(author)+' در کتابخانهٔ نویسا</h2><ul>'+sameAuthor.map(li).join('')+'</ul></section>':'';
  const catSec=sameCat.length?'<section class="panel"><h2>کتاب‌های هم‌موضوع در حوزهٔ '+esc(b.cat)+'</h2><ul>'+sameCat.map(li).join('')+'</ul><p><a href="library.html#topics">نمایهٔ موضوعی و پدیدآورندگان کتابخانه</a></p></section>':'';
  const faqs=[
   ['کتاب «'+b.title+'» اثر کیست؟','پدیدآورندهٔ این اثر '+author+' است و در حوزهٔ '+b.cat+' در کتابخانهٔ نویسا معرفی شده است.'],
   ['این کتاب برای چه کسانی مناسب است؟',e.audience],
   ['چگونه به فایل کتاب «'+b.title+'» دسترسی پیدا کنم؟','از پیوند «دریافت فایل از تلگرام» در همین صفحه به پیام کتاب در کانال کتابخانهٔ نویسا می‌رسید؛ مشخصات چاپ و ترجمهٔ نسخه را در همان مدخل بررسی کنید.']
  ];
  enhancedBody=authorSec+catSec+'<section class="panel"><h2>پرسش‌های پرتکرار دربارهٔ این کتاب</h2>'+faqs.map(f=>'<h3>'+esc(f[0])+'</h3><p>'+esc(f[1])+'</p>').join('')+'</section>';
  faqSchema={'@type':'FAQPage','@id':base+file+'#faq',mainEntity:faqs.map(f=>({'@type':'Question',name:f[0],acceptedAnswer:{'@type':'Answer',text:f[1]}}))};
 }
 const body='<section class="panel"><p class="muted">'+esc(b.cat)+' · معرفی اثر</p><p><strong>'+(e.preparer?'تهیه‌کننده':'پدیدآورنده')+':</strong> '+esc(author)+'</p><p>'+esc(b.descriptionFa)+'</p><h2>درباره '+format+'</h2><p>'+esc(e.context)+'</p>'+evidenceNote+'</section><section class="panel"><h2>راهنمای خواندن و گفت‌وگو</h2><p>'+esc(e.reading)+'</p><p><strong>برای چه کسانی مناسب است؟</strong> '+esc(e.audience)+'</p></section><section class="panel"><h2>اطلاعات نسخه و دسترسی</h2><p>'+esc(e.editionNote||'این صفحه معرفی خود اثر است. برای مشخصات چاپ، ترجمه و شرایط دسترسی به نسخه، مدخل کتابخانه و شناسنامه نسخه مورد نظر را بررسی کنید.')+'</p><a class="cta" href="'+esc(b.link)+'" target="_blank" rel="noopener">دریافت فایل از تلگرام</a><p>'+(b.baleAvailable===true?'<a class="cta" data-bale-channel="true" href="https://ble.ir/nevisalibrary" target="_blank" rel="noopener">یافتن کتاب در کانال بله</a>':'<a href="https://ble.ir/nevisalibrary" target="_blank" rel="noopener">کتابخانه نویسا در بله</a> — انتقال این کتاب به بله هنوز تأیید نشده است.')+'</p><a href="library.html#'+esc(b.id)+'">مشاهده مدخل '+esc(b.title)+' در کتابخانه</a></section>'+comparison+refs+(author==='علی صفایی حائری'?'<p><a class="cta" href="library-author-ali-safaei-haeri.html">فهرست آثار علی صفایی حائری</a></p>':'')+(author==='نادر ابراهیمی'?'<p><a href="'+hub+'">فهرست آثار نادر ابراهیمی در نویسا</a></p>':'')+enhancedBody+'<section class="panel"><h2>این اثر در نمایهٔ کتابخانه</h2><p>'+linksOf(graph,b,esc)+'</p><a href="library.html#topics">همهٔ موضوع‌ها و پدیدآورندگان</a></section>';
 const schema={'@context':'https://schema.org','@graph':[{'@type':'WebPage','@id':base+file+'#page',url:base+file,name:e.title,description:b.descriptionFa,inLanguage:'fa',isPartOf:{'@id':base+'library.html'},...((edges.length||relatedIds.size)?{relatedLink:[...edges.map(x=>base+urls.get(x.other)),...[...relatedIds].map(id=>base+urls.get(id))]}:{}),mainEntity:{'@id':base+file+'#work'}},{'@type':b.workType||'Book','@id':base+file+'#work',name:b.title,...(b.editor?{editor:{'@type':'Person',name:b.editor}}:{}),...(e.translator?{translator:{'@type':'Person',name:e.translator}}:{}),...(e.doi?{identifier:'https://doi.org/'+e.doi}:{}),author:e.authors?e.authors.map(name=>({'@type':'Person',name})):author==='جمعی از نویسندگان'||author.startsWith('منسوب به ')?author:{'@type':author.startsWith('مرکز ')?'Organization':'Person',name:author,...(author==='علی صفایی حائری'?{'@id':base+'library-author-ali-safaei-haeri.html#author'}:{})},description:b.descriptionFa,url:base+file,genre:b.cat,...(terms.length?{about:terms.map(t=>({'@type':'DefinedTerm','@id':networkBase+t.key,name:t.fa,inDefinedTermSet:{'@id':networkBase+'topics'}}))}:{})},...(faqSchema?[faqSchema]:[]),{'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'نویسا',item:base},{'@type':'ListItem',position:2,name:'کتابخانه',item:base+'library.html'},{'@type':'ListItem',position:3,name:b.title,item:base+file}]}]};pages[file]=shell(file,e.title,b.descriptionFa,b.title+' — '+author,body,schema);}
 const works=d.books.filter(b=>b.author==='نادر ابراهیمی').sort((a,b)=>a.title.localeCompare(b.title,'fa',{numeric:true}));const nader=naderHub(works,urls,esc,base,hub);pages[hub]=shell(hub,nader.title,nader.description,'کتاب‌های نادر ابراهیمی',nader.body,nader.schema);
 const authorName='علی صفایی حائری',authorFile='library-author-ali-safaei-haeri.html';
 const shelf=d.books.filter(b=>b.author===authorName).sort((a,b)=>a.title.localeCompare(b.title,'fa',{numeric:true}));
 const intro='فهرست الفبایی کتاب‌های علی صفایی حائری، با نام قلمی عین صاد، در کتابخانهٔ نویسا. برای هر اثر، معرفی و پیوند دسترسی به همان عنوان را می‌بینید.';
 const about={'@type':'Person','@id':base+authorFile+'#author',name:authorName,alternateName:['عین صاد','عین.صاد','علی صفائی حائری']};
 const schemaHub={'@context':'https://schema.org','@type':'CollectionPage',url:base+authorFile,name:'آثار علی صفایی حائری',inLanguage:'fa',about,
  mainEntity:{'@type':'ItemList',name:'فهرست الفبایی آثار علی صفایی حائری',itemListOrder:'https://schema.org/ItemListOrderAscending',numberOfItems:shelf.length,itemListElement:shelf.map((b,i)=>({'@type':'ListItem',position:i+1,name:b.title,url:base+(urls.get(b.id)||'library.html#'+b.id)}))}};
 const list=shelf.map(b=>'<li><a href="'+(urls.get(b.id)||'library.html#'+b.id)+'"><strong>'+esc(b.title)+'</strong></a><p>'+esc(b.descriptionFa)+'</p></li>').join('');
 pages[authorFile]=shell(authorFile,'آثار علی صفایی حائری (عین صاد) در کتابخانهٔ نویسا',intro,'کتاب‌های علی صفایی حائری (عین صاد)',
  '<section class="panel"><p>'+intro+'</p><a href="library.html#topics">نمایهٔ موضوعی کتابخانه</a><h2>عنوان‌های موجود</h2><ul class="author-catalog">'+list+'</ul></section>',schemaHub);
 return pages;
}
function applyLibrarySeo(html,d,m){const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));const by=new Map(d.books.map(b=>[b.id,b]));html=html.replace(/<!-- library-seo:start -->[\s\S]*?<!-- library-seo:end -->/g,'');validateManifest(m);const entries=new Map(m.entries.map(e=>[e.id,e])),matched=new Set();html=html.replace(/(<article id="(book-[0-9]+)"><h3>)([\s\S]*?)(<\/h3>)/g,(whole,open,id,title,close)=>{const e=entries.get(id);if(!e)return whole;if(matched.has(id)||!by.has(id))throw Error('Duplicate or unknown library article '+id);matched.add(id);return open+'<a href="library-'+e.slug+'.html">'+esc(by.get(id).title)+'</a>'+close;});const links=m.entries.map(e=>{if(!matched.has(e.id))throw Error('Missing library article '+e.id);const b=by.get(e.id);return '<li><a href="library-'+e.slug+'.html">'+esc(b.title)+' — '+esc(b.author)+'</a></li>';});const featured='<!-- library-seo:start -->'+renderNetwork(d,m,esc)+'<section aria-label="معرفی کتاب‌ها"><details><summary style="cursor:pointer;font-weight:bold;padding:12px">معرفی تفصیلی آثار ('+m.entries.length.toLocaleString('fa-IR')+')</summary><ul>'+links.sort((a,b)=>a.replace(/<[^>]*>/g,'').localeCompare(b.replace(/<[^>]*>/g,''),'fa',{numeric:true})).join('')+'</ul></details></section><!-- library-seo:end -->';return html.replace(/<section id="category-\d+">/,first=>featured+first);}
function applySitemap(s,m){const names=[...m.entries.map(e=>'library-'+e.slug+'.html'),'library-author-nader-ebrahimi.html','library-author-ali-safaei-haeri.html'];const dates=new Map(m.entries.filter(e=>e.lastmod).map(e=>['library-'+e.slug+'.html',e.lastmod]));// Changing one comparison only changes its two destinations.
const paths=new Map(m.entries.map(e=>[e.id,'library-'+e.slug+'.html']));
for(const edge of m.comparisons||[]){
 const revision=edge.lastmod||m.updated;
 if(!/^\d{4}-\d{2}-\d{2}$/.test(revision))throw Error('Invalid comparison revision');
 for(const id of [edge.a,edge.b]){
  const file=paths.get(id);
  if(!file)throw Error('Unresolved comparison');
  if(!dates.has(file)||dates.get(file)<revision)dates.set(file,revision);
 }
}
for(const name of names)if(!dates.has(name)||dates.get(name)<'2026-12-13')dates.set(name,'2026-12-13');for(const [name,date] of Object.entries(m.authorHubUpdated||{})){if(!['library-author-nader-ebrahimi.html','library-author-ali-safaei-haeri.html'].includes(name)||!/^\d{4}-\d{2}-\d{2}$/.test(date))throw Error('Invalid hub revision date');dates.set(name,date);}s=s.replace(/  <url><loc>https:\/\/nevisaresearch\.ir\/library-(?:author-)?[a-z0-9-]+\.html<\/loc><lastmod>[^<]+<\/lastmod><\/url>\n/g,'');s=s.replace(/(<loc>https:\/\/nevisaresearch\.ir\/(?:library\.html)?<\/loc><lastmod>)[^<]+/g,(_,tag)=>tag+(tag.includes('library.html')?m.updated:[m.updated,'2026-12-29'].sort().pop()));
return s.replace('</urlset>',names.map(p=>'  <url><loc>https://nevisaresearch.ir/'+p+'</loc><lastmod>'+(dates.get(p)||m.updated)+'</lastmod></url>\n').join('')+'</urlset>');}
function run(){if(process.argv.includes('--check'))testManifest();const d=require('./import-reviewed.cjs').parseContent(fs.readFileSync(path.join(root,'data/content.js'),'utf8'));const m=JSON.parse(fs.readFileSync(path.join(root,'data/library-seo.json'),'utf8'));const pages=buildPages(d,m);for(const [f,s] of Object.entries(pages)){const p=path.join(root,f);if(process.argv.includes('--check')){if(!fs.existsSync(p)||fs.readFileSync(p,'utf8')!==s)throw Error('Stale page '+f);}else fs.writeFileSync(p,s);}const p=path.join(root,'sitemap.xml'),s=fs.readFileSync(p,'utf8'),next=applySitemap(s,m);if(process.argv.includes('--check')){if(s!==next)throw Error('Stale sitemap');const h=fs.readFileSync(path.join(root,'library.html'),'utf8');for(const f of Object.keys(pages)){if(!h.includes('href="'+f+'"')||!s.includes('<loc>https://nevisaresearch.ir/'+f+'</loc>'))throw Error('Undiscoverable '+f);const page=pages[f];if((page.match(/<h1>/g)||[]).length!==1||!page.includes('href="https://nevisaresearch.ir/'+f+'"'))throw Error('SEO metadata '+f);} }else{fs.writeFileSync(p,next);const l=path.join(root,'library.html');fs.writeFileSync(l,applyLibrarySeo(fs.readFileSync(l,'utf8'),d,m));}console.log(JSON.stringify({independentLibraryPages:Object.keys(pages).length,editorialEntries:m.entries.length,authorHubs:2}));}
if(require.main===module)run();module.exports={applyLibrarySeo,buildPages,applySitemap,run};
