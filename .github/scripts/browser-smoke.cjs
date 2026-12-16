'use strict';
const {chromium}=require('playwright');
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..');
const server=http.createServer((req,res)=>{
 const p=new URL(req.url,'http://localhost').pathname;
 const files={'/academy.html':['academy.html','text/html; charset=utf-8'],'/':['index.html','text/html; charset=utf-8'],'/data/content.js':['data/content.js','application/javascript; charset=utf-8'],'/data/shop.js':['data/shop.js','application/javascript; charset=utf-8'],'/data/discovery.js':['data/discovery.js','application/javascript; charset=utf-8'],'/library.html':['library.html','text/html; charset=utf-8'],'/publications.html':['publications.html','text/html; charset=utf-8'],'/arabic-research-iraq.html':['arabic-research-iraq.html','text/html; charset=utf-8']};
 if(/^\/(?:book|library)-[a-z0-9-]+\.html$/.test(p)&&fs.existsSync(path.join(root,p.slice(1))))files[p]=[p.slice(1),'text/html; charset=utf-8'];
 if(/^\/samples\/book-[a-z0-9-]+-(preview\.pdf|cover\.jpg)$/.test(p)&&fs.existsSync(path.join(root,p.slice(1))))files[p]=[p.slice(1),p.endsWith('.pdf')?'application/pdf':'image/jpeg'];
 if(!files[p]){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',files[p][1]);res.end(fs.readFileSync(path.join(root,files[p][0])));
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  await page.goto(origin+'/',{waitUntil:'domcontentloaded'});
  assert.equal(await page.locator('html').getAttribute('lang'),'fa');
  assert.equal(await page.locator('#headerShop').isVisible(),true);
  assert.equal(await page.locator('#headerShop svg').count(),1);
  assert.ok(await page.locator('#headerShop').evaluate(e=>{const r=e.getBoundingClientRect();return r.height>=44&&r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth}));
  await page.locator('#headerShop').click();assert.equal(await page.locator('#view-shop').isVisible(),true);
  for(const lang of ['ar','fa']){
   await page.evaluate(l=>{showView('home');setLang(l)},lang);
   assert.equal(await page.locator('#headerShopLabel').innerText(),lang==='ar'?'المتجر':'فروشگاه');
   for(const width of [320,390,768,1280]){
    await page.setViewportSize({width,height:844});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Home overflow '+lang+' '+width);
    assert.equal(await page.locator('a[href="#shop"]:visible,a[href="bookshop.html"]:visible').count(),1);
    assert.equal(await page.locator('a[href="#courses"]:visible').count(),1);
    const collisions=await page.evaluate(()=>{
     const controls=[...document.querySelectorAll('header a,header button,#view-home a,#view-home button,#homeFindInput,footer a,footer button')].filter(el=>el.getClientRects().length);
     const boxes=controls.map(el=>el.getBoundingClientRect());
     return controls.filter((el,i)=>boxes.some((b,j)=>i<j&&Math.min(b.right,boxes[i].right)-Math.max(b.left,boxes[i].left)>1&&Math.min(b.bottom,boxes[i].bottom)-Math.max(b.top,boxes[i].top)>1)).map(el=>el.id||el.innerText);
    });
    assert.deepEqual(collisions,[],'Control overlap at '+lang+' '+width+': '+collisions.join(','));
   }
   await page.setViewportSize({width:390,height:844});
   await page.locator('#headerShop').click();assert.ok(await page.locator('#view-shop').isVisible());
  }
  for(const lang of ['fa','ar']){
   await page.goto(origin+'/');
   await page.evaluate(l=>{showView('home');setLang(l)},lang);
   await page.locator('a[href="#courses"]').click();
   assert.ok(await page.locator('#view-courses').isVisible());
   assert.equal(await page.locator('#view-courses article.course-feature').count(),2);
   assert.ok(await page.locator('#growthStart').isVisible());
   assert.equal(await page.locator('#growthStart').getAttribute('href'),'https://nevisaresearch.ir/academy.php');
   assert.ok(await page.locator('#mindCourse').isVisible());
   assert.equal(await page.locator('#mindCourseHook').innerText(),lang==='fa'?"چند بار برای مطالعه نشسته‌اید، اما چند دقیقه بعد خودتان را در حال مرور گوشی دیده‌اید؟":"كم مرة جلست للدراسة، ثم وجدت نفسك بعد دقائق تتصفح هاتفك؟");
   assert.equal(await page.locator('#mindCourse .course-benefits li').count(),3);
   assert.ok(await page.locator('#mindCourseAudience').isVisible());
   assert.equal(await page.locator('#mindCourseTitle').innerText(),lang==='fa'?'معماری ذهن بیدار':'هندسة الذهن اليقظ');
   assert.equal(await page.locator('#mindCourseStart').getAttribute('href'),'https://nevisaresearch.ir/paid-academy/');
   assert.ok((await page.locator('#mindCoursePrice').innerText()).includes(lang==='fa'?'۹۹٬۰۰۰':'٩٩٬٠٠٠'));
   for(const width of [320,390,768,1280]){
    await page.setViewportSize({width,height:844});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Course catalog overflow '+lang+' '+width);
    assert.ok(await page.locator('#mindCourseStart').isVisible());
   }
  }
  console.log('MAIN_COURSE_MENU_BOTH_COURSES_VISIBLE_FA_AR_MOBILE_PASS');
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(()=>setLang('fa'));
  await page.goto(origin+'/');
  await page.locator('#homeTopics').click();
  assert.ok(await page.locator('#topics').isVisible());
  assert.ok(await page.locator('#topics details[id^="topic-"]').count()>=30);
  await page.locator('#topic-research summary').click();
  assert.ok(await page.locator('#topic-research li a').first().isVisible());
  await page.goto(origin+'/library-roshd-ali-safaei.html');
  await page.locator('a[href="library.html#topic-growth"]').click();
  await page.waitForSelector('#topic-growth[open]');
  assert.ok(await page.locator('#topic-growth a[href="library-roshd-ali-safaei.html"]').isVisible());
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Catalog overflow');
  console.log('Single shop, distinct navigation, collision checks at four widths in FA/AR and two-way subject links passed');
  await page.goto(origin+'/');
  await page.evaluate(()=>showView('home'));
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.locator('#headerContact').click();
  assert.equal(await page.locator('#view-about').isVisible(),true);
  assert.equal(await page.locator('#teamProfiles article').count(),2);
  assert.ok((await page.locator('#teamProfiles').innerText()).includes('میثم شعیب'));
  assert.equal(await page.locator('#teamProfiles article').nth(0).locator('a[href*="user=5bfZoDsAAAAJ"]').count(),1);
  assert.equal(await page.locator('#teamProfiles article').nth(1).locator('a[href*="user=kJMKrlwAAAAJ"]').count(),1);

  const profileOrder=['scholar','magiran','noormags','civilica','ensani'];
  async function checkProfiles(selector){
   const cards=page.locator(selector);assert.equal(await cards.count(),2);
   for(let i=0;i<2;i++){const links=cards.nth(i).locator('.profile-links a');const keys=await links.evaluateAll(xs=>xs.map(x=>x.dataset.profile));assert.deepEqual(keys,i===0?[...profileOrder,'orcid']:profileOrder);assert.equal(await links.nth(1).innerText(),'مگیران');assert.equal(await links.nth(3).innerText(),'سیویلیکا');}
   assert.equal(await page.locator('#teamBio1').innerText(),'پژوهشگر و مدرس دانشگاه');
  }
  await checkProfiles('#teamProfiles article');
  await page.evaluate(()=>setLang('ar'));assert.equal(await page.locator('#headerContact').innerText(),'اتصل بنا');
  assert.equal(await page.locator('#teamBio1').innerText(),'باحث ومدرّس جامعي');
  await page.goto(origin+'/publications.html');assert.ok(await page.locator('article[id^="paper-"][data-publication-type="journal"]').count()>=20);
  assert.equal(await page.locator('article.card').nth(0).locator('a[href*="user=5bfZoDsAAAAJ"]').count(),1);
  assert.equal(await page.locator('article.card').nth(1).locator('a[href*="user=kJMKrlwAAAAJ"]').count(),1);
  await checkProfiles('article.manager-card');
  await page.goto(origin+'/#about');assert.equal(await page.locator('#view-about').isVisible(),true);
  await page.evaluate(()=>{setLang('fa');showView('home')});
  assert.equal(await page.locator('#homeFollowTelegram').getAttribute('href'),'https://t.me/NevisaLibrary');
  assert.equal(await page.locator('#homeFollowBale').getAttribute('href'),'https://ble.ir/nevisalibrary');
  assert.equal(await page.locator('#homeFollowTelegram').isVisible(),true);
  assert.equal(await page.locator('#homeFollowBale').isVisible(),true);
  await page.evaluate(()=>setLang('ar'));
  assert.equal(await page.locator('#homeFollowTitle').innerText(),'جديد المكتبة على تطبيق المراسلة الذي تفضّله');
  assert.equal(await page.locator('#homeFollowTelegram').innerText(),'المكتبة على تلغرام');
  await page.evaluate(()=>setLang('fa'));
  await page.locator('#heroServices').click();
  assert.equal(await page.locator('#view-services').isVisible(),true);
  assert.equal(await page.locator('#servicesGrid article').count(),6);
  assert.equal(await page.locator('#servicesGrid article a[href="https://t.me/Minimal_110"]').count(),6);
  assert.equal(await page.locator('#orderEitaa').getAttribute('href'),'https://eitaa.com/Minimal_110');
  await page.evaluate(()=>setLang('ar'));
  assert.equal(await page.locator('#servicesGrid article').count(),6);
  assert.ok((await page.locator('#servicesTitle').innerText()).includes('الخدمات'));
  await page.evaluate(()=>{setLang('fa');showView('home')});
  await page.locator('#menu-archive').click();
  assert.equal(await page.locator('#libraryGrid .card').count(),14);
  await page.locator('#langFilter').selectOption('ar');
  assert.equal(await page.locator('#libraryGrid .card').count(),5);
  await page.locator('#langFilter').selectOption('fa');
  assert.equal(await page.locator('#libraryGrid .card').count(),9);
  await page.locator('#searchInput').fill('zznoresultzz');assert.equal(await page.locator('#emptyMsg').isVisible(),true);
  await page.locator('#searchInput').fill('');
  const modalOpener=page.locator('#libraryGrid .card button').first();
  await modalOpener.click();assert.equal(await page.locator('#modalBack').isVisible(),true);
  assert.equal(await page.locator('#modalBack [role="dialog"]').getAttribute('aria-modal'),'true');
  assert.equal(await page.evaluate(()=>document.activeElement.id),'modalClose');
  assert.equal(await page.locator('.wrap').evaluate(el=>el.inert),true);
  await page.keyboard.press('Tab');assert.equal(await page.evaluate(()=>document.activeElement.id),'modalLink');
  await page.keyboard.press('Shift+Tab');assert.equal(await page.evaluate(()=>document.activeElement.id),'modalClose');
  await page.keyboard.press('Escape');assert.equal(await page.locator('#modalBack').isVisible(),false);
  assert.equal(await modalOpener.evaluate(el=>el===document.activeElement),true);
  assert.equal(await page.locator('.wrap').evaluate(el=>el.inert),false);
  await page.locator('#heroJoin').click();
  assert.equal(await page.locator('#joinModalBack [role="dialog"]').getAttribute('aria-labelledby'),'joinTitle');
  assert.equal(await page.evaluate(()=>document.activeElement.id),'joinClose');
  await page.keyboard.press('Tab');assert.equal(await page.evaluate(()=>document.activeElement.id),'joinFa');
  await page.keyboard.press('Escape');assert.equal(await page.locator('#joinModalBack').isVisible(),false);
  assert.equal(await page.evaluate(()=>document.activeElement.id),'heroJoin');
  console.log('Keyboard and assistive-technology dialog semantics, focus trapping and restoration passed');
  await page.evaluate(()=>{showView('books');setBookCat('فقه');setLang('ar')});
  assert.equal(await page.locator('html').getAttribute('lang'),'ar');
  assert.equal(await page.locator('#booksTabs .active').innerText(),'الفقه');
  assert.equal(await page.locator('#booksEmpty').isVisible(),await page.evaluate(()=>!window.NEVISA_CONTENT.books.some(b=>b.cat==='فقه')));
  await page.evaluate(()=>setLang('fa'));
  assert.equal(await page.locator('#booksTabs .active').innerText(),'فقه');
  const expectedBooks=await page.evaluate(()=>window.NEVISA_CONTENT.books.length);
  await page.evaluate(()=>{setBookCat('همه');showView('books')});
  assert.equal(await page.locator('#booksGrid article').count(),Math.min(24,expectedBooks));
  async function showAllBooks(){
   for(let n=0;n<Math.ceil(expectedBooks/24)&&await page.locator('#booksMore').isVisible();n++)await page.locator('#booksMore').click();
   assert.equal(await page.locator('#booksMore').isVisible(),false);
  }
  await showAllBooks();
  assert.equal(new Set(await page.locator('#booksGrid article').evaluateAll(rows=>rows.map(row=>row.dataset.book))).size,expectedBooks);
  assert.equal(await page.locator('#booksGrid article').count(),expectedBooks);
  assert.equal(await page.locator('#booksGrid article a[href^="https://t.me/"]').count(),expectedBooks);
  assert.ok((await page.locator('#libraryJoin').getAttribute('href')).startsWith('https://t.me/NevisaLibrary'));
  assert.equal(await page.locator('#libraryBale').getAttribute('href'),'https://ble.ir/nevisalibrary');
  const expectedBale=await page.evaluate(()=>window.NEVISA_CONTENT.books.filter(b=>b.baleAvailable===true).length);
  assert.equal(await page.locator('#booksGrid a[data-bale-channel="true"]').count(),expectedBale);
  for(const a of await page.locator('#booksGrid a[data-bale-channel="true"]').all()){assert.equal(await a.getAttribute('href'),'https://ble.ir/nevisalibrary');assert.equal(await a.innerText(),'یافتن کتاب در کانال بله');}
  assert.ok((await page.locator('#booksGrid article a[href^="https://t.me/"]').first().innerText()).includes('دریافت فایل'));
  // A curated subject is an exact editorial facet, not a keyword guess or reading sequence.
  const facet=await page.evaluate(()=>{const t=catalogGraph.topics.find(x=>x.items.length>1&&x.items.length<24);return {key:t.key,ids:t.items.map(b=>b.id).sort(),ar:t.ar}});
  await page.locator('#booksTopic').selectOption(facet.key);
  assert.deepEqual((await page.locator('#booksGrid article').evaluateAll(rows=>rows.map(r=>r.dataset.book))).sort(),facet.ids);
  await page.evaluate(()=>setLang('ar'));
  assert.equal(await page.locator('#booksTopic').inputValue(),facet.key);
  assert.ok((await page.locator('#booksTopic option:checked').innerText()).includes(facet.ar));
  await page.locator('#booksScope').selectOption('bale');
  assert.equal(await page.locator('#booksGrid article:not(:has(a[data-bale-channel="true"]))').count(),0);
  await page.evaluate(()=>setLang('fa'));
  await page.locator('#booksReset').click();
  assert.equal(await page.locator('#booksTopic').inputValue(),'all');
  assert.equal(await page.locator('#booksScope').inputValue(),'all');
  await page.locator('#booksSearch').fill('شبیری');
  assert.ok(await page.locator('#booksGrid article').count()>=1);
  assert.ok((await page.locator('#booksGrid article').allTextContents()).some(t=>t.includes('۴۲')));
  await page.locator('#booksSearch').fill('Islamic jurisprudence');
  assert.ok(await page.locator('#booksGrid article').count()>0);
  assert.ok((await page.locator('#booksGrid article').allTextContents()).some(t=>t.includes('فقه')));
  await page.locator('#booksSearch').fill('zzunknownzz');assert.equal(await page.locator('#booksEmpty').isVisible(),true);
  await page.locator('#booksSearch').fill('');
  assert.ok(await page.locator('#booksGrid .related-books a').count()>0);
  await page.locator('#booksScope').selectOption('bale');
  assert.equal(await page.locator('#booksGrid a[data-bale-channel="true"]').count(),Math.min(expectedBale,24));
  await page.evaluate(()=>setLang('ar'));
  assert.equal(await page.locator('#booksScope').inputValue(),'bale');
  await showAllBooks();
  assert.equal(await page.locator('#booksGrid article').count(),expectedBale);
  await page.locator('#booksScope').selectOption('guide');
  assert.equal(await page.locator('#booksGrid article h3 a[href^="library-"]').count(),24);
  await page.locator('#booksSort').selectOption('new');
  const actual=await page.locator('#booksGrid article a[href^="https://t.me/"]').evaluateAll(links=>links.map(a=>Number(a.href.split('/').pop())));
  assert.deepEqual(actual,[...actual].sort((a,b)=>b-a));
  await page.locator('#booksReset').click();
  assert.equal(await page.locator('#booksScope').inputValue(),'all');
  assert.equal(await page.locator('#booksSort').inputValue(),'best');
  await page.locator('#booksSearch').fill('انيس الاعلام جلد ٣');
  assert.equal(await page.locator('#booksGrid article').first().getAttribute('data-book'),'book-03');
  assert.equal(await page.locator('#booksGrid article').count(),1);
  // Real browser back, without BFCache. The native form and the rendered list
  // must agree even if the user left a filtered result by following a guide.
  await page.goto(origin+'/#books');
  await page.locator('#booksSearch').fill('نگاهی به شعر اجتماعی');
  assert.equal(await page.locator('#booksGrid article').count(),1);
  await page.locator('#booksSearch').fill('رشد');
  await page.locator('#booksScope').selectOption('guide');
  await page.locator('#booksSort').selectOption('az');
  await page.locator('#booksGrid h3 a[href="library-roshd-ali-safaei.html"]').click();
  assert.ok((await page.locator('h1').innerText()).includes('علی صفایی حائری'));
  await page.goBack();
  await page.waitForFunction(()=>document.querySelector('#booksGrid article h3')?.textContent==='رشد');
  assert.equal(await page.locator('#booksSearch').inputValue(),'رشد');
  assert.equal(await page.locator('#booksScope').inputValue(),'guide');
  assert.equal(await page.locator('#booksSort').inputValue(),'az');
  assert.equal(await page.locator('#booksGrid article').count(),1);
  assert.equal(page.url(),origin+'/#books');
  await page.locator('#booksReset').click();
  await page.locator('#booksMore').click();
  await page.locator('#booksGrid article h3 a[href^="library-"]').first().click();
  await page.goBack();
  await page.waitForFunction(()=>document.querySelectorAll('#booksGrid article').length===48);
  assert.equal(await page.locator('#booksSearch').inputValue(),'');
  await page.locator('#booksReset').click();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await showAllBooks();
  await page.evaluate(()=>setLang('ar'));
  assert.equal(await page.locator('#booksGrid article').count(),expectedBooks);
  assert.equal(await page.locator('#libraryBale').innerText(),'المكتبة على بله');
  assert.equal(await page.locator('#booksGrid a[data-bale-channel="true"]').count(),expectedBale);
  await page.evaluate(()=>setLang('fa'));
  await page.evaluate(()=>showView('shop'));
  assert.equal(await page.locator('#shopBale').getAttribute('href'),'https://ble.ir/nevisaresearch');
  assert.equal(await page.locator('#shopBale').innerText(),'کانال نویسا در بله');
  const counts=await page.evaluate(()=>({all:shopProducts.length,paid:shopProducts.filter(p=>p.access==='paid').length,books:shopProducts.filter(p=>p.category==='book').length}));
  assert.equal(await page.locator('#shopGrid article').count(),counts.all);
  await page.locator('#shopAccess').selectOption('free');
  assert.equal(await page.locator('#shopGrid article').count(),2);
  assert.equal(await page.locator('#shopGrid article a[href^="samples/"]').count(),2);
  await page.locator('#shopAccess').selectOption('paid');
  assert.equal(await page.locator('#shopGrid article').count(),counts.paid);
  const courseCard=page.locator('#shopGrid article[data-product="bay-course-48"]');
  assert.equal(await courseCard.locator('.old-price').count(),1);
  assert.equal(await courseCard.locator('.discount-label').innerText(),'۵۰٪ تخفیف');
  assert.equal(await courseCard.locator('.final-price-label').innerText(),'قیمت با تخفیف');
   assert.equal(await page.locator('#shopAccess option[value="paid"]').innerText(),'برای فروش');
   assert.equal(await page.locator('#shopGrid .saving-amount, #shopGrid .base-note').count(),0,'Removed supplementary price copy must not appear in shop');
  assert.equal(await courseCard.locator('.old-price').evaluate(e=>getComputedStyle(e).textDecorationColor),'rgb(198, 40, 40)');
  await courseCard.locator('button').click();
  assert.equal(await page.locator('#view-order').isVisible(),true);
  assert.ok((await page.locator('#orderMessage').inputValue()).includes('bay-course-48'));
  assert.equal(await page.locator('#productOrderBale').getAttribute('href'),'https://ble.ir/nevisaresearch');
  assert.equal(await page.locator('#productOrderBale').innerText(),'کانال نویسا در بله');
  const tg=new URL(await page.locator('#productOrderTelegram').getAttribute('href'));
  assert.equal(tg.origin+tg.pathname,'https://t.me/Minimal_110');
  assert.ok(tg.searchParams.get('text').includes('bay-course-48'));
  await page.evaluate(()=>{setLang('ar');showView('shop')});
  assert.equal(await page.locator('#shopBale').innerText(),'قناة نویسا على بله');
   assert.equal(await page.locator('#shopAccess option[value="paid"]').innerText(),'للبيع');
   assert.equal(await page.locator('#shopGrid .saving-amount, #shopGrid .base-note').count(),0);
  assert.equal(await page.locator('#productOrderBale').textContent(),'قناة نویسا على بله');
  assert.equal(await page.locator('#shopGrid article').count(),counts.paid);
  await page.locator('#shopCategory').selectOption('book');
  assert.equal(await page.locator('#shopGrid article').count(),counts.books);
  assert.equal(await page.locator('#shopEmpty').isVisible(),counts.books===0);
  const actualBooks=await page.evaluate(()=>shopProducts.filter(p=>p.category==='book').map(p=>({id:p.id,preview:p.book.previewPath,cover:p.book.coverUrl,price:p.priceToman,ref:p.referencePriceToman||p.basePriceToman,base:p.basePriceToman,market:p.referencePriceToman}))); 
  for(const book of actualBooks){const card=page.locator('#shopGrid article[data-product="'+book.id+'"]');assert.equal(await card.count(),1);if(book.cover)assert.equal(await card.locator('.sale-cover').getAttribute('src'),book.cover);else assert.equal(await card.locator('.sale-cover').count(),0);if(book.preview)assert.equal(await card.locator('a[href="'+book.preview+'"]').count(),1);else assert.equal(await card.locator('a[href^="samples/book-"]').count(),0);assert.equal(await card.locator('a[href^="https://"]').count(),0);assert.ok((await card.locator('.sale-price').innerText()).includes(book.ref>book.price?'السعر بعد الخصم':'سعر نویسا'));if(book.ref>book.price){assert.equal(await card.locator('.old-price').evaluate(e=>getComputedStyle(e).textDecorationColor),'rgb(198, 40, 40)');if(book.base&&!book.market)assert.ok((await card.locator('.reference-price').innerText()).includes('السعر الأساسي لدى نویسا'));}for(const file of [book.preview,book.cover].filter(Boolean))assert.equal((await page.request.get(origin+'/'+file)).status(),200);}
  await page.evaluate(()=>{setLang('fa');showSaleBooks()});
  if(counts.books){assert.ok(/قیمت ویژه نویسا|قیمت با تخفیف/.test(await page.locator('#shopGrid .sale-price').first().innerText()));await page.locator('#shopGrid article button').first().click();assert.equal(await page.locator('#view-order').isVisible(),true);await page.evaluate(()=>showView('shop'));}
  await page.evaluate(()=>showAllShop());
  await page.locator('#shopCategory').selectOption('all');
  await page.locator('#shopSearch').fill('zznoresultzz');
  assert.equal(await page.locator('#shopGrid article').count(),0);
  for(const book of actualBooks){
   await page.goto(origin+'/book-'+book.id+'.html');
   await page.locator('#purchase-links').waitFor({state:'visible'});
   assert.equal(await page.locator('#book-price').innerText(),new Intl.NumberFormat('fa-IR').format(book.price)+' تومان');
   assert.equal(await page.locator('#reference-block').isVisible(),Number.isSafeInteger(book.ref)&&book.ref>book.price);
   if(book.ref>book.price){
    const nf=new Intl.NumberFormat('fa-IR');
    assert.equal(await page.locator('#reference-price').innerText(),nf.format(book.ref)+' تومان');
    assert.equal(await page.locator('#discount-percent').innerText(),nf.format(Math.floor((book.ref-book.price)/book.ref*100))+'٪ تخفیف');
    assert.equal(await page.locator('#reference-label').innerText(),book.market?'قیمت مرجع همان نسخه:':'قیمت پایه نویسا:');
    assert.equal(await page.locator('#base-note, #saving-amount').count(),0,'Removed supplementary price copy must not appear on book detail pages');
   }
   if(book.preview)assert.equal(await page.locator('a[href="'+book.preview+'"]').count(),1);else assert.equal(await page.locator('a[href^="samples/book-"]').count(),0);
   if(book.cover)assert.equal(await page.locator('.cover').getAttribute('src'),book.cover);else assert.equal(await page.locator('img.cover').count(),0);
   const orderUrl=new URL(await page.locator('#order-tg').getAttribute('href'));
   assert.equal(orderUrl.origin+orderUrl.pathname,'https://t.me/Minimal_110');
   assert.ok(orderUrl.searchParams.get('text').includes(book.id));
   assert.ok((await page.locator('#order-message').inputValue()).includes(book.id));
   assert.equal(await page.locator('a[href="https://ble.ir/nevisaresearch"]').count(),1);
   assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),'https://nevisaresearch.ir/book-'+book.id+'.html');
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),'mobile overflow');
  }
  if(actualBooks.length){
   const data=JSON.parse(fs.readFileSync(path.join(root,'data/shop.js'),'utf8').replace(/^window\.NEVISA_SHOP = /,'').replace(/;\s*$/,''));
   const book=data.products.find(p=>p.id===actualBooks[0].id);book.referencePriceToman=book.priceToman*2;
   await page.route('**/data/shop.js',r=>r.fulfill({status:200,contentType:'application/javascript',body:'window.NEVISA_SHOP = '+JSON.stringify(data)+';'}));
   await page.goto(origin+'/book-'+book.id+'.html');await page.locator('#reference-block').waitFor({state:'visible'});
   assert.equal(await page.locator('#discount-percent').innerText(),'۵۰٪ تخفیف');
   assert.equal(await page.locator('#price-label').innerText(),'قیمت با تخفیف');
   assert.equal(await page.locator('#reference-price').evaluate(e=>getComputedStyle(e).textDecorationColor),'rgb(198, 40, 40)');
   await page.unroute('**/data/shop.js');
  }
  if(actualBooks.length){await page.route('**/data/shop.js',r=>r.fulfill({status:200,contentType:'application/javascript',body:'window.NEVISA_SHOP = {"version":1,"products":[]};'}));await page.goto(origin+'/book-'+actualBooks[0].id+'.html');await page.waitForFunction(()=>document.getElementById('book-price').textContent==='نیازمند استعلام');assert.equal(await page.locator('#purchase-links').isVisible(),false);await page.unroute('**/data/shop.js');}
  assert.equal((await page.goto(origin+'/arabic-research-iraq.html')).status(),200);
  assert.equal(await page.locator('html').getAttribute('lang'),'ar');
  assert.equal(await page.locator('html').getAttribute('dir'),'rtl');
  assert.equal(await page.locator('h1').count(),1);
  assert.equal(await page.locator('a[href="https://t.me/Zad_alBahith"]').count(),1);
  assert.equal(await page.locator('a[href="https://t.me/Minimal_110"]').count(),1);
  assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),'https://nevisaresearch.ir/arabic-research-iraq.html');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),'Arabic guide mobile overflow');
  const seo=JSON.parse(fs.readFileSync(path.join(root,'data/library-seo.json'),'utf8'));
  await page.goto(origin+'/library.html');for(const e of seo.entries){assert.ok(await page.locator('a[href="library-'+e.slug+'.html"]').count()>=1);}
  for(const e of seo.entries){const file='library-'+e.slug+'.html';assert.equal((await page.goto(origin+'/'+file)).status(),200);assert.equal(await page.locator('h1').count(),1);assert.equal(await page.locator('html').getAttribute('dir'),'rtl');assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),'https://nevisaresearch.ir/'+file);assert.equal(await page.locator('a[href="library.html#'+e.id+'"]').count(),1);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'SEO mobile overflow '+file);}
  await page.goto(origin+'/library-author-nader-ebrahimi.html');assert.ok(await page.locator('a[href="library-kalagh-ha-nader-ebrahimi.html"]').count()>0);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  console.log('Independent book SEO pages mobile and navigation test passed: '+seo.entries.length+' books plus author hub');
  await page.goto(origin+'/library-author-ali-safaei-haeri.html');
  assert.equal(await page.locator('.author-paths,ol').count(),0);
  assert.ok(new Set(await page.locator('.author-catalog a').evaluateAll(as=>as.map(a=>a.href))).size>=13);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Author page mobile overflow');
  await page.goto(origin+'/');
  await page.locator('#homeFindInput').fill('عین صاد');
  await page.locator('#homeFindGo').click();
  await page.waitForSelector('#view-books.active');
  const items=page.locator('#booksGrid article');
  const authorCount=await page.evaluate(()=>window.NEVISA_CONTENT.books.filter(b=>b.author==='علی صفایی حائری').length);
  assert.ok(authorCount>=13);assert.equal(await items.count(),Math.min(authorCount,24));
  const savedID=await items.first().getAttribute('data-book');
  const savedBook=page.locator('#booksGrid button[data-save-book="'+savedID+'"]');
  await savedBook.click();assert.equal(await savedBook.getAttribute('aria-pressed'),'true');
  await page.reload();await page.locator('#showShelf').click();assert.equal(await items.count(),1);
  await page.evaluate(()=>setLang('ar'));assert.equal(await page.locator('#booksScope').inputValue(),'saved');
  await savedBook.click();assert.equal(await items.count(),0);assert.ok(await page.locator('#booksEmpty').isVisible());
  await page.evaluate(()=>setLang('fa'));await page.goto(origin+'/');await page.locator('#homeNewest').click();
  const latestID=await page.evaluate(()=>[...window.NEVISA_CONTENT.books].sort((a,b)=>+b.link.split('/').pop()-a.link.split('/').pop())[0].id);
  assert.equal(await items.first().getAttribute('data-book'),latestID);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Newest books mobile overflow');
  console.log('Mobile home search, author alias and alphabetical catalog, newest and local reading list in both languages passed');
  // Production uses the course catalog and PHP registration, not the legacy static pilot.
  await page.goto(origin+'/');
  const menu=page.locator('a.course-menu:has(#menu-academy)');
  assert.equal(await menu.getAttribute('href'),'#courses');
  await menu.click();await page.waitForSelector('#view-courses.active');
  assert.ok(await page.locator('#growthStart').isVisible());
  assert.equal(await page.locator('#growthStart').getAttribute('href'),'https://nevisaresearch.ir/academy.php');
  for(const lang of ['fa','ar']){
    await page.evaluate(l=>setLang(l),lang);
    for(const width of [320,390,768,1280]){
      await page.setViewportSize({width,height:844});
      assert.ok(await page.locator('#mind-course-card').isVisible());
      assert.equal(await page.locator('#mindStart').getAttribute('href'),'/paid-academy/');
      assert.ok(await page.locator('#growthStart').isVisible());
      assert.ok(await page.locator('#mindPrice').innerText().then(t=>t.includes(lang==='ar'?'٩٩٬٠٠٠':'۹۹٬۰۰۰')));
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Paid course catalog overflow '+lang+' '+width);
    }
  }
  await page.evaluate(()=>setLang('fa'));await page.setViewportSize({width:390,height:844});
  console.log('Paid course visible from main menu in FA/AR at four widths; free Growth retained');
  // Exercise the existing static pilot locally only; this does not verify PHP registration or access control.
  assert.equal((await page.goto(origin+'/academy.html')).status(),200);
  assert.equal(await page.locator('html').getAttribute('dir'),'rtl');
  assert.equal(await page.locator('form[data-lesson]').count(),JSON.parse(fs.readFileSync(path.join(root,'data/academy-curriculum.json'),'utf8')).lessons.length);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Academy mobile overflow');
  const form=page.locator('form[data-lesson="growth-01"]');
  for(const [i,v] of [1,2,0].entries())await form.locator('input[name="growth-01-'+i+'"][value="'+v+'"]').check();
  await form.locator('button[type=submit]').click();
  assert.equal(await page.locator('#progress').getAttribute('value'),'30');
  await form.locator('button[type=submit]').click();assert.equal(await page.locator('#progress').getAttribute('value'),'30');
  await page.reload();assert.equal(await page.locator('#progress').getAttribute('value'),'30');
  const retry=page.locator('form[data-lesson="growth-01"]');
  for(const [i,v] of [0,0,0].entries())await retry.locator('input[name="growth-01-'+i+'"][value="'+v+'"]').check();
  await retry.locator('button[type=submit]').click();assert.equal(await page.locator('#progress').getAttribute('value'),'30');
  page.once('dialog',d=>d.accept());await page.locator('#clear-progress').click();assert.equal(await page.locator('#progress').getAttribute('value'),'0');
  await page.reload();assert.equal(await page.locator('#progress').getAttribute('value'),'0');
  console.log('Course catalog navigation and static pilot: RTL/mobile, quiz grading, no double counting, best score persistence and reset verified (PHP not exercised)');
  assert.equal(errors.length,0,errors.join('\n'));
  console.log('Chromium mobile smoke passed: six bilingual services, direct manager contact, 14 articles, FA/AR filters, search, modal, bilingual library entries with download routes and search, free/paid shop and order routing');
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e.message);server.close();process.exitCode=1});
