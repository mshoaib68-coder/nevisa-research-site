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
 let nextId=Math.max(0,...out.library.map(x=>x.id))+1;
 for(const r of batch){
  if(!r)throw Error("Missing import record");
  if(r.kind!=='book'&&r.approvedForPublication!==true)throw Error("Article publication clearance is required");
  let list,item;
  if(r.kind==='article'){
   const link=publicPost(str(r.link,'link',400));
   if(!/^https:\/\/t\.me\/nevisaresearch\//.test(link)&&!/^https:\/\/t\.me\/zad_albahith\//.test(link))throw Error("Article channel not allowlisted");
   if(!['fa','ar'].includes(r.lang)||!topics.includes(r.topic))throw Error("Invalid language or topic");
   list=out.library;const previous=list.find(x=>key(x.link)===key(link));
   item={id:previous?previous.id:nextId++,lang:r.lang,topic:r.topic,title:str(r.title,'title',250),desc:str(r.desc,'desc',1500),step:str(r.step,'step',1500),link:previous?previous.link:link};
  }else if(r.kind==='book'){
   if(!categories.includes(r.cat))throw Error("Invalid book category");
   list=out.books;
   const supplied=publicPost(str(r.link,'link',400));
   if(!/^https:\/\/t\.me\/nevisalibrary\/[1-9]\d*$/.test(supplied))throw Error('Book source outside public Nevisa library');
   const link='https://t.me/NevisaLibrary/'+supplied.split('/').pop();
   if(r.channelPostVerified!==true||r.messageId!==Number(link.split('/').pop()))throw Error('Verified official library book post and matching message ID required');
   const previous=list.find(x=>key(x.link)===key(link));
   const nextBookId=Math.max(0,...list.map(x=>Number(x.id?.split('-')[1])||0))+1;
   item={id:previous?.id||'book-'+String(nextBookId).padStart(2,'0'),title:str(r.title,'title',300),author:r.author?str(r.author,'author',250):'',cat:r.cat,descriptionFa:r.editorialStatus==='metadata-only'&&r.descriptionFa===''?'':str(r.descriptionFa,'descriptionFa',900),descriptionAr:r.editorialStatus==='metadata-only'&&r.descriptionAr===''?'':str(r.descriptionAr,'descriptionAr',900),basis:str(r.basis,'basis',1200),editorialStatus:r.editorialStatus,access:'channel-free',link};
   validateEditorial(item,{newEntry:true});
   const norm=x=>x.normalize('NFKC').replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/\s+/g,' ').trim().toLowerCase();
   const duplicate=list.find(x=>norm(x.title)===norm(item.title)&&norm(x.author)===norm(item.author)&&key(x.link)!==key(item.link));
   if(duplicate)throw Error("Possible duplicate book: review manually");
  }else throw Error("Unknown record kind");
  const i=list.findIndex(x=>key(x.link)===key(item.link));
  if(i<0){list.push(item);stats.added++}else if(Object.keys(item).every(k=>list[i][k]===item[k]))stats.unchanged++;else{list[i]={...list[i],...item};stats.updated++}
 }
 return {data:out,stats};
}
module.exports={parseContent,mergeApproved};
if(require.main===module){try{const fs=require('node:fs');const args=process.argv.slice(2);if(args.length!==2)throw Error('Usage: node .github/scripts/import-reviewed.cjs data/content.js reviewed.json > draft-content.js');const data=parseContent(fs.readFileSync(args[0],'utf8'));const batch=JSON.parse(fs.readFileSync(args[1],'utf8'));const result=mergeApproved(data,batch);process.stderr.write(JSON.stringify(result.stats)+'\n');process.stdout.write('window.NEVISA_CONTENT = '+JSON.stringify(result.data,null,2)+';\n');}catch(e){process.stderr.write(e.message+'\n');process.exitCode=1;}}
