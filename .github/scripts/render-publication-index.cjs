'use strict';
const fs=require('node:fs'),path=require('node:path');
const url='https://nevisaresearch.ir/publications.html';
function render(html){
 const entries=[];
 for(const [,id,title,body] of html.matchAll(/<article id="(paper-[a-z0-9-]+)" data-publication-type="journal">\s*<h3>([^<]+)<\/h3>([\s\S]*?)<\/article>/g)){
  const link=body.match(/href="(https:\/\/[^"]+)"/)?.[1];
  if(!link)throw Error('Missing article reference '+id);
  const paragraphs=[...body.matchAll(/<p>([^<]+)<\/p>/g)].map(m=>m[1]);
  if(paragraphs.length<2)throw Error('Missing author or journal '+id);
  const author=paragraphs[0].split('،').map(n=>{const name=n.trim(),a={'@type':'Person',name};if(name==='میثم شعیب')a['@id']='https://nevisaresearch.ir/meisam-shoaib.html#person';if(name==='رضا ملازاده یامچی')a['@id']='https://nevisaresearch.ir/reza-mollazadeh-yamchi.html#person';return a;});
  const isPartOf={'@type':'Periodical',name:paragraphs[1].split(' — ')[0]};
  entries.push({'@type':'ListItem',position:entries.length+1,item:{'@type':'ScholarlyArticle','@id':url+'#'+id,name:title.replaceAll('&amp;','&').replaceAll('&quot;','"'),url:link.replaceAll('&amp;','&'),author,isPartOf}});
 }
 if(!entries.length||entries.length!==(html.match(/<article [^>]*data-publication-type="journal"/g)||[]).length)throw Error('Journal template needs review');
 const data={'@context':'https://schema.org','@type':'CollectionPage',name:'آثار علمی مدیران نویسا',url,inLanguage:'fa',mainEntity:{'@type':'ItemList',numberOfItems:entries.length,itemListElement:entries}};
 const block=/<script type="application\/ld\+json" id="journal-index">[\s\S]*?<\/script>/g;
 if((html.match(block)||[]).length!==1)throw Error('Expected one journal index');
 return html.replace(block,()=>'<script type="application/ld+json" id="journal-index">'+JSON.stringify(data).replaceAll('<','\\u003c')+'</script>');
}
module.exports={render};
if(require.main===module){
 const file=path.join(__dirname,'../../publications.html'),before=fs.readFileSync(file,'utf8'),after=render(before);
 if(process.argv.includes('--check')){if(before!==after)throw Error('Stale journal index');}
 else if(before!==after)fs.writeFileSync(file,after);
}
