"""Convertit l'export WordPress en contenu propre (un JSON par page)."""
import json,sys,os,re,html as H
from bs4 import BeautifulSoup, Comment, NavigableString
src,out=sys.argv[1],sys.argv[2]
d=json.load(open(src))
KEEP={'p','h2','h3','h4','ul','ol','li','strong','em','b','i','a','br','table','thead','tbody','tr','td','th','blockquote','hr','figure','figcaption'}
def clean(node):
    for t in node.find_all(['script','style','noscript','svg','form','template','button','input','select','textarea','img','iframe']): t.decompose()
    for c in node.find_all(string=lambda x:isinstance(x,Comment)): c.extract()
    for j in node.select('#jp-post-flair, .sharedaddy, .jp-relatedposts, [id^=like-post-wrapper]'): j.decompose()
    for t in list(node.find_all(True)):
        if t.name not in KEEP: t.unwrap(); continue
        href=t.get('href') if t.name=='a' else None
        t.attrs={}
        if href is not None:
            href=re.sub(r'^https?://(www\.)?seyder-partners\.com','',href) or '/'
            if href=='/contact': href='/contact/'
            t['href']=href
    s=node.decode_contents()
    s=s.replace('contact@seyderpartners.com','contact@seyder-partners.com')
    s=re.sub(r'<(p|h2|h3|h4|li)>\s*</\1>','',s)
    s=re.sub(r'\n\s*\n+','\n',s).strip()
    return s
for u,h in d.items():
    s=BeautifulSoup(h,'html.parser')
    path=u.replace('https://seyder-partners.com','') or '/'
    if not path.endswith('/'): path+='/'
    title=(s.title.string or '').strip()
    md=s.find('meta',attrs={'name':'description'}); desc=md['content'].strip() if md else ''
    pub=s.find('meta',attrs={'property':'article:published_time'})
    mod=s.find('meta',attrs={'property':'article:modified_time'})
    m=s.find('main')
    rec={'url':path,'title':title,'desc':desc,'published':pub['content'] if pub else None,'modified':mod['content'] if mod else None}
    h1=m.find('h1'); rec['h1']=h1.get_text(' ',strip=True) if h1 else None
    if h1:
        prev=h1.find_previous_sibling()
        if prev is not None and prev.name=='p' and len(prev.get_text())<40: rec['kicker']=prev.get_text(strip=True); prev.decompose()
        h1.decompose()
    rec['html']=clean(m)
    slug=path.strip('/').replace('/','_') or 'home'
    json.dump(rec,open(f'{out}/{slug}.json','w'),ensure_ascii=False,indent=1)
print(len(d))
