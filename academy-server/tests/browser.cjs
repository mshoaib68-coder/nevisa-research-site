'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
(async()=>{const b=await chromium.launch();try{
const p=await b.newPage({viewport:{width:1366,height:900}});const errors=[];p.on('pageerror',e=>errors.push(e.message));
const url='http://127.0.0.1:8765/academy.php';await p.goto(url);
await p.locator('input[name=first_name]').fill('کاربر');await p.locator('input[name=last_name]').fill('آزمایشی');await p.locator('input[name=username]').first().fill('visualtest');await p.locator('input[name=password]').first().fill('test-visual-password-2026');await p.locator('button[value=register]').click();
await p.locator('h1').waitFor();assert.ok((await p.locator('h1').innerText()).includes('درآمدی'));
assert.equal(await p.locator('.step.locked').count(),14);assert.equal(await p.locator('fieldset').count(),0);assert.equal(await p.locator('.concept').count(),1);
for(const width of [320,390,768,1366]){await p.setViewportSize({width,height:900});assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+width);}
fs.mkdirSync('academy-preview-screens',{recursive:true});await p.setViewportSize({width:390,height:844});await p.screenshot({path:'academy-preview-screens/01-mobile-lesson.png',fullPage:true});
await p.setViewportSize({width:1366,height:900});await p.screenshot({path:'academy-preview-screens/02-desktop-lesson.png',fullPage:true});
await p.locator('button[value=read]').click();assert.equal(await p.locator('fieldset').count(),5);assert.equal(await p.locator('.concept').count(),0);await p.screenshot({path:'academy-preview-screens/03-quiz.png',fullPage:true});
for(const [i,a] of [1,2,3,0,1].entries())await p.locator('input[name="answers['+i+']"][value="'+a+'"]').check();
await p.locator('button[value=quiz]').click();assert.ok((await p.locator('main').innerText()).includes('آزمون را با موفقیت گذراندید'));assert.equal(await p.locator('.step.locked').count(),13);
await p.locator('a[href="?view=report"]').click();assert.equal(await p.locator('tbody tr').count(),15);await p.screenshot({path:'academy-preview-screens/04-report.png',fullPage:true});
await p.locator('a[href="?view=settings"]').click();assert.equal(await p.locator('button[value=recovery-code]').count(),1);await p.screenshot({path:'academy-preview-screens/05-settings.png',fullPage:true});
assert.deepEqual(errors,[]);console.log('Sequential academy browser tests passed: four viewport widths, lesson-only view, quiz, unlock, report and settings.');}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});
