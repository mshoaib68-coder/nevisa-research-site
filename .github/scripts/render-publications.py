"""Build the topic index, two author pages, article records and sitemap from one catalog."""
import hashlib
import json
import re
import sys
from html import escape as e
from pathlib import Path
from urllib.parse import urlparse

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
BASE = 'https://nevisaresearch.ir/'
INDEX = 'publications.html'
DATA = json.loads((HERE / 'publications.json').read_text(encoding='utf-8'))
CSS = (HERE / 'publications.css').read_text(encoding='utf-8')
JS = (HERE / 'publications.js').read_text(encoding='utf-8')
PEOPLE = {p['name']: p for p in DATA['people']}
NAMES = list(PEOPLE)
LABEL = dict(scholar='Google Scholar',magiran='مگیران',noormags='نورمگز',civilica='سیویلیکا',ensani='پرتال جامع علوم انسانی',orcid='ORCID')
CURATION = json.loads((HERE / 'author-profiles.json').read_text(encoding='utf-8'))
GUIDES = CURATION['profiles']
TOPICS = {int(k):v[0] for k,v in CURATION['topics'].items()}
INDEX_CSS = (HERE / 'research-directory.css').read_text(encoding='utf-8')
INDEX_JS = (HERE / 'research-directory.js').read_text(encoding='utf-8')

def order(a):
    letters='ابپتثجچحخدذرزژسشصضطظعغفقکگلمنوهی'
    s=a['title'].translate(str.maketrans('آأإيىك','اااییک'))
    return a['topic'],[letters.index(c) if c in letters else 40+ord(c) for c in s if c.isalnum()]

ARTICLES = sorted(DATA['articles'],key=order)
RECORD = {a['slug']: a for a in ARTICLES}

def fa(n):
    return str(n).translate(str.maketrans('0123456789','۰۱۲۳۴۵۶۷۸۹'))

def link(href,label,attrs=''):
    return f'<a href="{e(href)}"{attrs}>{e(label)}</a>'

def detail(a):
    return a['slug']+'.html'

def named(name):
    person={'@type':'Person','name':name}
    if name in PEOPLE:
        url=BASE+PEOPLE[name]['file']
        person.update(url=url,**{'@id':url+'#person'})
    return person

def profile(i):
    name=NAMES[i]
    p=PEOPLE[name]
    return {**named(name),'alternateName':p['alternateName'],'jobTitle':p['jobTitle'],
            'description':GUIDES[i]['bio'],'knowsAbout':GUIDES[i]['meta'].split('، '),'sameAs':[u for u in p['profiles'].values() if '/search/' not in u],
            'worksFor':{'@type':'Organization','@id':BASE+'#organization','url':BASE,'name':'نویسا پژوهش'}}

def authors(a):
    parts=[]
    for n in a['authors']:
        if n in PEOPLE:
            parts.append(link(PEOPLE[n]['file'],n,f' data-person="{NAMES.index(n)}"'))
        else:
            parts.append(e(n))
    return '<p class="authors">'+'، '.join(parts)+'</p>'

def item(a,full=False):
    url=BASE+detail(a)
    obj={'@type':'ScholarlyArticle','@id':url+'#article','url':url,'name':a['title'],
         'author':[named(n) for n in a['authors']]}
    if full:
        obj.update(headline=a['title'],inLanguage=a['lang'],about=TOPICS[a['topic']],sameAs=a['links'],
                   isPartOf={'@type':'Periodical','name':a['cite'].split(' — ')[0]})
        for u in a['links']:
            if u.startswith('https://doi.org/'):
                obj['identifier']={'@type':'PropertyValue','propertyID':'DOI','value':u[16:]}
        pages=re.search(r'صص (\d+)–(\d+)',a['cite'])
        number=re.search(r'(?:شمارهٔ |پیاپی )(\d+)',a['cite'])
        volume=re.search(r'دورهٔ (\d+)',a['cite'])
        if number:
            issue={'@type':'PublicationIssue','issueNumber':str(int(number[1])),'isPartOf':obj['isPartOf']}
            if volume:
                issue['isPartOf']={'@type':'PublicationVolume','volumeNumber':str(int(volume[1])),'isPartOf':obj['isPartOf']}
            obj['isPartOf']=issue
        if pages:
            obj.update(pageStart=str(int(pages[1])),pageEnd=str(int(pages[2])))
    return obj

