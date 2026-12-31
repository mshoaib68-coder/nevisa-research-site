"""Build a reviewable update from public subject lists. No book payloads or private channel state."""
import re,unicodedata,json,sys,collections
from pathlib import Path
from lxml import html
from urllib.parse import quote
root=Path(__file__).resolve().parents[2]
seed=json.loads((root/'.github/scripts/online-sources.json').read_text())['books']
def norm(s):
 s=unicodedata.normalize('NFKC',s).lower().translate(str.maketrans('يىكؤئأإآة','ییکویاااه'))
 return ''.join(x for x in s if x.isalnum())
def clean(s):return re.sub(r'\s+',' ',re.sub(r'[\x00-\x1f\x7f\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]',' ',s)).strip()
def text(a):return clean(a.text_content())
def legal(s):return 2<=len(s)<=210 and not re.search(r'[<>]|https?:|\.pdf|www\.|(?:\.{3}|…)$',s,re.I) and len(norm(s))>=2
cats={'e':{'فقه':'fiqh','اصول_فقه':'usul','قرآنی':'quran','علوم_حدیث':'hadith','اخلاق':'ethics','عقاید':'kalam','علوم_عقلی':'philosophy','ادیان_و_فرق':'religions','سیره':'history','تاریخ_و_جغرافیا':'history','معاجم':'reference','سیاسی':'society'},
 'm':{'علوم_القرآن':'quran','الفقه':'fiqh','علوم_الحديث':'hadith','العقيدة':'kalam','التاریخ_و_السیرة':'history','الرقاق_والآداب_والأذكار':'ethics','الدعوة_وأحوال_المسلمين':'society','الأشخاص':'biography','فهارس_الكتب_والأدلة':'reference'},
 's':{str(i+1):c for i,c in enumerate(('kalam religions quran quran quran hadith hadith hadith hadith hadith usul usul philosophy fiqh fiqh fiqh fiqh fiqh fiqh law law fiqh ethics history history biography biography history').split())}}
cats['s']['37']='reference'
paths={'e':'https://lib.eshia.ir/','m':'https://lib.efatwa.ir/','s':'https://shamela.ws/category/'}
tags={'3':'تفسیر','4':'علوم قرآن','5':'قرائات تجوید','6':'سنت','7':'شرح حدیث','8':'تخریج حدیث','9':'علل حدیث','10':'درایه','11':'اصول فقه','12':'قواعد فقه','13':'منطق','14':'فقه حنفی','15':'فقه مالکی','16':'فقه شافعی','17':'فقه حنبلی','20':'قضا سیاست شرعی','21':'ارث وصیت','22':'فتاوا','24':'سیره نبوی','26':'تراجم طبقات','27':'انساب','28':'سفرنامه'}
law=re.compile('حقوق|قانون|تجار[تی]|معاهدات|قضاء|قضایی|قضائ|مدنی|کیفری|بینالملل|جنایی|تعزیرات|جرایم|جرائم|محاکم|قصاص|التشریع|عقوبات')
def rows(t,site):
 if site=='s':
  for item in t.xpath('//li[@class="book_item"]'):
   n=item.xpath('.//a[@class="book_title"]');a=item.xpath('.//a[@class="book-author"]')
   if n and a:
    yield n[0].get('href','').removeprefix('https://shamela.ws/book/'),text(n[0]),text(a[0])
 else:
  for row in t.xpath('//tr[@class="course"]'):
   a=row.xpath('./td')
   if len(a)<3:continue
   name=a[1].xpath('./a')
   if name:yield name[0].get('href','').removeprefix('/'),text(name[0]),text(a[2])
def collect():
 import argparse
 parser=argparse.ArgumentParser(description='Collect public bibliographic metadata in a separate review directory.')
 parser.add_argument('stage',type=Path)
 parser.add_argument('--refresh',action='store_true',help='Download subject catalog pages into the local cache')
 args=parser.parse_args()
 stage=args.stage.resolve()
 if stage.is_relative_to(root):raise SystemExit('Keep downloaded source lists outside the site')
 stage.mkdir(parents=True,exist_ok=True)
 cache=stage/'raw';cache.mkdir(exist_ok=True)
 import subprocess,time
 grouped={};byid={};extras=collections.defaultdict(list)
 for b in seed:
  grouped[(norm(b['title']),norm(b['author']))]=b['key']

 ids={b['key'] for b in seed};pairs={(norm(b['title']),norm(b['author']))for b in seed}
 books=[];reject=collections.Counter();sources=[]
 for site,subjects in cats.items():
  for k,cat in subjects.items():
   f=cache/(site+'-'+k)
   if args.refresh:
    temp=f.with_suffix('.part')
    subprocess.run(['curl','--proto','=https','--fail','--show-error','--silent','--location','--retry','1','--max-time','60','--max-filesize','12000000','-o',str(temp),paths[site]+quote(k)],check=True)
    temp.replace(f)
    time.sleep(1)
   t=html.fromstring(f.read_text())
   before=len(books)
   for num,title,author in rows(t,site):
    ident=site+num; key=(norm(title),norm(author))
    if not re.fullmatch(r'[1-9]\d{0,8}',num) or not legal(title) or not legal(author) or key[0]==key[1] or key[1] in ['نامشخص','ندارد','نامعلوم','بدون','مجهول','غیرمعروف','ناشناس','غیرمعلوم','بدونمؤلف','متفرقه','بدوننام','غیرمشخص','بدونمولف','بی نام'] or 'مجهول'==key[1][:5] or len(author)>130:
     reject['insufficient']+=1;continue
    if ident in ids:reject['duplicate']+=1;continue
    if key in pairs:
     rootid=grouped[key]
     if rootid[0]!=site and rootid in byid and site not in [i[0] for i in extras[rootid]]:
      extras[rootid].append(ident)
     ids.add(ident);reject['duplicate']+=1;continue
    grouped[key]=ident;byid[ident]=key
    ids.add(ident);pairs.add(key)
    topic=cat
    if site!='s' and re.search(r'اصولالفقه|اصولفقه|اصولالاستنباط',key[0]):topic='usul'
    if cat in ('fiqh','society','law','ethics') and law.search(key[0]):topic='law'
    if cat=='hadith' and re.search('رجال|تراجم|طبقاتالرواه',key[0]):topic='biography'
    if cat=='history' and 'رجال' in key[0]:topic='biography'
    if cat=='fiqh' and 'مقاصدالشریعه' in key[0]:topic='usul'
    tag=(tags.get(k,'') if site=='s' else '')
    if 'تجارتجهانی' in key[0] or 'فقهالمعاملات' in key[0]:tag='فقه معاملات تجارت'
    books.append([ident,topic,title,author,tag])
   sources.append([paths[site]+quote(k),len(books)-before])
   if len(books)==before:raise ValueError(f)
 print('included',len(books),reject,collections.Counter(r[0][0]for r in books),collections.Counter(r[1]for r in books))
 for site in cats:
  pack=[row+[extras[row[0]]]for row in books if row[0][0]==site]
  if len(pack)<4000:raise ValueError('incomplete snapshot')
  data=json.dumps(pack,ensure_ascii=False,separators=(',',':'))+'\n'
  (stage/('catalog-'+site+'.json')).write_text(data)
  print(site,len(data.encode()),'alternate routes',sum(len(row[-1]) for row in pack))
 (stage/'catalog-origins.json').write_text(json.dumps(sources,ensure_ascii=False,indent=2)+'\n')
if __name__=='__main__':collect()
