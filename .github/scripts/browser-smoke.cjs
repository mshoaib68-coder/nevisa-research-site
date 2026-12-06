'use strict';
const {chromium}=require('playwright');
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..');
const server=http.createServer((req,res)=>{
 const p=new URL(req.url,'http://localhost').pathname;
 const files={'/':['index.html','text/html; charset=utf-8'],'/data/content.js':['data/content.js','application/javascript; charset=utf-8']};
 if(!files[p]){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',files[p][1]);res.end(fs.readFileSync(path.join(root,files[p][0])));
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  await page.goto(origin+'/',{waitUntil:'domcontentloaded'});
  assert.equal(await page.locator('html').getAttribute('lang'),'fa');
  await page.locator('#heroServices').click();
  assert.equal(await page.locator('#view-services').isVisible(),true);
  assert.equal(await page.locator('#servicesGrid article').count(),6);
  assert.equal(await page.locator('#servicesGrid article a[href="https://t.me/Minimal_110"]').count(),6);
  assert.equal(await page.locator('#orderEitaa').getAttribute('href'),'https://eitaa.com/Minimal_110');
  await page.evaluate(()=>setLang('ar'));
  assert.equal(await page.locator('#servicesGrid article').count(),6);
  assert.ok((await page.locator('#servicesTitle').innerText()).includes('الخدمات'));
  await page.evaluate(()=>{setLang('fa');showView('home')});
  await page.locator('#menu-archive').click();
  assert.equal(await page.locator('#libraryGrid .card').count(),14);
  await page.locator('#langFilter').selectOption('ar');
  assert.equal(await page.locator('#libraryGrid .card').count(),5);
  await page.locator('#langFilter').selectOption('fa');
  assert.equal(await page.locator('#libraryGrid .card').count(),9);
  await page.locator('#searchInput').fill('zznoresultzz');assert.equal(await page.locator('#emptyMsg').isVisible(),true);
  await page.locator('#searchInput').fill('');
  await page.locator('#libraryGrid .card button').first().click();assert.equal(await page.locator('#modalBack').isVisible(),true);
  await page.locator('#modalClose').click();
  await page.evaluate(()=>{showView('books');setBookCat('فقه');setLang('ar')});
  assert.equal(await page.locator('html').getAttribute('lang'),'ar');
  assert.equal(await page.locator('#booksTabs .active').innerText(),'الفقه');
  assert.equal(await page.locator('#booksEmpty').isVisible(),true);
  await page.evaluate(()=>setLang('fa'));
  assert.equal(await page.locator('#booksTabs .active').innerText(),'فقه');
  assert.equal(errors.length,0,errors.join('\n'));
  console.log('Chromium mobile smoke passed: six bilingual services, direct manager contact, 14 articles, FA/AR filters, search, modal and books');
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e.message);server.close();process.exitCode=1});