def script(obj,attrs=''):
    text=json.dumps({'@context':'https://schema.org',**obj},ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')
    return f'<script type="application/ld+json"{attrs}>{text}</script>'

def source(u):
    h=urlparse(u).hostname.removeprefix('www.')
    if u.endswith('.pdf'):
        return 'فایل نشریه (PDF)'
    return {'magiran.com':'مگیران','doi.org':'شناسه DOI','noormags.ir':'نورمگز','ensani.ir':'پرتال علوم انسانی',
            'civilica.com':'سیویلیکا','pmkt.ir':'فایل نشریه (PDF)'}.get(h,'وبگاه نشریه')

def sources(a,brief=False):
    def valid(u):
        return source(u) in ('مگیران','شناسه DOI','نورمگز','پرتال علوم انسانی','سیویلیکا','فایل نشریه (PDF)')
    urls=[next(u for u in a['links'] if valid(u))] if brief else a['links']
    return ' '.join(link(u,source(u),' rel="external"') for u in urls)

MARK='<svg width="31" height="31" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M16 27Q9 22 2 24V8Q10 7 16 12Q22 7 30 8V24Q22 22 16 27V12"/><path fill="#bd803c" stroke="none" d="M16 0L20 5 16 9 12 5Z"/></svg>'
SEARCH='<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>'
PETALS=''.join(f'<path transform="rotate({n*30} 160 112)" d="M160 112Q130 83 160 29Q190 83 160 112Z"/>' for n in range(12))
ART=f'''<svg class="art" viewBox="0 0 320 254" aria-hidden="true" fill="none" stroke="currentColor">
<g opacity=".34"><circle cx="160" cy="112" r="106" stroke-dasharray="2 6"/><circle cx="160" cy="112" r="94"/>{PETALS}</g>
<g stroke-width="1.7" stroke-linejoin="round"><path fill="#114359" d="M160 212Q107 189 53 201L64 144Q119 140 160 168Q202 140 256 144L267 201Q213 189 160 212Z"/>
<path fill="#135057" d="M160 207Q126 173 70 189L80 128Q126 124 160 163Q194 124 240 128L250 189Q194 173 160 207V163"/>
<path d="M160 206Q138 170 91 171L98 113Q142 124 160 163Q178 124 222 113L229 171Q182 170 160 206Z" fill="#116061"/>
<path d="M160 206V163M170 159Q186 140 210 133M150 159Q134 140 110 133M173 169Q190 150 213 146M147 169Q130 150 107 146" opacity=".75"/>
<path fill="currentColor" d="M160 64Q164 90 182 96Q164 99 160 128Q156 99 138 96Q156 90 160 64Z"/></g></svg>'''

def layout(file,title,description,schema,body,crumb,extra='',kind='website'):
    url=BASE+file
    index=file==INDEX
    trail=link('/','خانه')+('' if index else link(INDEX,'مقالات'))+f'<span aria-current="page">{e(crumb)}</span>'
    crumbs=[('نویسا پژوهش',BASE)]+([] if index else [('مقالات',BASE+INDEX)])+[(crumb,url)]
    bc={'@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':i+1,'name':n,'item':u} for i,(n,u) in enumerate(crumbs)]}
    ld=script({'name':title,'url':url,'description':description,'inLanguage':'fa','isPartOf':{'@id':BASE+'#site'},**schema},' id="journal-index"' if index else '')
    return f'''<!doctype html>
<html lang="fa" dir="rtl"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(title)}</title>
<meta name="description" content="{e(description)}">
<link rel="canonical" href="{url}">
<meta name="robots" content="index,follow,max-snippet:-1,max-image-preview:large">
<meta property="og:type" content="{kind}"><meta property="og:locale" content="fa_IR"><meta property="og:site_name" content="نویسا پژوهش">
<meta property="og:title" content="{e(title)}"><meta property="og:description" content="{e(description)}"><meta property="og:url" content="{url}">
<meta name="twitter:card" content="summary"><meta name="theme-color" content="#123b50">
{extra}{ld}
{script(bc)}
<style>{CSS if kind=='article' else CSS+INDEX_CSS}</style></head>
<body><a class="skip" href="#main">رفتن به محتوا</a>
<header><div class="wrap bar"><a class="brand" href="/">{MARK} نویسا پژوهش</a><nav class="row" aria-label="بخش‌های سایت"><a href="publications.html">مقالات</a><a href="library.html">گنجینه کتاب</a><a href="academy.html">دوره‌های آموزشی</a><a href="/#about">درباره ما</a></nav></div></header>
<main id="main" class="wrap"><nav class="trail" aria-label="مسیر صفحه">{trail}</nav>
{body}
</main><footer><div class="wrap bar"><a href="/">نویسا پژوهش</a><nav class="row" aria-label="ارتباط با نویسا"><a href="/#contact">ارتباط با ما</a><a href="https://t.me/Minimal_110">تلگرام</a><a href="https://eitaa.com/Minimal_110">ایتا</a><a href="#main">بالای صفحه ↑</a></nav></div></footer>
<script>{JS if kind=='article' else INDEX_JS}</script></body></html>
'''

