'use strict';
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..');
const {parseContent}=require('./import-reviewed.cjs');
const d=parseContent(fs.readFileSync(path.join(root,'data/content.js'),'utf8'));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const a=d.libraryAccess;
if(a?.mode!=='channel-free'||!/^https:\/\/t\.me\/(?:\+[A-Za-z0-9_-]+|joinchat\/[A-Za-z0-9_-]+|[A-Za-z0-9_]{5,})$/.test(a.joinUrl)||!/^https:\/\/t\.me\/(?:c\/[0-9]+|[A-Za-z0-9_]{5,})$/.test(a.postBase))throw Error('Invalid library reader configuration');
const ids=new Set(),links=new Set();
for(const b of d.books){if(!/^book-[0-9]+$/.test(b.id)||ids.has(b.id)||links.has(b.link)||b.access!=='channel-free'||!b.link.startsWith(a.postBase+'/')||!/^[1-9]\d*$/.test(b.link.slice(a.postBase.length+1))||!b.descriptionFa||!b.descriptionAr||!b.basis)throw Error('Invalid library entry');ids.add(b.id);links.add(b.link);}
const p=path.join(root,'library.html');let h=fs.readFileSync(p,'utf8');
const intro='<p>کتابخانه نویسا، جایی برای کشف منابع تازه و ادامه مسیر مطالعه است. برای دریافت فایل‌ها، یک‌بار رایگان عضو کانال کتابخانه شوید؛ سپس پیوند هر اثر شما را به پیام اصلی آن در تلگرام می‌رساند.</p><p><a class="cta" href="'+esc(a.joinUrl)+'" target="_blank" rel="noopener">عضویت رایگان در کتابخانه نویسا</a></p><p>تعداد منابع: '+d.books.length+'</p>';
const articles=[...new Set(d.books.map(b=>b.cat))].map(cat=>'<section><h2>'+esc(cat)+'</h2>'+d.books.filter(b=>b.cat===cat).map(b=>'<article id="'+esc(b.id)+'"><h3>'+esc(b.title)+'</h3><p><strong>پدیدآورنده:</strong> '+esc(b.author||'مشخص نشده')+'</p><p>'+esc(b.descriptionFa)+'</p><small>مبنای معرفی: '+esc(b.basis)+'</small><p><a class="cta" href="'+esc(b.link)+'" target="_blank" rel="noopener">دریافت فایل از کتابخانه</a></p></article>').join('')+'</section>').join('');
h=h.replace(/(<main><h1>[\s\S]*?<\/h1>)[\s\S]*?(<section class="contact">)/,(_,a,b)=>a+intro+articles+b);
h=h.replaceAll('استعلام شرایط دسترسی.','دسترسی رایگان به پیام‌های منابع در کانال کتابخانه نویسا.').replace('برای مشاوره، استعلام شرایط دسترسی یا ثبت سفارش:','برای همراهی تخصصی در مسیر پژوهش:');
if((h.match(/<article id="book-/g)||[]).length!==d.books.length)throw Error('Static library generation failed');
fs.writeFileSync(p,h);console.log(JSON.stringify({staticLibrary:d.books.length}));
