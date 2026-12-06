'use strict';
function identifyLibrary(updates,publicId){
 const found=new Map();
 for(const u of updates){
  const m=u.channel_post||u.edited_channel_post||u.my_chat_member;
  const origin=u.message?.forward_origin;
  const c=m?.chat||(origin?.type==="channel"?origin.chat:null);
  if(c?.type==="channel"&&c.id!==publicId)found.set(c.id,c);
 }
 const matches=[...found.values()].filter(c=>/کتابخانه/.test(c.title||"")&&/نویسا/.test(c.title||""));
 return {id:matches.length===1?matches[0].id:null,candidates:matches.length};
}
async function diagnose(call,libraryId){
 const me=await call("getMe",{});
 if(!me.is_bot||String(me.username).toLowerCase()!=="nevisadaneshbanbot")throw Error("Unexpected bot identity");
 const check=async(chatId)=>{try{const m=await call("getChatMember",{chat_id:chatId,user_id:me.id});return ["administrator","creator"].includes(m.status)?"admin-confirmed":"not-admin"}catch(e){return "not-verified"}};
 const pub=await call("getChat",{chat_id:"@NevisaResearch"});
 const publicStatus=await check(pub.id);
 const hook=await call("getWebhookInfo",{});
 let updates=[], updateStatus="webhook-present; polling skipped";
 if(!hook.url){try{updates=await call("getUpdates",{limit:100,timeout:0});updateStatus="read-only peek; no offset advanced"}catch(e){updateStatus="peek failed (possible concurrent receiver)"}}
 const detected=identifyLibrary(updates,pub.id);
 const id=libraryId||detected.id;
 if(id&&String(id)===String(pub.id))throw Error("Library identifier equals public channel");
 const libraryStatus=id?await check(id):"not-verified: library ID not found";
 const publicPosts=updates.filter(u=>u.channel_post?.chat?.id===pub.id).length;
 const libraryPosts=id?updates.filter(u=>String(u.channel_post?.chat?.id)===String(id)).length:0;
 return {bot:"@"+me.username,publicChannel:publicStatus,library:libraryStatus,webhookConfigured:!!hook.url,updateStatus,queuedPublicPosts:publicPosts,queuedLibraryPosts:libraryPosts,libraryCandidates:detected.candidates};
}
async function main(){
 const token=process.env.TELEGRAM_BOT_TOKEN;
 if(!token||!/^\d+:[A-Za-z0-9_-]+$/.test(token))throw Error("Missing or invalid TELEGRAM_BOT_TOKEN");
 async function call(method,params){
  let res;
  try{res=await fetch("https://api.telegram.org/bot"+token+"/"+method,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(params),redirect:"error",signal:AbortSignal.timeout(15000)});}catch(e){throw Error(method+": network request failed");}
  if(!res.ok)throw Error(method+": HTTP "+res.status);
  const data=await res.json();
  if(!data.ok)throw Error(method+": API request failed");
  return data.result;
 }
 const report=await diagnose(call,process.env.TELEGRAM_LIBRARY_CHAT_ID||null);
 console.log(JSON.stringify(report,null,2));
 if(report.publicChannel!=="admin-confirmed"||report.library!=="admin-confirmed")process.exitCode=2;
}
if(require.main===module)main().catch(e=>{console.error("Diagnostic failed: "+e.message);process.exitCode=1;});
module.exports={identifyLibrary,diagnose};