def profiles(p):
    return '<div class="profile-links">'+''.join(link(u,LABEL[k],f' data-profile="{k}" rel="external"') for k,u in p['profiles'].items())+'</div>'

def areas(i):
    name=NAMES[i]
    file=PEOPLE[name]['file']
    def entry(t):
        n=sum(a['topic']==t and name in a['authors'] for a in ARTICLES)
        return f'<a class="t{t}" href="{file}#subject-{t}">{TOPICS[t]} <b>{fa(n)}</b></a>'
    return f'<nav class="areas" aria-label="حوزه‌های پژوهش {name}">'+''.join(entry(g['id']) for g in GUIDES[i]['topics'])+'</nav>'

def manager(i,versions):
    name=NAMES[i]
    p=PEOPLE[name]
    count=fa(sum(name in a['authors'] for a in ARTICLES))
    bio=p['jobTitle']+('' if i==0 else ' در علوم قرآن و حدیث')
    return f'''<article class="card manager-card" id="{p['file'][:-5]}"><div class="row spread"><h2>{link(p['file'],name)}</h2>
<a class="jump" href="{versions[p['file']]}">نمایه و {count} مقاله ←</a></div><p id="teamBio{1-i}">{bio}</p><p class="focus-line">{e(GUIDES[i]['bio'])}</p>{areas(i)}{profiles(p)}</article>'''

def guide(who, topic, deferred=False):
    if who is None:
        return ''
    focus=next(g for g in GUIDES[who]['topics'] if g['id']==topic)
    readings=''.join(link(detail(RECORD[k]),RECORD[k]['short']) for k in focus['picks'])
    attrs=f' hidden data-for="{who}"' if deferred else ''
    return f'''<div class="focus"{attrs}><p>{e(focus['lead'])}</p>
    <div class="examples"><strong>نمونهٔ مقاله‌ها</strong>{readings}</div></div>'''

def focus(who,topic):
    if who is not None:
        return guide(who,topic)
    return ''.join(guide(i,topic,True) for i in range(len(NAMES)))

def author_info():
    return ''.join(f'<div class="active-bio" hidden data-for="{i}"><h3>{link(p["file"],name)} · <a href="{p["file"]}">نمایهٔ کامل ←</a></h3><p>{e(GUIDES[i]["bio"])}</p></div>' for i,(name,p) in enumerate(PEOPLE.items()))

