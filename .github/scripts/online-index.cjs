'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const manifest=JSON.parse(fs.readFileSync(path.join(__dirname,'online-sources.json'),'utf8'));
const {books,hosts,categories,specific,chapters}=manifest;
const assets={},sizes={},expanded=[...books];
for(const file of ['catalog-e.json','catalog-m.json','catalog-s.json','concordance.json','tanzil.txt','law-index.json','reading-search.json']){
 const raw=fs.readFileSync(path.join(__dirname,'../../data/',file));
 assets[file]=require('node:crypto').createHash('sha1').update('blob '+raw.length+'\0').update(raw).digest('hex').slice(0,12);
 if(file.startsWith('catalog-')){
  const rows=JSON.parse(raw);sizes[file[8]]=rows.length;
  for(const [key,subject] of rows)expanded.push({key,subject});
 }
}
const total=expanded.length;
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const digits=n=>n.toLocaleString('fa-IR');
const json=data=>JSON.stringify(data).replace(/</g,'\\u003c');
const urls={e:'https://lib.eshia.ir/',s:'https://shamela.ws/book/',f:'https://www.sistani.org/persian/book/'};
const targets=new Set(),pairs=new Set();
const dest=b=>specific[b.key]||hosts[b.key[0]][2]+b.key.slice(1)+hosts[b.key[0]][3];
const clean=s=>s.normalize('NFKC').replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/[آإأ]/g,'ا').replace(/[^\p{L}\p{N}]/gu,'');
for(const b of books){
 assert.ok(/^[esfgulx][1-9]\d{0,7}$/.test(b.key)&&Object.hasOwn(categories,b.subject));
 const id=b.key[0];
 if(id==='u'||id==='l'||id==='x'){
   const u=new URL(dest(b));
   assert.ok(u.protocol==='https:'&&u.hostname===({u:'www.unicef.org',l:'mehdigoudarzi.com',x:'www.ekhtebar.ir'})[id]&&!u.username&&!u.password&&specific[b.key]&&!u.search&&!u.hash&&u.pathname.length>1);
 }else assert.equal(hosts[id][2],id==='g'?'https://www.gutenberg.org/ebooks/':urls[id]);
 assert.equal(hosts[id][3],id==='f'?'/':'');
 for(const text of [b.title,b.author,b.keywords])assert.ok(typeof text==='string'&&!/[<>\n]|https?:|t\.me\/|\.pdf\b/i.test(text));
 const pair=clean(b.title)+'|'+clean(b.author);
 assert.ok(b.title.trim()&&b.author.trim()&&!targets.has(dest(b))&&!pairs.has(pair),'Invalid or duplicate '+b.key);
 targets.add(dest(b));pairs.add(pair);
}
function update(html,pattern,content){
 assert.ok(pattern.test(html),'Missing online section markers');
 return html.replace(pattern,()=>content);
}
function patchSearch(code){
 const citations=JSON.parse(fs.readFileSync(path.join(__dirname,'publications.json'),'utf8')).articles.map(a=>[a.title,a.slug,a.authors.join('، ')]);
 for(const [,slug] of citations)assert.ok(/^paper-[a-z0-9-]+$/.test(slug)&&fs.existsSync(path.join(__dirname,'../../'+slug+'.html')));
 const connections={};
 const reviewed=JSON.parse(fs.readFileSync(path.join(__dirname,'article-resources.json'),'utf8'));
 const slugs=new Set(citations.map(row=>row[1]));
 for(const [slug,keys] of Object.entries(reviewed)){
   assert(slugs.has(slug)&&new Set(keys).size===keys.length&&keys.length>0);
   for(const key of keys){
     assert(books.some(b=>b.key===key),'Missing reviewed book '+key);
     (connections[key]??=[]).push(slug);
   }
 }
 const data={citations,connections,hosts,categories,assets,specific,sizes,chapters,total,books:books.map(b=>[b.key,b.subject,b.title,b.author,b.keywords])};
 return update(code,/\/\* online-data:start \*\/[\s\S]*?\/\* online-data:end \*\//,'/* online-data:start */'+json(data)+'/* online-data:end */');
}
function home(html){
 const label=digits(total)+' مدخل از '+digits(Object.keys(hosts).length)+' پایگاه';
 const ar=total.toLocaleString('ar')+' مدخلًا من '+Object.keys(hosts).length.toLocaleString('ar')+' مكتبات';
 return update(html,/<span id="onlineCount"[^>]*>[^<]*<\/span>/,'<span id="onlineCount" data-fa="'+label+'" data-ar="'+ar+'">'+label+'</span>');
}
function render(){
 const count=k=>expanded.filter(b=>b.subject===k).length;
 const selector=Object.entries(categories).map(([key,[name]])=>'<a id="online-'+key+'" data-filter="'+key+'" href="#online-'+key+'">'+esc(name)+' <b>'+digits(count(key))+'</b></a>').join('');
 const providers=Object.entries(hosts).map(([key,[name]])=>'<option value="'+key+'">'+esc(name)+'</option>').join('');
 const list=books.map(({key,title,author,subject},i)=>{
   const host=hosts[key[0]][0],href=dest(books[i]);
   return '<li class="reader" id="read-'+key+'" data-subject="'+subject+'"><div class="subject-line">'+esc(categories[subject][0])+'</div><h3>'+esc(title)+'</h3><p>'+esc(author)+'</p><div class="source-name">'+esc(host)+'</div><div class="read-actions"><a href="'+href+'" target="_blank" rel="noopener noreferrer" aria-label="مطالعهٔ '+esc(title)+' در '+esc(host)+'، پنجرهٔ تازه">مطالعه در مبدأ <span aria-hidden="true">↖</span></a></div></li>';
 }).join('\n');
 const template=fs.readFileSync(path.join(__dirname,'../templates/online.html'),'utf8');
 const values={list,selector,providers,count:digits(total),topics:digits(Object.keys(categories).length),art:art()};
 return template.replace(/@@([a-z]+)@@/g,(_,k)=>{assert.ok(values[k]);return values[k]});
}
function art(){
 return '<svg class="portal-art" aria-hidden="true" viewBox="0 0 200 164" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M22 159V79Q22 39 72 21Q88 15 100 4Q112 15 128 21Q178 39 178 79V159Z" fill="#0c6466" stroke="#81c0a9"/><path d="M31 159V82Q31 45 75 29L100 13L125 29Q169 45 169 82V159Z" stroke="#f0bc70"/><circle cx="100" cy="77" r="38" fill="#efae62"/><circle cx="100" cy="77" r="45" stroke="#ffdf9e" stroke-dasharray="1 4" stroke-width="3"/><path d="M44 101l53 22 60-24 13 29-70 25-69-24Z" fill="#182e47" stroke="#ffce89"/><path d="M30 91q41-4 70 21 27-24 70-21v38q-37-3-70 17-32-21-70-17Z" fill="#e5b577"/><path d="M35 83q39 0 65 25 26-25 65-25v39q-39 0-65 21-26-21-65-21Z" fill="#fff1d4"/><path d="M36 95q35 0 64 24 29-24 64-24M36 106q35 0 64 24 29-24 64-24M100 108v35" stroke="#d6ab70" stroke-width="2"/><path d="M129 91v31l6-7 6 3V87Z" fill="#b95339"/><path d="M41 33l2 7 7 2-7 2-2 7-2-7-7-2 7-2ZM163 49l2 7 7 2-7 2-2 7-2-7-7-2 7-2Z" fill="#fff0c4"/></svg>';
}
module.exports={total,render,home,patchSearch,art};
