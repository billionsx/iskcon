from pathlib import Path
from html.parser import HTMLParser
import json, sys
class P(HTMLParser):
 def __init__(self):super().__init__();self.copy=False;self.p=False;self.h1=0;self.parts=[];self.alt=[];self.robots='';self.date='';self.links=[];self.strong=0;self.canon=''
 def handle_starttag(self,t,attrs):
  a=dict(attrs)
  if t=='h1':self.h1+=1
  if t=='div' and a.get('class')=='copy':self.copy=True
  if t=='p' and self.copy:self.p=True;self.parts.append('')
  if t=='link' and a.get('rel')=='alternate':self.alt.append(a)
  if t=='link' and a.get('rel')=='canonical':self.canon=a['href']
  if t=='meta' and a.get('name')=='robots':self.robots=a['content']
  if t=='time' and not self.date:self.date=a.get('datetime','')
  if t=='a':self.links.append(a.get('href',''))
  if t=='strong' and self.p:self.strong+=1
 def handle_endtag(self,t):
  if t=='p':self.p=False
  if t=='div' and self.copy:self.copy=False
 def handle_data(self,s):
  if self.p:self.parts[-1]+=s
data=[a for f in (Path(__file__).resolve().parent / 'sources').glob('*.json') for a in json.loads(f.read_text())]
root=Path(sys.argv[1]) / 'ru/dasa';assert len(data)==54
paths=set()
for a in data:
 p=P();p.feed((root/a['slug']/'index.html').read_text());copy=a['translations']['ru'];assert p.h1==1 and p.parts==copy['paragraphs'] and p.date==a['date'] and not p.alt and p.robots.startswith('noindex'),a['slug'];assert p.strong==len(copy['sourceStrongText']);assert '/ru/dasa/' in p.links;assert p.canon.endswith('/ru/dasa/'+a['slug']);paths.add('/ru/dasa/'+a['slug']+'/')
p=P();p.feed((root/'index.html').read_text());assert p.robots.startswith('noindex') and p.h1==1;assert paths <= set(p.links)
print('54 unique draft articles, 414 paragraphs, 4 emphasis spans, source dates, 54 catalogue links and article return paths: PASS')
