'use strict';
const fs=require('node:fs');
const {parseContent}=require('./import-reviewed.cjs');
const assert=require('node:assert/strict');
const base='https://t.me/NevisaLibrary/';
function identify(link){
 if(typeof link!=='string'||!link.startsWith(base)||!(/^[1-9]\d*$/.test(link.slice(base.length))))throw Error('Invalid library route');
 return link.slice(base.length);
}
function added(previous,current){
 const before=new Set(previous.books.map(b=>identify(b.link)));
 return [...new Set(current.books.map(b=>identify(b.link)).filter(id=>!before.has(id)))];
}
function exact(html,id){
 return /^[1-9]\d*$/.test(id)&&new RegExp('\\bdata-post=["\x27]NevisaLibrary/'+id+'["\x27]','i').test(html)&&
 !/tgme_widget_message_error|message not found|post not found|this message is unavailable/i.test(html);
}
async function check(id){
 for(let attempt=0;attempt<2;attempt++){
  try{
   const res=await fetch(base+id+'?embed=1&mode=tme',{redirect:'error',signal:AbortSignal.timeout(12000)});
   if(res.ok&&exact(await res.text(),id))return true;
  }catch{}
  if(!attempt)await new Promise(r=>setTimeout(r,900));
 }
 return false;
}
async function main(){
 assert.ok(exact('<div data-post="NevisaLibrary/55">','55'));
 assert.ok(!exact('<div data-post="NevisaLibrary/555">','55'));
 assert.ok(!exact('<div class="tgme_widget_message_error" data-post="NevisaLibrary/55">','55'));
 assert.throws(()=>identify(base+'55?external'));
 assert.deepEqual(added({books:[{link:base+55}]},{books:[{link:base+55},{link:base+56}]}),['56']);
 if(process.argv.includes('--test'))return;
 const read=f=>parseContent(fs.readFileSync(f,'utf8'));
 const pending=added(read(process.argv[2]),read('data/content.js'));
 const failed=[];
 console.log('New public book links to verify:',pending.length);
 for(let i=0;i<pending.length;i+=4){
  await Promise.all(pending.slice(i,i+4).map(async id=>{
   const ok=await check(id);if(!ok)failed.push(id);
   console.log(ok?'Verified exact public preview':'Unconfirmed public preview',id);
  }));
 }
 if(failed.length)throw Error('Unconfirmed public posts: '+failed.join(', '));
}
main().catch(e=>{console.error(e.message);process.exitCode=1});
