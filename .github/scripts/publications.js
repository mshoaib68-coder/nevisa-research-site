'use strict';
(() => {
 const byId = id => document.getElementById(id);
 const copy = byId('copy');
 if (copy) {
   copy.hidden = false;
   copy.onclick = async () => {
     const target = byId('citation');
     try {
       await navigator.clipboard.writeText(target.innerText);
       byId('notice').textContent = 'استناد کپی شد.';
     } catch {
       const range = document.createRange();
       range.selectNodeContents(target);
       getSelection().removeAllRanges();
       getSelection().addRange(range);
       byId('notice').textContent = 'متن انتخاب شد. از گزینهٔ کپی مرورگر استفاده کنید.';
     }
   };
   return;
 }
})();
