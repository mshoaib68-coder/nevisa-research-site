'use strict';
// Explicitly select public text only. A reading note is not the full text of its source.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.join(__dirname,'../..');
const {parseContent}=require('./import-reviewed.cjs');
const {articles}=require('./publications.json');
function build(check=false){
 const {books}=parseContent(fs.readFileSync(path.join(root,'data/content.js'),'utf8'));
 const guides=new Map(require('../../data/library-seo.json').entries.map(g=>[g.id,g]));
 const data=books.map(b=>{
  const g=guides.get(b.id);
  const route=g?'library-'+g.slug+'.html':'library.html#'+b.id;
  return ['book',route,b.title,b.author||'',b.cat,
    [...new Set([b.descriptionFa,g?.context,g?.reading,g?.audience,b.descriptionAr].filter(Boolean))]];
 });
 for(const a of articles)data.push(['paper',a.slug+'.html',a.title,a.authors.join('، '),a.cite.split(' — ')[0],[a.question,a.reading]]);
 assert.equal(new Set(data.map(x=>x[1])).size,data.length);
 for(const [kind,route,title,credit,section,parts] of data){
  assert(/^(?:library\.html#book-\d+|(?:paper|library)-[a-z0-9-]+\.html)$/.test(route));
  assert(fs.existsSync(path.join(root,route.split('#')[0])));
  assert(title&&parts.length&&[title,credit,section,...parts].every(s=>typeof s==='string'&&!/[<>]|https?:\/\/|t\.me\/|@Nevisa/i.test(s)),route);
 }
 const file=path.join(root,'data/reading-search.json');
 const content=JSON.stringify(data)+'\n';
 if(check)assert(fs.readFileSync(file,'utf8')===content,'Rebuild reading index');
 else fs.writeFileSync(file,content);
 return data;
}
if(require.main===module)console.log('Reading records:',build(process.argv.includes('--check')).length);
module.exports={build};
