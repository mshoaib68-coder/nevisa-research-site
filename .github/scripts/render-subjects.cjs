'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..'),base='https://nevisaresearch.ir/';
const guides=require('./subject-guides.json');
const {articles}=require('./publications.json');
const api=require('../../data/discovery.js').online;
const art=require('./online-index.cjs').art();
const css=fs.readFileSync(path.join(__dirname,'subjects.css'),'utf8');
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const t=(fa,ar)=>`<span lang="fa">${esc(fa)}</span><span lang="ar">${esc(ar)}</span>`;
const count=k=>api.books.filter(b=>!k||b.subject===k).length;
const n=(k,l='fa-IR')=>count(k).toLocaleString(l);
const source=k=>k?'sources-'+k+'.html':'sources.html';
const reader=k=>'library.html#online'+(k?'-'+k:'');
const keys=Object.keys(guides);
const label=k=>api.topics[k][0];
const topic=k=>t(...api.topics[k]);
const tiles=ks=>ks.map(k=>`<a class="tile" href="${source(k)}"><b>${topic(k)}</b><small>${t(n(k)+' مدخل',n(k,'ar')+' مدخلًا')}</small><i aria-hidden="true">←</i></a>`).join('');
function page(k){
 const guide=guides[k],route=source(k),url=base+route;
 const title=k?'منابع '+label(k)+' | جست‌وجوی کتاب و مقاله در نویسا':'راهنمای منابع علوم اسلامی | جست‌وجوی موضوعی کتاب و مقاله در نویسا';
 const desc=k?'جست‌وجو در '+n(k)+' مدخل '+label(k)+'، دسترسی مستقیم به متن یا فهرست کتاب‌ها و مقاله‌های مرتبط. '+guide.question[0]:'منابع علوم اسلامی را در ۱۳ حوزه از قرآن و تفسیر تا فقه، حقوق و حدیث بیابید. با نمونهٔ پژوهش، پیوند کتاب در پایگاه مبدأ و مقالات مرتبط نویسا.';
 const header=k?topic(k):t('راهنمای منابع علوم اسلامی','دليل مصادر الدراسات الإسلامية');
 const links=k?guide.refs.map(([id])=>{const b=api.byKey.get(id);assert.equal(b?.subject,k,id);return [b.title,b.href]}):keys.map(id=>[label(id),base+source(id)]);
 const trail=[['نویسا پژوهش',base],['راهنمای منابع علوم اسلامی',base+source()]];
 if(k)trail.push([label(k),url]);
 const schema={'@context':'https://schema.org','@graph':[
  {'@type':'CollectionPage','@id':url,url,name:title,description:desc,inLanguage:['fa','ar'],isPartOf:{'@type':'WebSite',url:base,name:'نویسا پژوهش'},
   breadcrumb:{'@id':url+'#path'},mainEntity:{'@type':'ItemList',numberOfItems:links.length,
    itemListElement:links.map(([name,url],i)=>({'@type':'ListItem',position:i+1,name,url}))}},
  {'@type':'BreadcrumbList','@id':url+'#path',itemListElement:trail.map(([name,item],i)=>({'@type':'ListItem',position:i+1,name,item}))}]};
 const scope=k?t('جست‌وجو در '+n(k)+' مدخل '+label(k),'البحث في '+n(k,'ar')+' مدخلًا في '+api.topics[k][1]):t('جست‌وجو در '+n()+' مدخل','البحث في '+n(null,'ar')+' مدخلًا');
 let content='';
 if(k){
  const refs=guide.refs.map(([id,fa,ar])=>{
    const b=api.byKey.get(id);
    const host=api.hosts[b.host];
    return `<article><small>${t(fa,ar)}</small><h3 dir="auto">${esc(b.title)}</h3><p dir="auto">${esc(b.author)}</p><footer><a class="external" href="${esc(b.href)}" target="_blank" rel="noopener noreferrer">${t('مطالعه در '+host[0],'اقرأ في '+host[1])} ↖</a><a href="library.html#read-${id}">${t('مشخصات و نشان','البيانات والحفظ')}</a></footer></article>`;
  }).join('');
  const papers=guide.papers.map(slug=>{
    const a=articles.find(p=>p.slug===slug);assert(a&&/^paper-[a-z0-9-]+$/.test(slug)&&fs.existsSync(path.join(root,slug+'.html')));
    return `<a class="paper" href="${slug}.html"><b>${esc(a.title)}</b><span>${esc(a.authors.join('، '))}</span><small>${esc(a.cite)}</small></a>`;
  }).join('');
  const lookup=k==='law'?'<a class="verse" href="library.html#text-law">'+t('یافتن ماده‌های قوانین ایران','البحث في مواد القوانين الإيرانية')+' ←</a>':k==='quran'?`<a class="verse" href="library.html#text-quran?q=2%3A40">${t('مشاهدهٔ آیهٔ ۴۰ بقره','اقرأ الآية ٤٠ من سورة البقرة')} ←</a>`:'';
  content=`<section class="two"><div><h2>${t('کتاب‌ها و متون','الكتب والنصوص')}</h2><div class="refs">${refs}</div></div>
  <aside><h2>${t('یک پرسش پژوهشی','سؤال بحثي')}</h2><div class="prompt"><h3>${t(...guide.question)}</h3><p>${t(...guide.method)}</p>${lookup}</div></aside></section>
  <section><h2>${t('مقاله‌های مرتبط در نویسا','مقالات ذات صلة في نویسا')}</h2><div class="refs">${papers}</div></section>
  <section><h2>${t('حوزه‌های مرتبط','موضوعات ذات صلة')}</h2><nav class="related">${tiles(guide.related)}<a class="tile" href="sources.html"><b>${t('همهٔ حوزه‌ها','جميع الموضوعات')}</b><i aria-hidden="true">←</i></a></nav></section>`;
 }else{
  content=`<section><h2>${t('انتخاب حوزهٔ پژوهش','اختر مجال البحث')}</h2><nav class="topics">${tiles(keys)}</nav></section>
  <section class="note"><h2>${t('دامنهٔ جست‌وجو','نطاق البحث')}</h2><p>${t('جست‌وجوی کتاب بر عنوان، نام پدیدآور و موضوع تکیه دارد. پیوند مطالعه، صفحهٔ اثر یا فهرست فصل‌ها را در کتابخانهٔ مبدأ باز می‌کند. چاپ و شمارهٔ صفحه را در همان نسخه بررسی کنید.','يتيح الفهرس البحث بالعنوان والمؤلف والموضوع. يفتح رابط القراءة صفحة الكتاب أو فهرس فصوله في المكتبة الأصلية. تحقّق من الطبعة ورقم الصفحة في النسخة التي تقرؤها.')}</p>
  <a href="library.html#text-quran">${t('جست‌وجوی متن قرآن','البحث في نص القرآن')}</a> · <a href="library.html#text-law">${t('جست‌وجوی مواد قوانین','البحث في مواد القوانين')}</a> · <a href="library.html#text-notes">${t('متن معرفی‌ها و راهنماها','نصوص التعريف والأدلة')}</a> · <a href="library.html#text-english">${t('نمایهٔ دو کتاب انگلیسی','فهرس كتابين بالإنجليزية')}</a></section>`;
 }
 const examples=k?guide.terms.map(x=>`<a href="${reader(k)}?q=${encodeURIComponent(x)}">${esc(x)}</a>`).join(''):'';
 return `<!doctype html>
<html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${url}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:type" content="website"><meta property="og:url" content="${url}">
<script type="application/ld+json">${JSON.stringify(schema).replace(/</g,'\\u003c')}</script><style>${css}</style>
<script>try{if(localStorage.getItem('nevisa-lang')==='ar')document.documentElement.lang='ar'}catch{}</script></head>
<body><header><nav><a class="brand" href="/">نویسا پژوهش</a><a href="library.html#online">${t('جست‌وجو','البحث')}</a><a href="publications.html">${t('مقالات','المقالات')}</a><a href="academy.html">${t('دوره‌ها','الدورات')}</a><button id="language" hidden>${t('العربية','فارسی')}</button></nav></header>
<main><nav class="trail"><a href="/">${t('خانه','الرئيسية')}</a> / ${k?`<a href="sources.html">${t('راهنمای منابع','دليل المصادر')}</a> / `:''}${header}</nav>
<section class="cover"><div><small>${k?t('راهنمای منابع علوم اسلامی','دليل مصادر الدراسات الإسلامية'):t('۱۳ موضوع پژوهشی','١٣ مجالًا بحثيًا')}</small>
<h1>${header}</h1><p>${k?t(api.topics[k][3],api.topics[k][4]):t('از هر موضوع به کتاب‌ها، مقاله‌ها و یک نمونهٔ عملی برای بررسی منابع برسید.','تصفّح الكتب والمقالات في كل مجال مع مثال عملي على دراسة المصادر.')}</p></div>${art}
<div class="action"><a href="${reader(k)}">${scope} ←</a><div class="examples">${examples}</div></div></section>
${content}
<footer class="end"><a href="library.html#online">${t('جست‌وجوی پیشرفته','البحث المتقدّم')}</a><a href="/#contact">${t('پیشنهاد منبع یا گزارش خطا','اقتراح مصدر أو إبلاغ عن خطأ')}</a></footer></main>
<script>const lang=document.getElementById('language');lang.hidden=false;lang.onclick=()=>{const el=document.documentElement;el.lang=el.lang==='fa'?'ar':'fa';try{localStorage.setItem('nevisa-lang',el.lang)}catch{}};</script></body></html>
`;
}
function run(check=false){
 assert.deepEqual(keys,Object.keys(api.topics));
 for(const id of 'ems')api.ingest(id,require('../../data/catalog-'+id+'.json'));
 assert.equal(api.books.length,api.total);
 const xml=path.join(root,'sitemap.xml'),old=fs.readFileSync(xml,'utf8');
 let next=old.replace(/^  <url><loc>https:\/\/nevisaresearch\.ir\/sources(?:-[a-z]+)?\.html<\/loc><\/url>\n/gm,'');
 let rows='';
 for(const k of ['',...keys]){
  assert(!k||/^[a-z]+$/.test(k));
  if(k){
   const g=guides[k];assert.equal(new Set(g.refs.map(x=>x[0])).size,4);
   assert(g.related.every(x=>keys.includes(x)&&x!==k)&&new Set(g.papers).size===2);
   if(check)for(const term of g.terms){const size=api.rank(term,k).length;assert(size>0&&size<count(k),'Ineffective query: '+term)}
  }
  const route=source(k),file=path.join(root,route),html=page(k);
  if(check)assert(fs.readFileSync(file,'utf8')===html,'Rebuild '+route);
  else fs.writeFileSync(file,html);
  rows+='  <url><loc>'+base+route+'</loc></url>\n';
 }
 const marker='  <url><loc>'+base+'research-training.html';
 assert(next.includes(marker));next=next.replace(marker,rows+marker);
 if(check)assert.equal(next,old,'Rebuild sitemap');else fs.writeFileSync(xml,next);
}
if(require.main===module)run(process.argv.includes('--check'));
module.exports={run};
