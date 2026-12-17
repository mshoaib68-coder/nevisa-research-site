'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {validate,render}=require('./render-academy.cjs');const root=path.resolve(__dirname,'../..');
const d=JSON.parse(fs.readFileSync(path.join(root,'data/academy-curriculum.json'),'utf8'));const t=fs.readFileSync(path.join(root,'.github/templates/academy.html'),'utf8');
assert.equal(render(d,t),fs.readFileSync(path.join(root,'academy.html'),'utf8'));
for(const corrupt of [x=>x.lessons[0].access='paid',x=>x.lessons.push(structuredClone(x.lessons[0])),x=>x.lessons[0].questions[0].correct=4,x=>x.lessons[0].questions[0].options[1]=x.lessons[0].questions[0].options[0],x=>x.lessons[0].status='reviewed',x=>x.lessons[0].source.url='javascript:alert(1)',x=>x.lessons[0].course='parent',x=>x.lessons[0].source.pages=[69],x=>x.lessons[0].objective='']){const c=structuredClone(d);corrupt(c);assert.throws(()=>validate(c));}
const expanded=structuredClone(d);const copy=structuredClone(expanded.lessons[0]);copy.id='growth-99999';copy.title='Synthetic test only';copy.questions.forEach((q,i)=>q.id=copy.id+'-q'+(i+1));expanded.lessons.splice(expanded.lessons.length-1,0,copy);const h=render(expanded,t);assert.ok(h.includes('data-lesson="growth-99999"'));assert.ok(h.includes('max="'+expanded.lessons.reduce((n,l)=>n+10*l.questions.length,0)+'"'));console.log('Curriculum validation, negative cases, deterministic generation and growth test passed');

const academyHtml=render(d,t);
assert.ok(academyHtml.includes('aria-label="انتخاب دوره"'));
assert.ok(academyHtml.indexOf('href="#mind-architecture"') < academyHtml.indexOf('class="hero"'));
assert.ok(!academyHtml.includes('سه دوره دیگر تا ارزیابی این نمونه عرضه نمی‌شوند'));

assert.ok(academyHtml.includes('id="growth-enroll" href="https://nevisaresearch.ir/academy.php"'));
assert.ok(academyHtml.includes('id="growth-account" href="https://nevisaresearch.ir/academy.php"'));
assert.ok(!academyHtml.includes('ثبت‌نام هنوز فعال نیست'));
assert.ok(academyHtml.includes('به کارنامه حساب آموزشی منتقل نمی‌شود'));
