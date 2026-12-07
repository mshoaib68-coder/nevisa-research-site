'use strict';
// A language gate, not a substitute for scholarly/bibliographic review.
const forbidden=/معرفی\s*اولیه|بر\s*(?:اساس|پایه)\s*نام\s*فایل|نام\s*(?:ناقص|فایل)|عنوان\s*فارسی\s*احتمالی|نیازمند\s*(?:مقابله|بررسی|دسته‌بندی)|مؤلف\s*(?:مشخص\s*نشده|در نسخه مشخص نشده)|مبنای\s*معرفی|صفحه\s*عنوان|محتوای\s*اسلایدها\s*هنوز|بخش‌های\s*خوانای\s*(?:متن|نسخه)|تعريف\s*أولي|اسم\s*الملف|المؤلف\s*غير\s*محدد|صفحة\s*العنوان|لم\s*يُراجع|OCR|heuristic-unreviewed/i;
function validateEditorial(b,{newEntry=false}={}){
 if(typeof b.author!=='string'||typeof b.title!=='string'||!b.title.trim())throw Error('Missing title/author field '+b.id);
 if(forbidden.test([b.title,b.author,b.descriptionFa,b.descriptionAr].join(' ')))throw Error('Internal drafting note in public copy '+b.id);
 if(b.editorialStatus==='metadata-only'){
   if(b.descriptionFa!==''||b.descriptionAr!==''||typeof b.basis!=='string'||b.basis.trim().length<15)throw Error('Metadata-only listing requires documented identity and no unsupported descriptions '+b.id);
   return;
 }
 for(const k of ['descriptionFa','descriptionAr'])if(typeof b[k]!=='string'||b[k].trim().length<45||b[k].length>900)throw Error('Missing/substandard '+k+' '+b.id);
 if(newEntry&&(b.editorialStatus!=='evidence-reviewed'||typeof b.basis!=='string'||b.basis.trim().length<15))throw Error('New library introductions require documented evidence and editorial review');
}
module.exports={validateEditorial,forbidden};
