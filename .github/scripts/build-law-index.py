"""Build a local concordance from four reviewed Persian statute pages.
Usage: python3 build-law-index.py CIVIL CIVIL_PROCEDURE CRIMINAL_PROCEDURE PENAL
Files are local HTML snapshots of the four 'specific' x1..x4 URLs in online-sources.json.
Only numbered opening paragraphs are indexed. Exclude grouped notices, footnotes
and editorial remarks. Do not infer a missing number or present a rule as in force.
"""
from collections import defaultdict
from html import unescape
import json
from pathlib import Path
import re
import sys
import unicodedata
from urllib.parse import quote,unquote

HERE=Path(__file__).resolve().parent
SOURCES=json.loads((HERE/'online-sources.json').read_text(encoding='utf-8'))['specific']
LINES=re.compile(r'<(p|h[1-6])\b[^>]*>((?:(?!<(?:p|h[1-6])\b).)*?)</(?:p|h[1-6])\s*>',re.S|re.I)
PREFIX=re.compile(r'^ماده\s*(\d+)\s*(مکرر)?\s*(?:\(.+?\))?\s*[-–ـ—:]\s*')
TITLES=['قانون مدنی','آیین دادرسی مدنی','آیین دادرسی کیفری','مجازات اسلامی']
def plain(s):
    return ' '.join(unescape(re.sub('<[^>]*>',' ',s)).replace('\u200f','').replace('\u200c',' ').replace('\u200e','').split())

def terms(s):
    n=unicodedata.normalize('NFKC',s).translate(str.maketrans('يىكأإآةؤئٱ','ییکاااهویا'))
    n=re.sub(r'[\u064b-\u065f\u0670\u0640]','',n)
    return sorted(set(re.findall(r'[آ-غف-یپچژگک]{2,}',n)))
    
def index(key,path):
    raw=Path(path).read_text(encoding='utf-8')
    if TITLES[int(key[1])-1] not in plain(re.search(r'<title>(.*?)</title>',raw,re.S).group(1)):
        raise ValueError("Source title mismatch: "+key)
    tokens=defaultdict(list)
    numbers=[]
    headings=['']
    seen=set()
    sections=[]
    current=''
    for block in LINES.finditer(raw):
        text=plain(block[2])
        section=re.search(r'class="ez-toc-section" id="([^"]*)"',block[2])
        if section:
            current=unquote(section[1]) if not text.startswith('مستندات مرتبط') else ''
            if current and (quote(current,safe='')!=section[1] or raw.count('id="'+section[1]+'"')!=1):
                raise ValueError('Ambiguous source anchor')
            continue
        m=PREFIX.match(text)
        if not m or block[1]!='p':
            continue
        label=str(int(m[1]))+('r' if m[2] else '')
        if label in seen or (numbers and int(m[1])<int(numbers[-1].rstrip('r'))):
            raise ValueError('Check source numbering: '+key+' '+label)
        content=re.sub(r'\[[^\]]*\]',' ',text[m.end():])
        words=terms(content)
        if current not in headings:
            headings.append(current)
        for w in words:
            tokens[w].append(len(numbers))
        sections.append(headings.index(current))
        numbers.append(label)
        seen.add(label)
    print(key,len(numbers),len(tokens),len(headings)-1)
    return dict(url=SOURCES[key],labels=numbers,sections=sections,anchors=headings,terms=tokens)

if __name__=='__main__':
    if len(sys.argv)!=5:
        sys.exit(__doc__)
    result={'x'+str(i):index('x'+str(i),path) for i,path in enumerate(sys.argv[1:],1)}
    (HERE.parents[1]/'data/law-index.json').write_text(json.dumps(result,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')
