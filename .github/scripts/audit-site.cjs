'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {parseContent,mergeApproved}=require('./import-reviewed.cjs');
const {validateEditorial,forbidden}=require('./editorial-quality.cjs');
const root=path.resolve(__dirname,'../..');
const crypto=require('node:crypto');
function assetVersion(file){const bytes=fs.readFileSync(path.join(root,file));return crypto.createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex').slice(0,12);}
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const html=read('index.html'),data=parseContent(read('data/content.js'));
const libraryHtml=read('library.html'),sitemapHtml=read('sitemap.xml');
const booksById=new Map(data.books.map(b=>[b.id,b]));
function indexArticles(html){const result=new Map();for(const m of html.matchAll(/<article id="(book-[0-9]+)">([\s\S]*?)<\/article>/g)){if(result.has(m[1]))throw Error('Duplicate static book article '+m[1]);result.set(m[1],m[2]);}return result;}
const articlesById=indexArticles(libraryHtml);
{const fixture=Array.from({length:10000},(_,i)=>'<article id="book-'+(i+1)+'"><h3>Test</h3></article>').join('');assert.equal(indexArticles(fixture).size,10000);assert.throws(()=>indexArticles(fixture+'<article id="book-1">duplicate</article>'));}
const shop=JSON.parse(read('data/shop.js').replace(/^window\.NEVISA_SHOP = /,'').replace(/;\s*$/,''));
const issues=[],warnings=[];
const arPage=read('arabic-research-iraq.html');
function check(ok,msg){if(!ok)issues.push(msg)}
check(/<html lang="ar" dir="rtl">/.test(arPage),'Arabic landing RTL');
check((arPage.match(/<h1>/g)||[]).length===1&&arPage.includes('href="https://nevisaresearch.ir/arabic-research-iraq.html"'),'Arabic landing canonical/H1');
check(html.includes('href="arabic-research-iraq.html"')&&sitemapHtml.includes('<loc>https://nevisaresearch.ir/arabic-research-iraq.html</loc>'),'Arabic landing discoverable');
check(arPage.includes('https://t.me/Zad_alBahith')&&arPage.includes('https://t.me/Minimal_110')&&arPage.includes('لا نكتب الرسائل باسم الطلبة'),'Arabic contact and integrity');
const urls=[];
function link(u,where){try{const x=new URL(u);check(x.protocol==='https:'&&!x.username&&!x.password,where+': unsafe URL');check(!/^\/c\/|^\+|^\/joinchat/i.test(x.hostname==='t.me'?x.pathname:''),where+': private/invite URL');if(x.hostname==='t.me')check(!/^\/\+/.test(x.pathname),where+': invite URL');urls.push(x.href)}catch(e){issues.push(where+': malformed URL')}}
for(const file of ['data/content.js','data/shop.js','data/discovery.js'])check(html.includes('src="'+file+'?v='+assetVersion(file)+'"'),'stale asset version '+file);
const canonical=html.match(/<link\s+rel="canonical"\s+href="([^"]+)"/i)?.[1];
check(canonical==='https://nevisaresearch.ir/','canonical mismatch');
check(/<html lang="fa" dir="rtl">/.test(html),'root language/direction');
check(/<meta name="viewport"/.test(html),'viewport missing');
check(/<title>[^<]+<\/title>/.test(html),'title missing');
const desc=html.match(/<meta name="description" content="([^"]+)"/)?.[1];check(!!desc,'description missing');
if(desc&&[...desc].length>170)warnings.push('Description length merits human review');
check(read('robots.txt').includes('Sitemap: '+canonical+'sitemap.xml'),'robots sitemap mismatch');
check(sitemapHtml.includes('<loc>'+canonical+'</loc>'),'sitemap canonical mismatch');
for(const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)){try{JSON.parse(m[1])}catch(e){issues.push('Invalid JSON-LD')}}
check(html.indexOf('id="mindCourse"')>0&&html.indexOf('id="mindCourse"')<html.indexOf('id="digitalCourse"')&&html.indexOf('id="digitalCourse"')<html.indexOf('id="growthTitle"'),'paid and free flagship courses precede growth; paid offer first');
const digitalCard=html.match(/<article class="panel course-feature" id="digitalCourse"[\s\S]*?<\/article>/)?.[0]||'';
check(digitalCard.includes('https://nevisaresearch.ir/digital-behavior.php?mode=register')&&digitalCard.includes('رایگان')&&digitalCard.includes('معماری رفتار در دنیای دیجیتال'),'digital course discoverable in main courses catalog');
check(!/فناوری اقناعی|Persuasive Technology/i.test(digitalCard),'digital course public title policy');
const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]).filter(x=>!x.includes('$'));
check(new Set(ids).size===ids.length,'duplicate HTML IDs');
const articleIds=new Set(),articleUrls=new Set();
for(const r of data.library){check(Number.isSafeInteger(r.id)&&!articleIds.has(r.id),'duplicate/invalid article ID');articleIds.add(r.id);check(['fa','ar'].includes(r.lang),'invalid article language');check(['topic','method','writing','defense','ai'].includes(r.topic),'invalid article topic');for(const k of ['title','desc','step'])check(typeof r[k]==='string'&&r[k].trim().length>0,'missing article '+k);link(r.link,'article');check(!articleUrls.has(r.link.toLowerCase()),'duplicate article link');articleUrls.add(r.link.toLowerCase())}
for(const r of [...data.roadmap,...data.roadmapAr])for(const l of r.links)link(l.u,'roadmap');
const la=data.libraryAccess;
check(la?.mode==='channel-free'&&la.joinUrl==='https://t.me/NevisaLibrary'&&la.postBase===la.joinUrl,'verified public library configuration');
check(la.baleChannelUrl==='https://ble.ir/nevisalibrary','official Bale library channel');
const baleAvailable=data.books.filter(b=>b.baleAvailable===true);
check(data.books.every(b=>b.baleAvailable===undefined||b.baleAvailable===true),'valid Bale availability marker');
const bookLinks=new Set();
for(const r of data.books){check(r.access==='channel-free'&&r.link.startsWith(la.postBase+'/')&&/^[1-9]\d*$/.test(r.link.slice(la.postBase.length+1))&&!bookLinks.has(r.link),'library scoped link and unique post');bookLinks.add(r.link);}
for(const m of html.matchAll(/(?:href|src)="([^"]+)"/g)){const u=m[1];if(u.startsWith('#')||u.includes('\${')||u==="'+escapeHtml(publicDownload(x))+'"||u==="'+escapeHtml(dl)+'"||u==="'+escapeHtml(libraryPostLink(b))+'"||u==="'+escapeHtml(bookGuide(b))+'"||u==="'+escapeHtml(bookGuide(r))+'")continue;if(u.startsWith('https://'))link(u,'HTML');else if(!u.includes('\\')&&!u.includes(':'))check(fs.existsSync(path.join(root,u.split(/[?#]/)[0])),'missing local resource: '+u)}
const script=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]).join('\n');
try{new vm.Script(script)}catch(e){issues.push('JavaScript parse: '+e.message)}
// Use a deliberately small DOM harness for actual application initialization and event functions.
const nodes=new Map();
function el(id){if(!nodes.has(id)){const classes=new Set(id==='view-home'?['view','active']:id.startsWith('view-')?['view']:[]);nodes.set(id,{id,value:['topicFilter','langFilter'].includes(id)?'all':'',style:{},textContent:'',innerHTML:'',classList:{add:x=>classes.add(x),remove:x=>classes.delete(x),contains:x=>classes.has(x)},setAttribute(){},querySelector(){return null}})}return nodes.get(id)}
ids.forEach(el);
const sandbox={window:{NEVISA_CONTENT:JSON.parse(JSON.stringify(data)),NEVISA_SHOP:shop,scrollTo(){}},document:{documentElement:{},getElementById:id=>nodes.get(id)||null,querySelectorAll:q=>q==='.view'?[...nodes.values()].filter(n=>n.id.startsWith('view-')):[],querySelector:()=>null},localStorage:{getItem:()=>null,setItem(){}},URL,console};
try{
 vm.createContext(sandbox);vm.runInContext(read('data/discovery.js'),sandbox,{timeout:3000});vm.runInContext(script,sandbox,{timeout:10000});
 assert.equal(sandbox.document.documentElement.lang,'fa');
 vm.runInContext("setLang('ar');setBookCat(booksCats.ar[1]);setLang('fa');",sandbox);assert.equal(vm.runInContext('activeBookCat',sandbox),'فقه');
 assert.equal(vm.runInContext("normalizeSearch('كتاب‌ علمي')===normalizeSearch('کتاب علمی')",sandbox),true);
 assert.equal(vm.runInContext("safeLink('https://user:pass@example.org/')",sandbox),'#');
 assert.equal(vm.runInContext("safeLink('javascript:alert(1)')",sandbox),'#');
 vm.runInContext("showView('archive');showView('not-a-view');openModal(-1);setLang('invalid');",sandbox);
 assert.equal(sandbox.document.documentElement.lang,'fa');
 assert.equal(el('view-archive').classList.contains('active'),true);
 assert.ok(el('libraryGrid').innerHTML.includes(data.library[0].title));
 assert.equal(vm.runInContext("archiveMatches(library.find(x=>x.id===1),'طرح نامه')",sandbox),true);
 assert.equal(vm.runInContext("archiveMatches(library.find(x=>x.id===12),'النطاق عنوان')",sandbox),true);
 assert.equal(vm.runInContext("archiveMatches(library.find(x=>x.id===13),'أختيار منهج')",sandbox),true);
 assert.equal(vm.runInContext("archiveMatches(library[0],'zzunknownzz')",sandbox),false);
 el('searchInput').value='النطاق عنوان';el('langFilter').value='ar';
 vm.runInContext('renderLibrary()',sandbox);
 assert.ok(el('libraryGrid').innerHTML.includes('عنوان البحث'));
 assert.ok(!el('libraryGrid').innerHTML.includes(data.library[0].title));
 assert.ok(el('archiveResultCount').textContent.startsWith('تعداد نتایج:'));
 el('searchInput').value='zzunknownzz';vm.runInContext('renderLibrary()',sandbox);
 assert.equal(el('emptyMsg').style.display,'block');
 el('searchInput').value='';el('langFilter').value='all';vm.runInContext('renderLibrary()',sandbox);
 assert.ok(el('booksEmpty').textContent.length);
 assert.equal(vm.runInContext('shopProducts.filter(productValid).length',sandbox),shop.products.length);
 assert.equal(vm.runInContext("productValid({...shopProducts[0],download:'samples/paid.pdf'})",sandbox),false);
 assert.equal(vm.runInContext("publicDownload({...shopProducts[1],download:'samples/../secret.pdf'})",sandbox),null);
 assert.equal(vm.runInContext("publicDownload({...shopProducts[1],download:'https://example.org/file.pdf'})",sandbox),null);
 assert.equal(new Set(shop.products.map(p=>p.id)).size,shop.products.length);
 for(const p of shop.products){if(p.access==='free')assert.ok(fs.existsSync(path.join(root,p.download)));for(const k of p.samples||[])assert.ok(shop.products.some(x=>x.id===k&&x.access==='free'));}
 vm.runInContext("openProductOrder('bay-course-48')",sandbox);
 assert.ok(el('orderMessage').value.includes('bay-course-48'));
 assert.ok(el('productOrderTelegram').href.startsWith('https://t.me/Minimal_110?text='));
 // A synthetic book only in the test sandbox; never published in data/shop.js.
 const bookTest={"id":"synthetic-book-test","category":"book","format":"pdf","access":"paid","availability":"confirm","priceToman":40000,"fa":{"title":"آزمون غیرواقعی","description":"نمونه آزمون"},"ar":{"title":"اختبار","description":"اختبار"},"book":{"saleAuthorized":true,"coverAuthorized":true,"previewAuthorized":true,"previewPages":20,"previewPath":"samples/book-synthetic-book-test-preview.pdf","previewSha256":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","editionFormat":"pdf","fa":{"author":"نویسنده آزمایشی","publisher":"ناشر آزمایشی","subject":"روش تحقیق","audience":"پژوهشگران"},"ar":{"author":"مؤلف تجريبي","publisher":"ناشر تجريبي","subject":"منهجية البحث","audience":"الباحثون"},"language":"fa","edition":"test","pages":120,"coverUrl":"samples/book-synthetic-book-test-cover.jpg"}};
 sandbox.testBook=bookTest;
 assert.equal(vm.runInContext('productValid(testBook)',sandbox),true);
 const noAssets=JSON.parse(JSON.stringify(bookTest));for(const k of ['previewAuthorized','previewPages','previewPath','previewSha256','coverAuthorized','coverUrl'])delete noAssets.book[k];sandbox.noAssets=noAssets;
 const unknownPages=JSON.parse(JSON.stringify(noAssets));delete unknownPages.book.pages;sandbox.unknownPages=unknownPages;
 assert.equal(vm.runInContext('productValid(unknownPages)',sandbox),true);
 const missingPreviewPages=JSON.parse(JSON.stringify(bookTest));delete missingPreviewPages.book.pages;sandbox.missingPreviewPages=missingPreviewPages;
 assert.equal(vm.runInContext('productValid(missingPreviewPages)',sandbox),false);
 assert.equal(vm.runInContext('productValid(noAssets)',sandbox),true);
 assert.ok(!/undefined|preview\.pdf|sale-cover/.test(vm.runInContext('bookCardMeta(noAssets)',sandbox)));
 sandbox.partialAssets={...noAssets,book:{...noAssets.book,previewPath:'samples/full.pdf'}};assert.equal(vm.runInContext('productValid(partialAssets)',sandbox),false);
 sandbox.partialAssets={...noAssets,book:{...noAssets.book,coverUrl:'javascript:alert(1)'}};assert.equal(vm.runInContext('productValid(partialAssets)',sandbox),false);
 assert.equal(vm.runInContext("productValid({...testBook,priceToman:0})",sandbox),false);
 assert.equal(vm.runInContext("productValid({...testBook,originalPriceToman:80000})",sandbox),false);
 assert.equal(vm.runInContext("productValid({...testBook,referencePriceToman:80000})",sandbox),true);
 assert.equal(vm.runInContext("productValid({...testBook,basePriceToman:80000})",sandbox),true);
 for(const base of [0,-1,'80000',80000.5]){sandbox.badBase=base;assert.equal(vm.runInContext("productValid({...testBook,basePriceToman:badBase})",sandbox),false);}
 assert.ok(vm.runInContext("discountDisplay({...testBook,basePriceToman:80000})",sandbox).includes('قیمت پایه نویسا'));
 assert.ok(vm.runInContext("discountDisplay({...testBook,basePriceToman:80000})",sandbox).includes('۵۰٪ تخفیف'));
 assert.ok(!vm.runInContext("discountDisplay({...testBook,basePriceToman:40000})",sandbox).includes('old-price'));
 assert.ok(vm.runInContext("discountDisplay({...testBook,basePriceToman:80000,referencePriceToman:90000})",sandbox).includes('قیمت مرجع همان نسخه'));
 for(const ref of [0,40000,39999,-1,'80000',80000.5]){sandbox.badRef=ref;assert.equal(vm.runInContext("productValid({...testBook,referencePriceToman:badRef})",sandbox),false);}
 assert.ok(vm.runInContext("discountDisplay({...testBook,referencePriceToman:80000})",sandbox).includes('قیمت با تخفیف'));
 assert.ok(vm.runInContext("discountDisplay({...testBook,referencePriceToman:80000})",sandbox).includes('۵۰٪ تخفیف'));
 assert.ok(!vm.runInContext("discountDisplay(testBook)",sandbox).includes('old-price'));
 for(const bad of [{saleAuthorized:false},{coverAuthorized:false},{previewAuthorized:false},{previewPages:21},{previewPath:'samples/full.pdf'},{sourceUrl:'https://evil.example/book/123'},{coverUrl:'javascript:alert(1)'},{checkedDate:'2026-02-30'},{currentPriceToman:110000},{listPriceToman:100000},{editionFormat:'epub'}]){sandbox.badBook={...bookTest,book:{...bookTest.book,...bad}};assert.equal(vm.runInContext('productValid(badBook)',sandbox),false);}
 assert.ok(vm.runInContext('bookCardMeta(testBook)',sandbox).includes('قیمت ویژه نویسا'));
 assert.ok(!/https?:|sourceUrl|currentPriceToman|listPriceToman/.test(vm.runInContext('bookCardMeta(testBook)',sandbox)));
 assert.ok(!/sourceUrl|currentPriceToman|listPriceToman|checkedDate/.test(JSON.stringify(shop.products.filter(p=>p.category==='book'))),'private pricing data in public catalog');
 vm.runInContext("showSaleBooks();setLang('ar');showAllShop();setLang('fa')",sandbox);
 assert.equal(shop.products.some(p=>p.id==='synthetic-book-test'),false);
 for(const p of shop.products.filter(x=>x.category==='book')){if(p.book.previewPath){assert.ok(fs.existsSync(path.join(root,p.book.previewPath)),'missing approved preview file');assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,p.book.previewPath))).digest('hex'),p.book.previewSha256,'preview hash mismatch');assert.ok(fs.statSync(path.join(root,p.book.previewPath)).size<=15*1024*1024,'preview size limit');}if(p.book.coverUrl)assert.ok(fs.existsSync(path.join(root,p.book.coverUrl)),'missing approved local cover');}

}catch(e){issues.push('DOM smoke test: '+e.message)}
// Synthetic review fixture must never be written to site content.
const fixture={kind:'article',lang:'fa',topic:'method',title:'Synthetic test',desc:'Test only',step:'Test only',link:'https://t.me/NevisaResearch/999999999',approvedForPublication:false};
try{mergeApproved(data,[fixture]);issues.push('Unapproved import accepted')}catch(e){}
try{mergeApproved(data,[{...fixture,approvedForPublication:true,link:'https://t.me/c/123/1'}]);issues.push('Private link accepted')}catch(e){}
const seoPages=['publications.html','library.html','research-training.html','translation-editing.html','research-support.html','educational-products.html',...shop.products.filter(p=>p.category==='book').map(p=>'book-'+p.id+'.html')];
const seenTitles=new Set();
for(const p of seoPages){const t=read(p);check(t.includes('href="https://nevisaresearch.ir/'+p+'"'),'missing page canonical '+p);check(sitemapHtml.includes('<loc>https://nevisaresearch.ir/'+p+'</loc>'),'missing sitemap entry '+p);check(html.includes('href="'+p+'"'),'missing crawlable homepage link '+p);const title=t.match(/<title>([^<]+)<\/title>/)?.[1];check(!!title&&!seenTitles.has(title),'missing or duplicate page title '+p);seenTitles.add(title);check((t.match(/<h1>/g)||[]).length===1,'page H1 '+p);check(/<meta name="description" content="[^"]+"/.test(t),'page description '+p);check(t.includes('href="https://t.me/Minimal_110"'),'manager route '+p);for(const m of t.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)){try{JSON.parse(m[1])}catch(e){issues.push('Invalid page schema '+p)}}}
check((libraryHtml.match(/<article id="book-/g)||[]).length===data.books.length,'static library count');
check(libraryHtml.includes('href="'+la.joinUrl+'"'),'static public channel');
check(libraryHtml.includes('id="library-item-list"'),'static ItemList metadata');
check(libraryHtml.includes('href="'+la.baleChannelUrl+'"'),'static Bale channel');
check(html.includes('id="homeFollowBale"')&&html.includes('id="libraryBale"')&&html.includes('id="homeFollowTelegram"')&&html.includes('id="libraryJoin"'),'Both library channels accessible on home and books views');
const seoManifest=JSON.parse(read('data/library-seo.json'));
const renderedGuides=JSON.parse(html.split('/* guide-paths */')[1].split('/* end-guide-paths */')[0]);
check(seoManifest.entries.length===Object.keys(renderedGuides).length,'complete book guide index');
try{
 const base='https://nevisaresearch.ir/';
 const itemList=JSON.parse(libraryHtml.match(/<script id="library-item-list" type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
 assert.equal(itemList.numberOfItems,data.books.length);
 assert.deepEqual(itemList.itemListElement.map(x=>x.url),data.books.map(b=>base+(renderedGuides[b.id]||'library.html#'+b.id)));
 const authorHtml=read('library-author-nader-ebrahimi.html'),authorSchema=JSON.parse(authorHtml.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
 const authorBooks=data.books.filter(b=>b.author==='نادر ابراهیمی');
 const expected=authorBooks.map(b=>base+(renderedGuides[b.id]||'library.html#'+b.id)).sort();
 assert.equal(authorSchema.about.name,'نادر ابراهیمی');
 assert.equal(authorSchema.mainEntity.numberOfItems,authorBooks.length);
 assert.deepEqual(authorSchema.mainEntity.itemListElement.map(x=>x.url).sort(),expected);
 const authorMain=authorHtml.split('<main>')[1].split('</main>')[0];
 for(const url of expected)assert.equal(authorMain.split('href="'+url.slice(base.length)+'"').length,2,'Missing or duplicate author work');
 assert.ok(authorMain.includes('id="nader-volumes"')&&authorMain.includes('id="nader-titles"'));
 console.log('Author catalog and canonical library ItemList: all routes preserved');
}catch(e){issues.push('Hub catalog regression: '+e.message)}
for(const {id,slug} of seoManifest.entries)check(renderedGuides[id]==='library-'+slug+'.html','wrong reading guide '+id);
const actualBookRoutes=new Map(vm.runInContext('books.map(b=>[b.id,bookGuide(b)])',sandbox));
for(const b of data.books)check(actualBookRoutes.get(b.id)===(renderedGuides[b.id]||'library.html#'+b.id),'invalid book route '+b.id);
for(const e of seoManifest.entries){const b=booksById.get(e.id),p=read('library-'+e.slug+'.html');check(!!b&&p.includes('href="'+b.link+'"')&&p.includes('href="'+la.baleChannelUrl+'"'),'both channel routes in independent library page '+e.id);check(p.includes('data-bale-channel="true"')===(b?.baleAvailable===true),'Bale receipt marker in independent page '+e.id);}

check((libraryHtml.match(/data-bale-channel="true"/g)||[]).length===baleAvailable.length,'Bale channel links only for delivered books');
for(const b of data.books){const article=articlesById.get(b.id)||'';check(article.includes('href="'+la.baleChannelUrl+'"'),'Bale channel route in static article '+b.id);check(article.includes('data-bale-channel="true"')===(b.baleAvailable===true),'Bale availability matches static article '+b.id);}
check(!html.includes('یک‌بار عضو کانال شوید'),'no membership requirement');
for(const b of data.books)check((articlesById.get(b.id)||'').includes('href="'+b.link+'"'),'static book post link '+b.id);
check(!html.includes('ابتدا آموزش‌های رایگان را ببینید')&&!html.includes('استعلام از مدیر'),'old sales and inquiry copy removed');
try{assert.equal(vm.runInContext('libraryPostLink(books[0])',sandbox),data.books[0].link);assert.equal(vm.runInContext("libraryPostLink({...books[0],link:'https://evil.example/1'})",sandbox),'#');assert.equal(el('libraryJoin').href,la.joinUrl);assert.equal(vm.runInContext("baleBookAvailable({...books[0],baleAvailable:true})",sandbox),true);assert.equal(vm.runInContext("baleBookAvailable({...books[0],baleAvailable:false})",sandbox),false);}catch(e){issues.push('Library access test: '+e.message)}
for(const b of data.books){check(b.access==='channel-free'&&bookLinks.has(b.link)&&!!b.basis,'bibliographic metadata guard');}
for(const b of data.books){try{validateEditorial(b)}catch(e){issues.push(e.message)}}
check(!forbidden.test(libraryHtml.replace(/<script[\s\S]*?<\/script>/g,'')),'static library has no internal editorial notes');
try{validateEditorial({...data.books[0],descriptionFa:'معرفی اولیه بر اساس نام فایل'});issues.push('Draft-language gate failed')}catch(e){}

// The administrator's verified library post authorizes listing, independently of copy completion.
const bookFixture={kind:'book',title:'Synthetic test book',author:'Synthetic author',cat:'فقه',descriptionFa:'',descriptionAr:'',basis:'Synthetic identity evidence for this isolated test only',editorialStatus:'metadata-only',link:'https://t.me/NevisaLibrary/999999999',messageId:999999999,channelPostVerified:true};
try{const result=mergeApproved(data,[bookFixture]);check(result.stats.added===1&&result.data.books.at(-1).descriptionFa==='','verified channel post authorizes metadata-only listing')}catch(e){issues.push('book import test: '+e.message)}
for(const bad of [{...bookFixture,channelPostVerified:false},{...bookFixture,messageId:999999998},{...bookFixture,link:'https://t.me/OtherChannel/999999999'},{...bookFixture,descriptionFa:'معرفی اولیه بر اساس نام فایل'}]){try{mergeApproved(data,[bad]);issues.push('invalid book import accepted')}catch(e){}}
// Burst acceptance test: 100 verified library posts; no model/network calls or production data mutation.
try{
 const original=JSON.stringify(data);
 const batch=Array.from({length:100},(_,i)=>({...bookFixture,title:'Synthetic burst test '+i,messageId:900000000+i,link:'https://t.me/NevisaLibrary/'+(900000000+i)}));
 const one=mergeApproved(data,batch);
 assert.equal(one.stats.added,100);assert.equal(one.data.books.length,data.books.length+100);
 assert.equal(new Set(one.data.books.map(b=>b.id)).size,one.data.books.length);
 const repeat=mergeApproved(one.data,batch);
 assert.equal(repeat.stats.unchanged,100);assert.equal(repeat.stats.added,0);
 assert.equal(JSON.stringify(data),original);
 console.log('Burst intake regression: 100 authorized metadata listings imported without model; repeat is idempotent');
}catch(e){issues.push('100-book burst test: '+e.message)}
// Scale regression: 10,000 existing synthetic works and the authorized 200-record batch.
try{
 const sample=i=>({...bookFixture,title:'Scale fixture '+i,messageId:800000000+i,link:'https://t.me/NevisaLibrary/'+(800000000+i)});
 const existing=Array.from({length:10000},(_,i)=>({...sample(i),id:'book-'+String(i+1).padStart(2,'0'),access:'channel-free'}));
 const baseline={...data,books:existing},original=JSON.stringify(existing);
 const batch=Array.from({length:200},(_,i)=>sample(10000+i));
 const result=mergeApproved(baseline,batch);
 assert.equal(result.stats.added,200);assert.equal(result.data.books.at(-1).id,'book-10200');
 assert.equal(new Set(result.data.books.map(b=>b.id)).size,10200);
 assert.equal(mergeApproved(result.data,batch).stats.unchanged,200);
 assert.equal(JSON.stringify(existing),original);
 const renamed={...sample(0),title:'Renamed fixture'};
 const reused={...sample(20000),title:sample(0).title};
 const changed=mergeApproved(baseline,[renamed,reused]);
 assert.equal(changed.stats.updated,1);assert.equal(changed.stats.added,1);
 assert.equal(changed.data.books[0].id,'book-01');
 assert.throws(()=>mergeApproved(baseline,[reused]),/Possible duplicate/);
 assert.throws(()=>mergeApproved(baseline,[sample(20000),{...sample(20001),title:sample(20000).title}]),/Possible duplicate/);
 assert.throws(()=>mergeApproved(baseline,[{...sample(0),title:sample(1).title}]),/Possible duplicate/);
 console.log('10,000-work intake index regression: 200 additions, idempotency, title updates and duplicate safeguards');
}catch(e){issues.push('10,000-work intake index test: '+e.message)}
const discovery=require('../../data/discovery.js');
{
 const {books,topics,rank}=discovery.online;
 check(books.length>=163&&Object.keys(topics).length>=9,'Reviewed online catalog incomplete');
 check(new Set(books.map(b=>b.href)).size===books.length,'Duplicate reader URL');
 check(libraryHtml.includes('src="data/discovery.js?v='+assetVersion('data/discovery.js')+'"'),'Reader engine cache key');
 check(libraryHtml.includes(require('./online-index.cjs').render()),'Static reader catalog is stale');
 for(const b of books){
  check((['u1','l1'].includes(b.key)||b.key==='u2'&&b.href.startsWith('https://www.unicef.org/iran/')||/^x[1-4]$/.test(b.key)&&/^https:\/\/www\.ekhtebar\.ir\/[0-9a-z%-]+\/$/i.test(b.href)||/^https:\/\/www\.gutenberg\.org\/ebooks\/\d+$/.test(b.href))||/^https:\/\/(?:(?:lib\.eshia\.ir|shamela\.ws\/book)\/\d+|www\.sistani\.org\/persian\/book\/\d+\/)$/.test(b.href),'Unexpected reader '+b.key);
  check(libraryHtml.includes('id="read-'+b.key+'"')&&libraryHtml.includes('href="'+b.href+'" target="_blank" rel="noopener noreferrer"'),'Missing static reader '+b.key);
 }
 const api=discovery.online;
 const notes=require('./reading-index.cjs').build(true), law=require('../../data/law-index.json');
 const corpora={x1:1325,x2:525,x3:698,x4:728};
 assert.deepEqual(Object.keys(law),Object.keys(corpora));
 for(const [k,size] of Object.entries(corpora)){
  const data=law[k];
  assert.equal(data.url,api.bookURL(k));
  assert.equal(data.labels.length,size);
  assert.equal(new Set(data.labels).size,size);
  assert.equal(data.sections.length,size);
  assert(data.sections.every(x=>Number.isInteger(x)&&x>=0&&x<data.anchors.length));
  assert(data.labels.every(s=>/^[1-9]\d{0,3}r?$/.test(s)));
  for(const postings of Object.values(data.terms)){
   assert(postings.length>0&&postings.every((n,i)=>Number.isInteger(n)&&n>=0&&n<size&&(!i||postings[i-1]<n)));
  }
 }
 for(const [q,key,num] of [['مادهٔ ۱۹۰ قانون مدنی','x1',190],['ماده ۲۱۸ مکرر قانون مدنی','x1',218],['ماده ١٩٠ قانون آیین دادرسی مدنی','x2',190],['دادرسی کیفری ماده ۵۵','x3',55],['ماده 55 قانون مجازات اسلامی','x4',55]]){
  const r=api.statuteMatches(law,q);
  assert.equal(r.length,1,q); assert.equal(r[0].key,key);assert.equal(r[0].num,num);
 }
 assert(api.statuteMatches(law,'وقف','x1').some(r=>r.num===55));
 assert.equal(api.statuteMatches(law,'ماده ۱۹۰').length,4);
 assert.equal(api.statuteMatches(law,'۱۹۰ ۱۲۳').length,0);
 assert.equal(api.statuteMatches(law,'ماده ۹۹۹۹').length,0);
 assert.equal(api.statuteMatches(law,'ماده ۶۵۳','x1').length,0);
 assert.equal(api.statuteMatches(law,'__proto__').length,0);
 assert.equal(api.readingMatches(notes,'«ابزار هوشمند»','paper')[0].href,'paper-noormags-2873062.html');
 assert.equal(api.readingMatches(notes,'مسیحیت','book').some(x=>x.kind==='paper'),false);
 assert.equal(api.readingMatches(notes,'کلاغها نادر ابراهیمی')[0].href,'library-kalagh-ha-nader-ebrahimi.html');
 console.log('Checked four statute indexes and '+notes.length+' public reading notes');
 const bridges=require('./article-resources.json');
 for(const {slug} of require('./publications.json').articles){
  const detail=read(slug+'.html');
  for(const key of bridges[slug]){
   const book=api.byKey.get(key);
   assert.ok(detail.includes('href="library.html#read-'+key+'"')&&api.peers(book).papers.some(p=>p.slug===slug),'Check article and book links '+slug);
  }
 }
 for(const id of ['e','m','s'])api.ingest(id,JSON.parse(read('data/catalog-'+id+'.json')));
 check(api.total===books.length&&books.length>=15000,'Expanded catalog incomplete');
 const keys=new Set();let parallel=0;
 for(const b of books){
  for(const key of [b.key,...b.alternates]){
   check(!keys.has(key),'Duplicate reader '+key);keys.add(key);
   check(['lib.eshia.ir','lib.efatwa.ir','shamela.ws','www.gutenberg.org','www.sistani.org','mehdigoudarzi.com','www.unicef.org','www.ekhtebar.ir'].includes(new URL(api.bookURL(key)).hostname),'Unexpected origin');
  }
  parallel+=b.alternates.length;
 }
 for(const [q,k] of [['فقه تطبیقی','e27583'],['فقه مقارن','e27583'],['تفسیر نمونه','e27575'],['جواهر الکلام','e10088'],['حقوق کودک','u1'],['حقوق تجارت','l1'],['قانون مدنی','x1'],['آیین دادرسی کیفری','x3'],['قانون مجازات اسلامی','x4'],['آیین دادرسی مدنی','x2'],['حقوق کودکان و اصول کسب و کار','u2'],['شرایع الاسلام','e10099'],['الموافقات','s11435'],['مقاصد الشریعه','m47361']]){
  check(rank(q)[0]?.key===k,'Missing reference '+q);
 }
 assert.deepEqual(rank('فقه مقارن').map(b=>b.key),rank('فقه تطبیقی').map(b=>b.key));
 for(const filler of ['در','و','کتاب','از','فی'])assert.equal(rank(filler).length,0);
 assert.equal(rank('شرح لمعه')[0].key,'e10102');
 assert.equal(rank('شهید ثانی شرح لمعه')[0].key,'e10102');
 assert.equal(rank('تفسیر نمونه','quran','all','author').length,0);
 assert.equal(rank('','all').length,api.total);
 // The subject directory is the crawlable parent for all subject guides.
require('./render-subjects.cjs').run(true);
const guideHub=read('sources.html');
assert(html.includes('href="sources.html"')&&libraryHtml.includes('href="sources.html"'));
const domains=Object.keys(require('./subject-guides.json'));
for(const file of ['sources.html',...domains.map(k=>'sources-'+k+'.html')]){
 const page=read(file),route=canonical+file;
 assert(file==='sources.html'||guideHub.includes('href="'+file+'"'));
 assert.equal(sitemapHtml.split('<loc>'+route+'</loc>').length,2);
 assert(page.includes('rel="canonical" href="'+route+'"'));
 assert(page.includes('href="/#contact"')&&page.includes('href="publications.html"'));
 assert.equal(page.match(/<h1>/g)?.length,1);
 const title=page.match(/<title>([^<]+)<\/title>/)?.[1];
 assert(title&&!seenTitles.has(title));seenTitles.add(title);
 const schema=JSON.parse(page.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1]);
 const collection=schema['@graph'][0];
 assert.equal(collection.url,route);assert.equal(collection.name,title);
 assert.equal(collection.mainEntity.numberOfItems,file==='sources.html'?domains.length:4);
 for(const link of page.matchAll(/href="([^"#?]+\.html)(?:[#?][^"]*)?"/g)){
  if(!link[1].startsWith('https:'))assert(fs.existsSync(path.join(root,link[1])),link[1]);
 }
}
console.log('Subject directory, '+domains.length+' guides, related papers and canonical paths verified');
 const verses=read('data/tanzil.txt');
 assert.equal(crypto.createHash('sha256').update(verses).digest('hex'),'228df2a717671aeb9d2ff573002bd28d6b3f973f4bc7153554e3a81663d67610');
 assert.equal(verses.split('\n').filter(l=>/^\d+\|\d+\|/.test(l)).length,6236);
 assert.equal(JSON.parse(read('data/concordance.json')).length,14);
 console.log('Catalog checks',books.length,'alternate routes',parallel, 'verse records',6236);
 for(const [q,key] of [['تفسير الميزان','e12016'],['اصول فقه مظفر','e13058'],['تفسیر طبری','s7798'],['حقوق زن','e50013'],['الكافي','e11005']])check(rank(q)[0]?.key===key,'Reader result '+q);
 for(const name of Object.keys(topics))check(rank('',name).length>0&&rank('',name).every(b=>b.subject===name),'Reader topic '+name);
 check(!rank('https://t.me/NevisaLibrary/123').length&&!rank('zz-404-1234').length,'Unexpected online match');
 console.log('Direct reading catalog verified',books.length,'entries',Object.keys(topics).length,'topics');
}
try{
 assert.equal(discovery.normalize('جلد ۲'),discovery.normalize('جلد ٢'));
 assert.equal(discovery.normalize('جلد ۲'),discovery.normalize('جلد 2'));
 assert.equal(discovery.rank(data.books,'انيس الاعلام جلد 3')[0].id,'book-03');
 assert.equal(discovery.rank(data.books,'روانشناسی هیلگارد')[0].id,'book-140');
 for(const query of ['سرچشمه حکمت خدایاری','خداياري سرچشمه حكمت','کتاب سرچشمه حکمت رضا برنجکار','سرچشمهٔ حکمت','علی نقی خدایاری']){
  assert.deepEqual(discovery.rank(data.books,query).map(b=>b.id),['book-36']);
 }
 assert.deepEqual(discovery.rank(data.books,'زبان چیزها کیانوش').map(b=>b.id),['book-104']);
 assert.ok(!discovery.rank(data.books,'سرچشمه حکمت خدایاری','ادبیات').some(b=>b.id==='book-36'));
 assert.ok(discovery.rank(data.books,'Islamic jurisprudence').some(b=>b.cat==='فقه'));
 assert.ok(discovery.rank(data.books,'الفقه').some(b=>b.cat==='فقه'));
 for(const query of ['کلاغ ها نادر ابراهیمی','كلاغها نادر ابراهيمي','نادر ابراهیمی کلاغ‌ها','کتاب کلاغ‌ها نادر ابراهیمی','کلاغ ها ابراهیمی','ابراهیمی کلاغها','کتاب کلاغها']){
  assert.deepEqual(discovery.rank(data.books,query).map(b=>b.id),['book-68']);
 }
 const names=[{id:'a',title:'کلاغ‌ها',author:'نادر ابراهیمی',cat:'الف'},{id:'b',title:'کلاغ‌ها',author:'ادیب ابراهیمی',cat:'ب'},{id:'c',title:'کلاغ‌ها',author:'نادر ابراهیمیان',cat:'ب'}];
 assert.deepEqual(discovery.rank(names,'کلاغها ابراهیمی').map(b=>b.id),['a','b']);
 assert.deepEqual(discovery.rank(names,'کلاغها ابراهیمی','ب').map(b=>b.id),['b']);
 for(const [query,ids] of [
  ['خاطرات ظل السلطان جلد ۲',['book-322']],['ظل‌السلطان جلد اول',['book-321']],
  ['خاطرات ظل السلطان جلد ٣',[]],['ظل السلطان المجلد الثاني',['book-322']],
  ['انیس الاعلام جلد سوم',['book-03']],['آتش بدون دود ج۷',['book-84']],
  ['آتش بدون دود جلد ۷',['book-84']],['آتش بدون دود جلد هشتم',[]],
  ['دایرةالمعارف بزرگ اسلامی جلد دوازدهم',['book-108']],
  ['انیس الاعلام جلد ۲ جلد ۳',[]],['جلد ۰',[]],['یونگ شیخ الاسلام زاده',['book-320']]
 ])assert.deepEqual(discovery.rank(data.books,query).map(b=>b.id),ids,query);
 assert.deepEqual(discovery.rank(data.books,'خاطرات ظل السلطان جلد دوم','فقه'),[]);
 assert.deepEqual(discovery.rank(data.books,'خاطرات ظل السلطان').map(b=>b.id).sort(),['book-321','book-322']);
 const volumes=data.books.filter(b=>b.title.includes('جلد'));
 for(const volume of volumes)assert.ok(discovery.rank(data.books,volume.title).some(b=>b.id===volume.id),volume.title);
 console.log('Volume search verified for',volumes.length,'titles, Persian and Arabic ordinals, digits and absent volumes');
 assert.deepEqual(discovery.rank(data.books,'جورج اورول ١٩٨٤').map(b=>b.id),['book-277']);
 assert.ok(!discovery.rank(data.books,'کلاغ‌ها نادر ابراهیمی','فقه').some(b=>b.id==='book-68'));
 assert.equal(discovery.rank(data.books,'zzunknownzz').length,0);
 const fixtureBooks=[{id:'b1',title:'ذهن',author:'رضا جولایی',cat:'داستان'},{id:'b2',title:'درس',author:'رضا داوری اردکانی',cat:'فقه'}];
 for(const query of ['رضا ملازاده یامچی','معماری ذهن بیدار','Islamic jurisprudence نامرتبط']){
  assert.deepEqual(discovery.rank(fixtureBooks,query),[],'Only a generic term matched '+query);
 }
 assert.deepEqual(discovery.rank(fixtureBooks,'Islamic jurisprudence داوری').map(b=>b.id),['b2']);
 assert.deepEqual(discovery.rank(fixtureBooks,'ذهن جولایی').map(b=>b.id),['b1']);
 for(const book of data.books){
  assert.deepEqual(discovery.rank(data.books,book.link).map(b=>b.id),[book.id]);
  assert.deepEqual(discovery.rank(data.books,book.link+'?single').map(b=>b.id),[book.id]);
 }
 for(const bad of ['https://t.me/OtherLibrary/835','https://example.org/NevisaLibrary/835','t.me/NevisaLibrary/835/123','t.me/NevisaLibrary/0'])assert.equal(discovery.rank(data.books,bad).length,0);
 assert.deepEqual(discovery.rank(data.books,'t.me/s/NevisaLibrary/۸۳۵').map(b=>b.id),['book-317']);
 assert.deepEqual(discovery.rank(data.books,'NevisaLibrary/٨٣٥').map(b=>b.id),['book-317']);
 assert.equal(discovery.rank(data.books,'NevisaLibrary/835','فقه').length,0);
 const graph=discovery.crossIndex(data.books),library=libraryHtml;
 const reviewed=JSON.parse(read('data/library-seo.json'));
 assert.ok(reviewed.comparisons.length>=16&&library.includes('id="comparisons"'));
 for(const edge of reviewed.comparisons){
  assert.ok(library.includes(edge.title)&&library.includes(edge.note));
  for(const [a,b] of [[edge.a,edge.b],[edge.b,edge.a]]){
   const page=read(renderedGuides[a]);
   assert.ok(page.includes('href="'+renderedGuides[b]+'"')&&page.includes(edge.note),'Broken comparison '+a);
  }
 }
 const pageIds=new Set([...library.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]));
 assert.ok(graph.topics.length>=69&&graph.byBook.size===data.books.length);
 for(const item of data.books.filter(b=>Number(b.id.slice(5))<=286)){
  assert.ok(graph.byBook.get(item.id).some(t=>t.kind==='topic'),'Lost curated topic for '+item.id);
 }
 const reversed=discovery.crossIndex([...data.books].reverse());
 const identity=g=>[...g.categories,...g.authors,...g.topics].map(t=>[t.kind,t.fa,t.key]).sort();
 assert.deepEqual(identity(reversed),identity(graph),'Book import order changed a public fragment');
 const future=[...data.books,{id:'book-10001',cat:'نمونهٔ الف',author:'',title:'آزمون'},{id:'book-10002',cat:'نمونهٔ ب',author:'',title:'آزمون'}];
 assert.deepEqual(identity(discovery.crossIndex(future)),identity(discovery.crossIndex([...future].reverse())));
 for(const g of [...graph.topics,...graph.authors,...graph.categories]){
  assert.ok(pageIds.has(g.key),'Missing public anchor '+g.key);
  assert.equal(new Set(g.items.map(b=>b.id)).size,g.items.length);
  for(const b of g.items)assert.ok(graph.byBook.get(b.id).includes(g));
  if(g.kind==='topic'){
   const ids=g.items.map(b=>b.id);
   assert.deepEqual(discovery.rank(data.books,g.ar).map(b=>b.id),ids);
   assert.deepEqual(discovery.rank([...data.books].reverse(),g.fa).map(b=>b.id),ids,'Search must use the same tie-breaker as the public index');
  }
 }
 for(const b of data.books){
  const groups=graph.byBook.get(b.id);
  assert.equal(groups.filter(t=>t.kind==='category').length,1);
  assert.ok(groups.every(t=>t.items.includes(b)));
  if(!renderedGuides[b.id])continue;
  const page=read(renderedGuides[b.id]);
  for(const facet of groups)assert.ok(page.includes('href="library.html#'+facet.key+'"'),'no return link for '+b.id);
  const schema=JSON.parse(page.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  const work=schema['@graph'].find(x=>x['@id']?.endsWith('#work'));
  assert.equal(work['@type'],b.workType||'Book');
  if(b.editor){
   assert.deepEqual(work.editor,{'@type':'Person',name:b.editor});
   assert.deepEqual(work.author.map(x=>x.name),b.contributors);
   assert.ok(page.includes('به کوشش '+b.editor));
  }
  if(Array.isArray(work.author))assert.ok(work.author.every(x=>x['@type']==='Person'&&b.author.includes(x.name)));
  const expected=reviewed.comparisons.filter(x=>[x.a,x.b].includes(b.id)).map(x=>'https://nevisaresearch.ir/'+renderedGuides[x.a===b.id?x.b:x.a]);
  const actualRelated=schema['@graph'][0].relatedLink||[];
  // Enhanced pages (opt-in via library-seo.json) may add same-author/same-category related links;
  // comparison links must always be present and every related link must be a real library page.
  assert.ok(expected.every(u=>actualRelated.includes(u)),'Missing comparison relatedLink for '+b.id);
  assert.ok(actualRelated.every(u=>Object.values(renderedGuides).some(f=>'https://nevisaresearch.ir/'+f===u)),'Invalid relatedLink for '+b.id);
  if(!reviewed.entries.find(e=>e.id===b.id)?.enhanced)assert.deepEqual(actualRelated,expected);
  const about=work.about||[];
  assert.deepEqual(about.map(t=>t.name),groups.filter(t=>t.kind==='topic').map(t=>t.fa));
 }
 // Preserve a descriptive index until the owner confirms the complete 10,000-book collection.
 // No automatic enabling based on a raw post count, which includes duplicates.
 for(const filename of ['index.html','academy.html','library.html','library-author-ali-safaei-haeri.html','library-author-nader-ebrahimi.html',...Object.values(renderedGuides)]){
  assert.ok(!/(?:سیر مطالعاتی|مسیر(?:های)? مطالع|مسارات (?:مختارة لل)?قراءة|author-paths|homeReadingPilot|برای ادام[هۀ]ٔ? مطالعه|کتاب‌های دیگر برای مطالعه)/u.test(read(filename)),'Reading sequence is paused: '+filename);
 }
 const visible=[html.match(/<header>([\s\S]*?)<\/header>/)[1],html.split('id="view-home"')[1].split('id="view-courses"')[0],html.match(/<footer>([\s\S]*?)<\/footer>/)[1]].join('');
 const routes=[...visible.matchAll(/<a\b[^>]*?\bhref=["\x27]([^"\x27]+)["\x27]/gi)].map(x=>x[1]);
 assert.equal(routes.filter(u=>u==='#shop'||u==='bookshop.html').length,1);
 assert.equal(new Set(routes).size,routes.length,'Repeated home destination');
 assert.equal(routes.filter(u=>u==='#about').length,1);
 assert.equal(routes.filter(u=>u==='#courses').length,1);
 assert.ok(routes.includes('library.html#topics')&&routes.includes('https://ble.ir/nevisalibrary'));
 console.log('Public index passed: '+graph.topics.length+' topics, '+graph.authors.length+' repeated authors, '+graph.categories.length+' catalog categories');
 check(!read('data/discovery.js').includes('daneshban-vault'),'public discovery does not access private vault');
 console.log('Discovery checks passed: multilingual query, empty result, valid related links');
}catch(e){issues.push('Discovery checks: '+e.message)}
const papers=read('publications.html');
check(require('./render-publication-index.cjs').render(papers)===papers,'refresh the journal index with render-publication-index.cjs');
for(const file of ['publications.html','bookshop.html','academy.html']){
 const page=read(file);
 for(const [field,value] of [['title',page.match(/<title>([^<]+)<\/title>/)?.[1]],['description',page.match(/<meta name="description" content="([^"]+)"/)?.[1]],['url','https://nevisaresearch.ir/'+file]]){
  check(!!value&&page.includes('<meta property="og:'+field+'" content="'+value+'">'),'missing or stale sharing metadata '+file+' '+field);
 }
 const schema=JSON.parse(page.match(/<script type="application\/ld\+json"[^>]*>([^<]+)<\/script>/)?.[1]||'{}');
 check(schema['@type']==='CollectionPage'&&schema.url==='https://nevisaresearch.ir/'+file&&schema.mainEntity?.itemListElement?.length>0,'collection markup '+file);
}

check(html.includes('id="headerContact"')&&html.includes('id="homePapers"')&&html.includes('id="teamProfiles"'),'prominent contact links');
check(papers.includes('میثم شعیب')&&papers.includes('رضا ملازاده یامچی'),'both researcher profiles');
const journalData=require('./publications.json').articles;
for(const a of journalData){
 const file=a.slug+'.html',detail=read(file),url=canonical+file;
 const page=JSON.parse(detail.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1]);
 check(page.url===url && page.mainEntity['@type']==='ScholarlyArticle' && page.mainEntity.name===a.title && page.mainEntity.author.map(n=>n.name).join('، ')===a.authors.join('، '),'scholarly record '+file);
 check(papers.includes('href="'+file+'"')&&detail.includes('rel="canonical" href="'+url+'"')&&sitemapHtml.includes('<loc>'+url+'</loc>'),'article discovery '+file);
 for(const p of require('./publications.json').people) check(read(p.file).includes('id="'+a.slug+'"')===a.authors.includes(p.name),'article membership '+file);
}
const paperIds=[...papers.matchAll(/<article id="paper-([^"]+)"/g)].map(m=>m[1]);check(paperIds.length===journalData.length&&paperIds.length>=20&&new Set(paperIds).size===paperIds.length,'unique publication records');
for(const m of papers.matchAll(/<article id="paper-([^"]+)" data-publication-type="journal">([\s\S]*?)<\/article>/g)){const urls=[...m[2].matchAll(/href="([^"]+)"/g)].map(x=>x[1]);check(urls.some(u=>/^https:\/\/(www\.)?(noormags\.ir\/view\/fa\/articlepage\/|magiran\.com\/paper\/|ensani\.ir\/fa\/article\/|civilica\.com\/doc\/|doi\.org\/10\.\d{4,9}\/\S+|pmkt\.ir\/article_\d+_[a-f0-9]+\.pdf$)/.test(u)),'missing direct bibliographic route '+m[1]);}
check((papers.match(/<article id="paper-[^"]+" data-publication-type="journal">/g)||[]).length===paperIds.length,'journal-only publication records');
try{require('node:child_process').execFileSync(process.execPath,[path.join(__dirname,'render-book-pages.cjs'),'--check'],{stdio:'inherit'});}catch(e){issues.push('Book page generation check: '+e.message);}
for(const [file,name] of [["meisam-shoaib.html","میثم شعیب"],["reza-mollazadeh-yamchi.html","رضا ملازاده یامچی"]]){const t=read(file);check(t.includes('<h1>'+name+'</h1>')&&t.includes('href="https://nevisaresearch.ir/'+file+'"'),'researcher identity '+file);check(html.includes('href="'+file+'"')&&papers.includes('href="'+file+'"')&&sitemapHtml.includes('<loc>https://nevisaresearch.ir/'+file+'</loc>'),'researcher discoverability '+file);try{const j=JSON.parse(t.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);check(j['@type']==='ProfilePage'&&j.mainEntity.name===name&&j.mainEntity.sameAs.length>=5&&j.mainEntity.sameAs.every(u=>!u.includes('/search/')),'researcher schema '+file);}catch(e){issues.push('Researcher schema '+file+': '+e.message);}}
const bookshop=read('bookshop.html');check(html.includes('href="bookshop.html"')&&sitemapHtml.includes('<loc>https://nevisaresearch.ir/bookshop.html</loc>'),'crawlable bookshop');for(const p of shop.products.filter(p=>p.category==='book'&&p.access==='paid'&&p.book?.saleAuthorized===true)){check(bookshop.includes('href="book-'+p.id+'.html"'),'bookshop listing '+p.id);}check(!bookshop.includes('telegramFileId'),'no private intake data in bookshop');
const report={checks:'static+DOM harness',articles:data.library.length,books:data.books.length,shopProducts:shop.products.length,seoPages:seoPages.length+1,uniqueExternalLinks:new Set(urls).size,liveLinkAvailability:'not tested',issues,warnings};
console.log(JSON.stringify(report,null,2));if(issues.length)process.exitCode=1;
