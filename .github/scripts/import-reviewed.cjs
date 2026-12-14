// Offline draft generator. No Telegram/GitHub credentials or network calls.
'use strict';
const {validateEditorial}=require('./editorial-quality.cjs');
function parseContent(source){
 const m=source.match(/^\s*window\.NEVISA_CONTENT\s*=\s*([\s\S]+);\s*$/);
 if(!m)throw Error("Unexpected content wrapper");
 const data=JSON.parse(m[1]);
 if(data.schemaVersion!==1||!Array.isArray(data.library)||!Array.isArray(data.books))throw Error("Unsupported content schema");
 return data;
}
function mergeApproved(data,batch){
 const out=JSON.parse(JSON.stringify(data));
 const categories=['فقه','اصول فقه','قرآنی','علوم حدیث','اخلاق','عقاید','علوم عقلی','ادیان و فرق','سیره','تاریخ و جغرافیا','ادبیات','معاجم','سیاسی','علوم جدید','مجله‌ها'];
 const topics=['topic','method','writing','defense','ai'];
 if(!Array.isArray(batch)||batch.length>200)throw Error("Expected an array of at most 200 reviewed records");
 const str=(x,k,max)=>{if(typeof x!=='string'||!x.trim()||x.length>max||/[\u0000-\u001f\u007f<>]/.test(x))throw Error("Invalid "+k);return x.trim()};
 const publicPost=x=>{const m=x.match(/^https:\/\/t\.me\/([a-zA-Z][a-zA-Z0-9_]{3,31})\/([1-9]\d*)\/?$/);if(!m||['joinchat','private','login'].includes(m[1].toLowerCase()))throw Error("Expected a public Telegram message URL");return "https://t.me/"+m[1].toLowerCase()+"/"+m[2]};
 const publicBook=x=>{if(/^https:\/\/t\.me\//i.test(x))return publicPost(x);if(!/^https:\/\/[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+\/[^\s<>"'?#\\]*$/.test(x))throw Error("Expected a reviewed public HTTPS book URL without credentials or query");return x};
 const key=x=>/^https:\/\/t\.me\//i.test(x)?x.toLowerCase().replace(/\/$/,''):x;
 const stats={added:0,updated:0,unchanged:0};
 const norm=x=>x.normalize('NFKC').replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/\s+/g,' ').trim().toLowerCase();
 const identity=x=>JSON.stringify([norm(x.title),norm(x.author)]);
 const makeIndex=list=>{const m=new Map();list.forEach((x,i)=>{const k=key(x.link);if(!m.has(k))m.set(k,i)});return m};
 const articleIndex=makeIndex(out.library),bookIndex=makeIndex(out.books),identities=new Map();
 function recordIdentity(book,delta){
  const signature=identity(book),url=key(book.link);
  let routes=identities.get(signature);
  if(!routes){routes=new Map();identities.set(signature,routes)}
  const count=(routes.get(url)||0)+delta;
  if(count>0)routes.set(url,count);else routes.delete(url);
  if(!routes.size)identities.delete(signature);
 }
 for(const book of out.books)recordIdentity(book,1);
 let nextId=out.library.reduce((n,x)=>Math.max(n,x.id),0)+1;
 let nextBookId=out.books.reduce((n,x)=>Math.max(n,Number(x.id?.split('-')[1])||0),0)+1;
 for(const r of batch){
  if(!r)throw Error("Missing import record");
  if(r.kind!=='book'&&r.approvedForPublication!==true)throw Error("Article publication clearance is required");
  let list,item,index;
  if(r.kind==='article'){
   const link=publicPost(str(r.link,'link',400));
   if(!/^https:\/\/t\.me\/nevisaresearch\//.test(link)&&!/^https:\/\/t\.me\/zad_albahith\//.test(link))throw Error("Article channel not allowlisted");
   if(!['fa','ar'].includes(r.lang)||!topics.includes(r.topic))throw Error("Invalid language or topic");
   list=out.library;index=articleIndex;const previous=list[index.get(key(link))];
   item={id:previous?previous.id:nextId++,lang:r.lang,topic:r.topic,title:str(r.title,'title',250),desc:str(r.desc,'desc',1500),step:str(r.step,'step',1500),link:previous?previous.link:link};
  }else if(r.kind==='book'){
   if(!categories.includes(r.cat))throw Error("Invalid book category");
   list=out.books;index=bookIndex;
   const supplied=publicPost(str(r.link,'link',400));
   if(!/^https:\/\/t\.me\/nevisalibrary\/[1-9]\d*$/.test(supplied))throw Error('Book source outside public Nevisa library');
   const link='https://t.me/NevisaLibrary/'+supplied.split('/').pop();
   if(r.channelPostVerified!==true||r.messageId!==Number(link.split('/').pop()))throw Error('Verified official library book post and matching message ID required');
   const previous=list[index.get(key(link))];
   item={id:previous?.id||'book-'+String(nextBookId++).padStart(2,'0'),title:str(r.title,'title',300),author:r.author?str(r.author,'author',250):'',cat:r.cat,descriptionFa:r.editorialStatus==='metadata-only'&&r.descriptionFa===''?'':str(r.descriptionFa,'descriptionFa',900),descriptionAr:r.editorialStatus==='metadata-only'&&r.descriptionAr===''?'':str(r.descriptionAr,'descriptionAr',900),basis:str(r.basis,'basis',1200),editorialStatus:r.editorialStatus,access:'channel-free',link};
   validateEditorial(item,{newEntry:true});
   const routes=identities.get(identity(item)),url=key(item.link);
   if(routes&&routes.size>(routes.has(url)?1:0))throw Error("Possible duplicate book: review manually");
  }else throw Error("Unknown record kind");
  const k=key(item.link),i=index.get(k);
  if(i===undefined){
   index.set(k,list.length);list.push(item);
   if(r.kind==='book')recordIdentity(item,1);
   stats.added++;
  }else if(Object.keys(item).every(k=>list[i][k]===item[k]))stats.unchanged++;
  else{
   if(r.kind==='book')recordIdentity(list[i],-1);
   list[i]={...list[i],...item};
   if(r.kind==='book')recordIdentity(list[i],1);
   stats.updated++;
  }
 }
 return {data:out,stats};
}
module.exports={parseContent,mergeApproved};
if(require.main===module){try{const fs=require('node:fs');const args=process.argv.slice(2);if(args.length!==2)throw Error('Usage: node .github/scripts/import-reviewed.cjs data/content.js reviewed.json > draft-content.js');const data=parseContent(fs.readFileSync(args[0],'utf8'));const batch=JSON.parse(fs.readFileSync(args[1],'utf8'));const result=mergeApproved(data,batch);process.stderr.write(JSON.stringify(result.stats)+'\n');process.stdout.write('window.NEVISA_CONTENT = '+JSON.stringify(result.data,null,2)+';\n');}catch(e){process.stderr.write(e.message+'\n');process.exitCode=1;}}
