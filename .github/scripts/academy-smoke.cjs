'use strict';
const {chromium}=require('playwright');
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..');
const html=fs.readFileSync(path.join(root,'academy.html'),'utf8');
const index=fs.readFileSync(path.join(root,'index.html'),'utf8');
assert.ok(index.includes('href="academy.html" id="menu-academy"'));
assert.ok(fs.readFileSync(path.join(root,'sitemap.xml'),'utf8').includes('https://nevisaresearch.ir/academy.html'));
const server=http.createServer((req,res)=>{if(req.url==='/academy.html'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(html)}else{res.writeHead(404);res.end()}});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({headless:true});try{
const page=await browser.newPage({viewport:{width:390,height:844}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.goto('http://127.0.0.1:'+server.address().port+'/academy.html');
assert.equal(await page.locator('html').getAttribute('dir'),'rtl');
const curriculum=JSON.parse(fs.readFileSync(path.join(root,'data/academy-curriculum.json'),'utf8'));assert.equal(await page.locator('form[data-lesson]').count(),curriculum.lessons.length);
const totalQuestions=curriculum.lessons.reduce((n,l)=>n+l.questions.length,0);assert.equal(await page.locator('fieldset').count(),totalQuestions);assert.equal(curriculum.activeCourse,'growth');assert.equal(await page.locator('article.final').count(),1);assert.equal(await page.locator('form[data-lesson^="parent"],form[data-lesson^="critical"],form[data-lesson^="grief"]').count(),0);
assert.equal(await page.locator('#progress').getAttribute('max'),String(totalQuestions*10));
for(const id of curriculum.lessons.map(l=>l.id))assert.equal(await page.locator('.card[href="#'+id+'"]').count(),1);
assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
assert.equal(await page.locator('input[type=password],input[type=email]').count(),0);
assert.equal(await page.locator('.learning-objective').count(),curriculum.lessons.length);
assert.equal(await page.locator('.skip-link').getAttribute('href'),'#academy-main');
for(const width of [320,390,768,1280]){await page.setViewportSize({width,height:844});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'horizontal overflow at '+width);}
await page.setViewportSize({width:390,height:844});
assert.ok(await page.locator('form button[type=submit]').first().evaluate(e=>e.getBoundingClientRect().height>=44));
const unanswered=page.locator('form[data-lesson="growth-01"]');await unanswered.locator('button[type=submit]').click();assert.equal(await page.locator('#progress').getAttribute('value'),'0');assert.equal(await unanswered.locator('input:invalid').count()>0,true);
await page.keyboard.press('Tab');

const test=async(id,answers)=>{const f=page.locator('form[data-lesson="'+id+'"]');for(const [i,v] of answers.entries())await f.locator('input[name="'+id+'-'+i+'"][value="'+v+'"]').check();await f.locator('button[type=submit]').click();};
await test('growth-01',[1,2,0]);assert.equal(await page.locator('#progress').getAttribute('value'),'30');
await test('growth-01',[1,2,0]);assert.equal(await page.locator('#progress').getAttribute('value'),'30');
await test('growth-03',[2,0,3]);await test('growth-99',[2,0,3,1,0,2]);assert.equal(await page.locator('#progress').getAttribute('value'),'120');assert.equal(await page.locator('.card[data-complete="true"]').count(),3);
await page.reload();assert.equal(await page.locator('#progress').getAttribute('value'),'120');
await test('growth-01',[0,0,0]);assert.equal(await page.locator('#progress').getAttribute('value'),'120');
page.once('dialog',d=>d.accept());await page.locator('#clear-progress').click();await page.reload();assert.equal(await page.locator('#progress').getAttribute('value'),'0');assert.deepEqual(errors,[]);console.log('Academy independent test passed: dynamic lessons and questions, Growth-only pilot, mobile RTL, grading, persistence, no duplicate points, reset, no credential collection.');
}finally{await browser.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