def catalog(items,who):
    if who is None:
        options=''.join(f'<option value="{i}">{n}</option>' for i,n in enumerate(NAMES))
    else:
        options=''
    identities=[[p['file'][:-5],name,*p['alternateName']] for name,p in PEOPLE.items()]
    identities[1].extend(['رضا ملازاده','Reza Mollazadeh'])
    aliases=e(json.dumps(identities,ensure_ascii=False))
    share=fa(sum(all(n in a['authors'] for n in NAMES) for a in items))
    buttons=[]
    groups=[]
    sections=list(TOPICS) if who is None else [g['id'] for g in GUIDES[who]['topics']]
    for t in [0,*sections]:
        title=TOPICS.get(t,'همهٔ موضوع‌ها')
        records=[a for a in items if not t or a['topic']==t]
        if not records:
            continue
        buttons.append(f'<button type="button" data-topic="{t or "all"}" aria-pressed="{"false" if t else "true"}">{title} <small>{fa(len(records))}</small></button>')
        if not t:
            continue
        cards=[]
        for a in records:
            anchors=''.join(f'<span class="alias" id="{alias}"></span>' for alias in a.get('aliases',[]))
            more=' '.join(PEOPLE[n]['alternateName'][-1] for n in a['authors'] if n in PEOPLE)
            search=' '.join([a['short'],title,more,*[u for u in a['links'] if 'doi.org/' in u]])
            cards.append(f'''<article id="{a['slug']}" data-publication-type="journal">{anchors}<span class="tag">{e(a['cite'].split(' — ')[0])}</span>
<h3 lang="{a['lang']}" dir="auto">{link(detail(a),a['title'])}</h3>{authors(a)}
<p class="paper-question">{e(a['question'])}</p>
<p class="note-match" hidden><strong>از راهنمای مطالعه</strong> <span>{e(a['reading'])}</span></p>
<p class="meta">{e(a['cite'].split(' — ',1)[1]) if ' — ' in a['cite'] else ''}</p>
<div class="actions"><a class="read" data-search="{e(search)}" href="{detail(a)}" aria-label="جزئیات {e(a['short'])}">مشاهده و استناد ←</a>{sources(a,True)}</div></article>''')
        groups.append(f'<section class="group t{t}" data-topic="{t}" id="subject-{t}"><h2>{title}</h2>{focus(who,t)}<div class="grid">'+''.join(cards)+'</div></section>')
    return f'''<!-- publications:start --><section id="papers" tabindex="-1" data-names="{aliases}" class="catalog" data-owner="{who if who is not None else 'all'}" aria-label="فهرست موضوعی مقالات">
<span id="shared"></span><div class="row spread"><h2>فهرست موضوعی مقالات</h2><output for="paper-q author" aria-live="polite" id="paper-count">{fa(len(items))} مقاله</output></div>
<div class="tools" id="filters" hidden><label class="finder">{SEARCH}<input type="search" id="paper-q" aria-label="جست‌وجو در مقالات" placeholder="نام نویسنده، عنوان یا عبارتی از راهنمای مطالعه"></label>
<select id="author" aria-label="انتخاب نویسنده"><option value="all">{'همه نویسندگان' if who is None else 'همه آثار این نویسنده'}</option>{options}<option value="both">مشترک شعیب و ملازاده ({share})</option></select>
<button type="button" class="clear" id="paper-clear" data-reset>پاک کردن فیلترها</button></div>
<p class="search-note">در عنوان، نام نویسنده، نشریه، پرسش پژوهش و متن راهنمای مطالعه جست‌وجو کنید.</p>
{author_info() if who is None else ''}
<div class="topics subject-tabs" id="topics" role="group" aria-label="موضوع مقاله" hidden>{''.join(buttons)}</div>
<div id="empty" class="empty panel" hidden><h3>مقاله‌ای پیدا نشد</h3><p>عبارت کوتاه‌تری بنویسید یا موضوع دیگری را انتخاب کنید.</p><button class="pill solid" data-reset>نمایش همه مقالات</button></div>
{''.join(groups)}</section><!-- publications:end -->'''

def directory(who,versions=None):
    if who is None:
        items=ARTICLES
        title='مقالات میثم شعیب و رضا ملازاده یامچی | نویسا پژوهش'
        description='جست‌وجوی موضوعی در مقالات میثم شعیب و رضا ملازاده یامچی در تفسیر قرآن، فقه، کلام، حکمرانی و اخلاق، همراه با مشخصات استناد و پیوند نشریه‌ها و نمایه‌های علمی.'
        crumb='مقالات'
        file=INDEX
        top=f'''<div class="hero illustrated">{ART}<div class="eyebrow">پژوهش‌های قرآنی و علوم اسلامی</div><h1>مقالات علمی مدیران نویسا</h1>
<p>برای شناخت زمینه‌های پژوهشی هر نویسنده، نام او را انتخاب کنید یا در همهٔ مقاله‌ها جست‌وجو کنید.</p>
<nav class="bylines" aria-label="معرفی و آثار نویسندگان">{''.join(link(versions[p['file']],n+' · '+fa(sum(n in a['authors'] for a in items))+' مقاله') for n,p in PEOPLE.items())}</nav>
<a class="jump" href="#papers">جست‌وجو در {fa(len(items))} مقاله ↓</a></div><div class="managers">{manager(0,versions)}{manager(1,versions)}</div>'''
        schema={'@type':'CollectionPage','about':[named(n) for n in NAMES]}
    else:
        name=NAMES[who]
        other=NAMES[1-who]
        p=PEOPLE[name]
        items=[a for a in ARTICLES if name in a['authors']]
        file=p['file']
        intro=GUIDES[who]
        title=f'{name} | {fa(len(items))} مقاله در علوم اسلامی | نویسا پژوهش'
        description=f'مقالات {name} ({p["alternateName"][-1]}) در {intro["meta"]}، با پرسش هر پژوهش و پیوند منابع در نویسا پژوهش.'
        crumb=name
        shared=sum(other in a['authors'] for a in items)
        top=f'''<div class="hero illustrated researcher">{ART}<div class="eyebrow">پژوهشگر و مدرس دانشگاه · از مدیران نویسا پژوهش</div><div class="row"><h1>{e(name)}</h1><span class="latin" lang="en" dir="ltr">{e(p['alternateName'][-1])}</span></div><p>{e(intro['bio'])}</p>
<div class="row"><a class="jump" href="#papers">مرور {fa(len(items))} مقاله در نویسا ↓</a><a class="joint" href="#shared">{fa(shared)} مقالهٔ مشترک با {other}</a></div>
{profiles(p)}</div>'''
        schema={'@type':'ProfilePage','mainEntity':profile(who)}
    if who is not None:
        items=sorted(items,key=lambda a:next(i for i,g in enumerate(GUIDES[who]['topics']) if g['id']==a['topic']))
    listing={'@type':'ItemList','numberOfItems':len(items),'itemListElement':[{'@type':'ListItem','position':i+1,'item':item(a)} for i,a in enumerate(items)]}
    schema['mainEntity' if who is None else 'hasPart']=listing if who is None else {'@type':'CollectionPage','url':BASE+file+'#papers','mainEntity':listing}
    bottom='' if who is None else '<nav class="actions end-nav" aria-label="دیگر مقاله‌ها">'+link(INDEX,'همهٔ مقالات نویسا')+link(PEOPLE[other]['file'],'مقالات '+other)+'</nav>'
    return file,layout(file,title,description,schema,top+catalog(items,who)+bottom,crumb,kind='website' if who is None else 'profile')

