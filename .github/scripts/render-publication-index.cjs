'use strict';
const {execFileSync}=require('node:child_process');
const path=require('node:path');
// Reuse only public metadata. Keep article text on the individual pages.
function syncJournalSearch(check){
  const fs=require('node:fs'), file=path.resolve(__dirname,'../../index.html');
  const data=JSON.parse(fs.readFileSync(path.join(__dirname,'publications.json'),'utf8'));
  const {profiles,home}=JSON.parse(fs.readFileSync(path.join(__dirname,'author-profiles.json'),'utf8'));
  const titles={
    people:data.people.map((p,i)=>[p.name,p.file,p.alternateName.join('|'),
      profiles[i].topics.map(t=>[t.id,t.picks[0],data.articles.filter(a=>a.topic===t.id&&a.authors.includes(p.name)).length])]),
    articles:data.articles.map(a=>[a.title,a.slug,a.authors.join('، '),a.short+' '+a.cite.split(' — ')[0],a.topic])
  };
  const json=JSON.stringify(titles).replace(/</g,'\\u003c');
  const html=fs.readFileSync(file,'utf8');
  const marker=/(<script type="application\/json" id="journalTitles">)[^<]*<\/script>/;
  if(!marker.test(html))throw Error('Missing journal search index');
  let next=html.replace(marker,(_,start)=>start+json+'</script>');
  const esc=t=>t.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  function patch(pattern,replace){
    if(!pattern.test(next))throw Error('Missing homepage profile marker '+pattern);
    next=next.replace(pattern,replace);
  }
  profiles.forEach(({card,ar},i)=>{
    const intro=new RegExp('(<p id="teamBio'+(1-i)+'">[^<]*</p>)(?:<p class="team-focus"[^>]*>[^<]*</p>)?');
    patch(intro,(_,role)=>role+'<p class="team-focus" data-fa="'+esc(card)+'" data-ar="'+esc(ar)+'">'+esc(card)+'</p>');
  });
  patch(/(<script type="application\/ld\+json">)(\{"@context":"https:\/\/schema.org","@graph":[^<]+)<\/script>/,(_,head,raw)=>{
    const obj=JSON.parse(raw);
    for(const [i,p] of data.people.entries()){
      const entity=obj['@graph'].find(x=>x['@type']==='Person'&&x.name===p.name);
      entity.description=profiles[i].bio;
      entity.knowsAbout=profiles[i].meta.split('، ');
    }
    return head+JSON.stringify(obj).replace(/</g,'\\u003c')+'</script>';
  });
  const selected=home.map(key=>data.articles.find(a=>a.slug===key));
  if(selected.length!==3||new Set(selected.map(a=>a.topic)).size!==3 ||
     !data.people.every(p=>selected.some(a=>a.authors.includes(p.name)&&!data.people.every(q=>a.authors.includes(q.name))))||
     !selected.some(a=>data.people.every(p=>a.authors.includes(p.name))))throw Error('Homepage needs distinct research areas, each author and joint work');
  const tiles=selected.map(a=>'<a href="'+a.slug+'.html" lang="'+a.lang+'"><small>'+esc(a.cite.split(' — ')[0])+'</small><strong>'+esc(a.title)+'</strong><span>'+esc(a.authors.join('، '))+'</span></a>');
  patch(/(<div class="journal-grid">)[\s\S]*?(<\/div><\/section>)/,(_,start,end)=>start+'\n'+tiles.join('\n')+'\n'+end);
  if(next===html)return;
  if(check)throw Error('Run render-publication-index.cjs to refresh journal search');
  fs.writeFileSync(file,next);
}
function run(check){
  execFileSync('python3',[path.join(__dirname,'render-publications.py'),...(check?['--check']:[])],{stdio:'inherit'});
  syncJournalSearch(check);
}
function render(html){
  run(true);
  return require('node:fs').readFileSync(path.resolve(__dirname,'../../publications.html'),'utf8');
}
if(require.main===module)run(process.argv.includes('--check'));
module.exports={render};
