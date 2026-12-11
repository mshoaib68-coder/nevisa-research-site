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
  assert.ok(['introductory','reviewed'].includes(l.status));
  if(l.status==='reviewed'){assert.equal(l.source.fullTextVerified,true);assert.equal(l.source.editionVerified,true);assert.ok(l.source.edition&&Array.isArray(l.source.pages)&&l.source.pages.length&&l.source.pages.every(p=>Number.isInteger(p)&&p>0));assert.equal(l.scientificReview,true);assert.equal(l.rightsReview,true);}
  else {assert.equal(l.source.fullTextVerified,false);assert.ok(['bibliographic-description','catalog-title'].includes(l.source.basis));}
  if(l.source.url){assert.equal(new URL(l.source.url).protocol,'https:');assert.ok(l.source.label&&l.source.text.split('@@SOURCE_LINK@@').length===2);}
  else assert.ok(!l.source.text.includes('@@SOURCE_LINK@@'));
  assert.ok(Array.isArray(l.questions)&&l.questions.length>=3);
  for(const q of l.questions){assert.ok(q.id.startsWith(l.id+'-q')&&!qids.has(q.id));qids.add(q.id);assert.ok(q.prompt.trim()&&q.feedback.trim());assert.equal(q.options.length,4);assert.equal(new Set(q.options.map(o=>o.trim())).size,4);assert.ok(q.options.every(o=>o.trim()));assert.ok(Number.isInteger(q.correct)&&q.correct>=0&&q.correct<4);}
 }
 assert.ok(d.lessons.length>0);
 return d;
}
function render(d,t){validate(d);const labels=new Map(d.courses.map(c=>[c.id,c.title]));
 const cards=d.lessons.map(l=>'<a class="card" href="#'+esc(l.id)+'"><span class="tag">'+esc(labels.get(l.course))+'</span><strong>'+esc(l.title)+'</strong><span>مطالعه و آزمون · رایگان</span></a>').join('');
 const articles=d.lessons.map(l=>{const source=esc(l.source.text).replace('@@SOURCE_LINK@@',l.source.url?'<a href="'+esc(l.source.url)+'" rel="noopener" target="_blank">'+esc(l.source.label)+'</a>':'');const tag=l.status==='reviewed'?'درس رایگان':'درس مقدماتی رایگان';return '<article class="lesson" id="'+esc(l.id)+'"><p class="tag">'+esc(labels.get(l.course))+' · '+tag+'</p><h2>'+esc(l.title)+'</h2><p class="learning-objective"><strong>هدف یادگیری:</strong> '+esc(l.objective)+'</p>'+l.paragraphs.map(p=>'<p>'+esc(p)+'</p>').join('')+'<p class="note">'+source+'</p><form data-lesson="'+esc(l.id)+'"><h3>آزمون درس</h3>'+l.questions.map((q,i)=>'<fieldset><legend>'+(i+1)+'. '+esc(q.prompt)+'</legend>'+q.options.map((o,j)=>'<label><input type="radio" name="'+esc(l.id)+'-'+i+'" value="'+j+'" required> '+esc(o)+'</label>').join('')+'</fieldset>').join('')+'<button type="submit">ثبت پاسخ و دریافت امتیاز</button><button type="reset" class="secondary">تلاش دوباره</button><div class="result" role="status" aria-live="polite"></div></form></article>';}).join('\n');
 const keys=Object.fromEntries(d.lessons.map(l=>[l.id,l.questions.map(q=>({correct:q.correct,feedback:q.feedback,answer:q.options[q.correct]}))]));const max=d.lessons.reduce((n,l)=>n+10*l.questions.length,0);
 const replacements={CARDS:cards,LESSONS:articles,KEYS:JSON.stringify(keys).replace(/</g,'\\u003c'),MAX_FA:nf.format(max),MAX:String(max),COUNT_FA:nf.format(d.lessons.length)};
 for(const [k,v] of Object.entries(replacements)){const token='@@'+k+'@@';assert.equal(t.split(token).length,2,'missing/duplicate token '+k);t=t.replace(token,()=>v);}assert.ok(!/@@[A-Z_]+@@/.test(t));return t;
}
if(require.main===module){const d=JSON.parse(fs.readFileSync(path.join(root,'data/academy-curriculum.json'),'utf8'));const template=fs.readFileSync(path.join(root,'.github/templates/academy.html'),'utf8');const output=render(d,template);const dest=path.join(root,'academy.html');if(process.argv.includes('--check'))assert.equal(fs.readFileSync(dest,'utf8'),output,'stale academy HTML; regenerate');else fs.writeFileSync(dest,output);console.log(JSON.stringify({courses:d.courses.length,lessons:d.lessons.length,questions:d.lessons.reduce((n,l)=>n+l.questions.length,0)}));}module.exports={validate,render};