CATALOG=json.loads((HERE/'online-sources.json').read_text(encoding='utf-8'))
BOOKS={b['key']:b for b in CATALOG['books']}
CONNECTIONS=json.loads((HERE/'article-resources.json').read_text(encoding='utf-8'))
GUIDE_LINKS=json.loads((HERE/'subject-guides.json').read_text(encoding='utf-8'))
def related_books(a):
    # Suggestions for independent comparison, separate from journal citations.
    books=[BOOKS[k] for k in CONNECTIONS[a['slug']]]
    rows=''.join('<p>'+link('library.html#read-'+b['key'],b['title'])+'<br><small class="sub">'+e(b['author'])+'</small></p>' for b in books)
    fields=[k for k,g in GUIDE_LINKS.items() if a['slug'] in g['papers']] or [books[0]['subject']]
    routes=''.join(link('sources-'+k+'.html','راهنمای منابع '+CATALOG['categories'][k][0]+' ←') for k in fields)
    return f'<section class="actions related-books"><h2>پیشنهاد برای مطالعهٔ بیشتر</h2>{rows}{routes}</section>'

def article(a):
    name=' و '.join(n for n in NAMES if n in a['authors'])
    title=a['short']+' | '+name+' | نویسا پژوهش'
    desc=a['question']+' مقالهٔ '+'، '.join(a['authors'])+' در '+a['cite'].split(' — ')[0]+'.'
    if len(desc)>165:
        desc=a['question']+' پژوهش '+name+'.'
    journal,_,info=a['cite'].partition(' — ')
    doi=next((u for u in a['links'] if 'doi.org/' in u),'')
    identifier=link(doi,doi[16:],' dir="ltr" class="doi"') if doi else ''
    caption=a['title'] if a['lang']=='en' else '«'+a['title']+'»'
    citation='، '.join(a['authors'])+'. '+caption+'. '+journal+('، '+info if info else '')+'.'
    if doi:
        citation+=' '+doi
    similar=''.join(f'''<a href="{slug}.html" class="t{RECORD[slug]['topic']}"><span class="tag">{TOPICS[RECORD[slug]['topic']]}</span><bdi lang="{RECORD[slug]['lang']}">{e(RECORD[slug]['title'])}</bdi></a>''' for slug in a['related'])
    body=f'''<article class="paper t{a['topic']}"><div class="hero"><div class="eyebrow">{TOPICS[a['topic']]}</div>
<h1><bdi lang="{a['lang']}">{e(a['title'])}</bdi></h1>{authors(a)}</div>
<div class="details"><div><section class="panel"><h2>پرسش پژوهش</h2><p class="question">{e(a['question'])}</p></section>
<section class="panel reading"><h2>راهنمای مطالعه</h2><p>{e(a['reading'])}</p></section>
<section class="panel"><h2>استناد به مقاله</h2><p class="citation" id="citation">{e(citation)}</p><div class="actions"><button id="copy" class="pill solid" hidden>کپی استناد</button><output id="notice" aria-live="polite"></output></div></section></div>
<aside class="panel"><h2>نشریه و منابع</h2><p><bdi>{e(journal)}</bdi></p><p class="sub">{e(info)}</p><div class="actions">{sources(a)}</div>{identifier}
<div class="actions">{link(INDEX+'#'+a['slug'],'جایگاه مقاله در فهرست ←')}</div>{related_books(a)}</aside></div></article>
<h2 class="more">برای مطالعه در همین زمینه</h2><div class="further">{similar}</div>'''
    schema={'@type':'WebPage','mainEntity':item(a,True),'relatedLink':[BASE+k+'.html' for k in a['related']]}
    return layout(detail(a),title,desc,schema,body,a['short'],kind='article')

