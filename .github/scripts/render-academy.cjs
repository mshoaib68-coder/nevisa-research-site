'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nf=new Intl.NumberFormat('fa-IR');
function validate(d){
 assert.equal(d.version,1);assert.equal(d.free,true);
 assert.deepEqual(d.courses.map(c=>c.id),['growth','parent','critical','grief']);
 const ids=new Set(),qids=new Set(),titles=new Set();
 for(const c of d.courses){assert.ok(c.title.trim());assert.ok(Number.isInteger(c.plannedLessons)&&c.plannedLessons>0);}
 for(const l of d.lessons){
  assert.ok(/^[a-z]+-[0-9]+$/.test(l.id)&&l.id.startsWith(l.course+'-')&&!ids.has(l.id));ids.add(l.id);
  assert.ok(d.courses.some(c=>c.id===l.course));assert.equal(l.access,'free');assert.ok(Number.isSafeInteger(l.revision)&&l.revision>0);
  assert.ok(l.title.trim()&&!titles.has(l.title));titles.add(l.title);assert.ok(l.objective.trim());
  assert.ok(Array.isArray(l.paragraphs)&&l.paragraphs.length>=3&&l.paragraphs.every(p=>typeof p==='string'&&p.trim()));
  assert.ok(l.source&&typeof l.source.text==='string'&&l.source.text.trim());
  assert.ok(['introductory','reviewed','source-based-preview'].includes(l.status));
  if(l.status==='reviewed'){assert.equal(l.source.fullTextVerified,true);assert.equal(l.source.editionVerified,true);assert.ok(l.source.edition&&Array.isArray(l.source.pages)&&l.source.pages.length&&l.source.pages.every(p=>Number.isInteger(p)&&p>0));assert.equal(l.scientificReview,true);assert.equal(l.rightsReview,true);}
  else if(l.status==='source-based-preview'){assert.equal(d.pilot,'growth-book-only');assert.equal(l.course,'growth');assert.equal(l.source.editionVerified,true);assert.equal(l.source.fullTextVerified,false);assert.equal(l.source.basis,'uploaded-edition-ocr-and-visual-sampling');assert.match(l.source.sourceSha256,/^[a-f0-9]{64}$/);assert.ok(l.source.edition&&Array.isArray(l.source.pages)&&l.source.pages.length&&l.source.pages.every(p=>Number.isInteger(p)&&p>0&&p<=68));}
  else {assert.equal(l.source.fullTextVerified,false);assert.ok(['bibliographic-description','catalog-title'].includes(l.source.basis));}
  if(l.source.url){assert.equal(new URL(l.source.url).protocol,'https:');assert.ok(l.source.label&&l.source.text.split('@@SOURCE_LINK@@').length===2);}
  else assert.ok(!l.source.text.includes('@@SOURCE_LINK@@'));
  assert.ok(Array.isArray(l.questions)&&l.questions.length>=3);
  for(const q of l.questions){assert.ok(q.id.startsWith(l.id+'-q')&&!qids.has(q.id));qids.add(q.id);assert.ok(q.prompt.trim()&&q.feedback.trim());assert.equal(q.options.length,4);assert.equal(new Set(q.options.map(o=>o.trim())).size,4);assert.ok(q.options.every(o=>o.trim()));assert.ok(Number.isInteger(q.correct)&&q.correct>=0&&q.correct<4);}
 }
 assert.ok(d.lessons.length>0);if(d.pilot==='growth-book-only'){assert.equal(d.activeCourse,'growth');assert.ok(d.lessons.every(l=>l.course==='growth'&&l.status==='source-based-preview'));assert.equal(d.lessons.filter(l=>l.kind==='final-assessment').length,1);assert.equal(d.lessons.at(-1).kind,'final-assessment');}
 return d;
}
function render(d,t){validate(d);
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));const nf=new Intl.NumberFormat('fa-IR');const labels=new Map(d.courses.map(c=>[c.id,c.title]));
 const cards=d.lessons.map((l,i)=>'<a class="card" data-lesson-id="'+esc(l.id)+'" href="#'+esc(l.id)+'"><span class="sequence">'+(l.kind==='final-assessment'?'آزمون جامع':'درس '+nf.format(i+1))+'</span><strong>'+esc(l.title)+'</strong><span>رایگان · '+nf.format(l.questions.length)+' سؤال</span><span class="completion-mark">هنوز نمره کامل نشده</span></a>').join('');
 const articles=d.lessons.map((l,i)=>{const source=esc(l.source.text).replace('@@SOURCE_LINK@@',l.source.url?'<a href="'+esc(l.source.url)+'" rel="noopener" target="_blank">'+esc(l.source.label)+'</a>':'');const tag=l.kind==='final-assessment'?'سنجش پایانی':'درس '+nf.format(i+1);const next=d.lessons[i+1];return '<article class="lesson'+(l.kind==='final-assessment'?' final':'')+'" id="'+esc(l.id)+'"><p class="tag">'+tag+' · '+esc(labels.get(l.course))+'</p><h2>'+esc(l.title)+'</h2><p class="learning-objective"><strong>هدف یادگیری:</strong> '+esc(l.objective)+'</p>'+l.paragraphs.map(p=>'<p>'+esc(p)+'</p>').join('')+'<p class="note">'+source+'</p><form data-lesson="'+esc(l.id)+'"><h3>'+(l.kind==='final-assessment'?'آزمون جامع':'آزمون درس')+'</h3>'+l.questions.map((q,j)=>'<fieldset><legend>'+nf.format(j+1)+'. '+esc(q.prompt)+'</legend>'+q.options.map((o,k)=>'<label><input type="radio" name="'+esc(l.id)+'-'+j+'" value="'+k+'" required> '+esc(o)+'</label>').join('')+'</fieldset>').join('')+'<button type="submit">ثبت پاسخ و دریافت امتیاز</button><button type="reset" class="secondary">تلاش دوباره</button><div class="result" role="status" aria-live="polite"></div></form><nav class="lesson-nav" aria-label="ناوبری درس"><a href="#courses">فهرست درس‌ها</a>'+(next?'<a href="#'+esc(next.id)+'">ادامه: '+esc(next.title)+'</a>':'<a href="#progress-title">مشاهده پیشرفت</a>')+'</nav></article>';}).join('\n');
 const keys=Object.fromEntries(d.lessons.map(l=>[l.id,l.questions.map(q=>({correct:q.correct,feedback:q.feedback,answer:q.options[q.correct]}))]));const max=d.lessons.reduce((n,l)=>n+10*l.questions.length,0);
 const replacements={CARDS:cards,LESSONS:articles,KEYS:JSON.stringify(keys).replace(/</g,'\\u003c'),MAX_FA:nf.format(max),MAX:String(max),COUNT_FA:nf.format(d.lessons.length)};
 for(const [k,v] of Object.entries(replacements)){const token='@@'+k+'@@';if(t.split(token).length!==2)throw Error('missing/duplicate token '+k);t=t.replace(token,()=>v);}if(/@@[A-Z_]+@@/.test(t))throw Error("unresolved token");return t;
}
if(require.main===module){const d=JSON.parse(fs.readFileSync(path.join(root,'data/academy-curriculum.json'),'utf8'));const template=fs.readFileSync(path.join(root,'.github/templates/academy.html'),'utf8');const output=render(d,template);const dest=path.join(root,'academy.html');if(process.argv.includes('--check'))assert.equal(fs.readFileSync(dest,'utf8'),output,'stale academy HTML; regenerate');else fs.writeFileSync(dest,output);console.log(JSON.stringify({courses:d.courses.length,lessons:d.lessons.length,questions:d.lessons.reduce((n,l)=>n+l.questions.length,0)}));}module.exports={validate,render};
