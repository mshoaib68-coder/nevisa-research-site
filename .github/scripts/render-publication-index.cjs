'use strict';
const {execFileSync}=require('node:child_process');
const path=require('node:path');
// Reuse only public metadata. Keep article text on the individual pages.
function syncJournalSearch(check){
  const fs=require('node:fs'), file=path.resolve(__dirname,'../../index.html');
  const data=JSON.parse(fs.readFileSync(path.join(__dirname,'publications.json'),'utf8'));
  const titles={
    people:data.people.map(p=>[p.name,p.file,p.alternateName.join(' ')]),
    articles:data.articles.map(a=>[a.title,a.slug,a.authors.join('، '),a.short+' '+a.cite.split(' — ')[0]])
  };
  const json=JSON.stringify(titles).replace(/</g,'\\u003c');
  const html=fs.readFileSync(file,'utf8');
  const marker=/(<script type="application\/json" id="journalTitles">)[^<]*<\/script>/;
  if(!marker.test(html))throw Error('Missing journal search index');
  const next=html.replace(marker,(_,start)=>start+json+'</script>');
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