def sitemap():
    xml=(ROOT/'sitemap.xml').read_text(encoding='utf-8')
    xml=re.sub(r'  <url><loc>https://nevisaresearch\.ir/paper-[a-z0-9-]+\.html</loc><lastmod>[^<]+</lastmod></url>\n','',xml)
    for file in [INDEX]+[p['file'] for p in PEOPLE.values()]:
        prefix=f'<loc>{BASE}{file}</loc><lastmod>'
        if xml.count(prefix)!=1:
            raise ValueError('Missing sitemap record for '+file)
        xml=re.sub(re.escape(prefix)+'[^<]+',prefix+max(DATA['updated'],CURATION['updated']),xml)
    start=xml.index('  <url><loc>'+BASE+'library-')
    rows=''.join(f'  <url><loc>{BASE}{detail(a)}</loc><lastmod>{max(a.get("updated",DATA["updated"]),CURATION["updated"])}</lastmod></url>\n' for a in ARTICLES)
    return xml[:start]+rows+xml[start:]

def main():
    if RECORD.keys()!=CONNECTIONS.keys():
        raise ValueError('Review related books for each article')
    ids=set()
    urls=set()
    titles=set()
    notes=set()
    for a in ARTICLES:
        for uid in [a['slug']]+a.get('aliases',[]):
            if not re.fullmatch('paper-[a-z0-9-]+',uid) or uid in ids:
                raise ValueError('Invalid or repeated article ID '+uid)
            ids.add(uid)
        if not set(a['authors']).intersection(PEOPLE) or not a['cite'] or a['short'] in titles:
            raise ValueError('Invalid metadata '+a['slug'])
        titles.add(a['short'])
        if len(a['reading'])<65 or a['reading'] in notes:
            raise ValueError('Missing or duplicated reading note '+a['slug'])
        notes.add(a['reading'])
        if not a['links'] or set(a['links']) & urls or not all(u.startswith('https://') for u in a['links']):
            raise ValueError('Missing, duplicate or non-HTTPS source '+a['slug'])
        urls.update(a['links'])
        if len(set(a['related']))!=2 or a['slug'] in a['related'] or not set(a['related'])<=RECORD.keys():
            raise ValueError('Invalid reading path '+a['slug'])
    for i,p in enumerate(GUIDES):
        if p['file']!=PEOPLE[NAMES[i]]['file'] or sorted(g['id'] for g in p['topics'])!=sorted(TOPICS):
            raise ValueError('Profile or research areas mismatch')
        seen=set()
        for section in p['topics']:
            if len(section['picks'])<2:
                raise ValueError('Add more than one example per area')
            for key in section['picks']:
                row=RECORD[key]
                if key in seen or row['topic']!=section['id'] or NAMES[i] not in row['authors']:
                    raise ValueError('Wrong author, topic or duplicate example '+key)
                seen.add(key)
    result=dict(directory(i) for i in (0,1))
    versions={file:file+'?v='+hashlib.sha256(body.encode()).hexdigest()[:12] for file,body in result.items()}
    result[INDEX]=directory(None,versions)[1]
    result.update({detail(a):article(a) for a in ARTICLES})
    result['sitemap.xml']=sitemap()
    for file,content in result.items():
        path=ROOT/file
        if '--check' in sys.argv:
            if not path.exists() or path.read_bytes()!=content.encode():
                raise ValueError('Regenerate '+file)
        else:
            path.write_text(content,encoding='utf-8')
    if {p.name for p in ROOT.glob('paper-*.html')}!={detail(a) for a in ARTICLES}:
        raise ValueError('Article files disagree with catalog')
    print('Publications:',len(ARTICLES),'articles,',len(ids)-len(ARTICLES),'legacy anchors, two author pages')
if __name__=='__main__':
    main()
