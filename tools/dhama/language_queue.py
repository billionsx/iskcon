"""Build an offline translation queue from a full set of public sitemap files."""
from pathlib import Path
from urllib.parse import urlsplit
import csv,sys,xml.etree.ElementTree as ET

LANGS = ('en','ru','hi','bn','es','pt-BR','fr','zh-Hans','zh-Hant','ja','vi','ko','id','ar')

def local(url):
    p=urlsplit(url)
    if p.scheme!='https' or p.netloc!='mahabhava.com' or p.query or p.fragment:
        raise ValueError('Not a canonical public URL')
    return p.path or '/'

def build(folder):
    matrix={}
    for loc in ET.parse(folder/'sitemap.xml').findall('.//{*}loc'):
        name=local(loc.text).lstrip('/')
        if '/' in name or not name.endswith('.xml'):
            raise ValueError(name)
        for row in ET.parse(folder/name).findall('{*}url'):
            route=local(row.findtext('{*}loc'))
            key,_,rest=route.lstrip('/').partition('/')
            lang=next((l for l in LANGS if key.lower()==l.lower()),'en')
            slug=route if lang=='en' else '/'+rest
            kind='edition' if name.startswith('sitemap-text-') or name=='sitemap-works.xml' else 'page'
            item=matrix.setdefault(slug,(kind,set()))
            item[1].add(lang)
    pending=folder/'pending.txt'
    if pending.exists():
        for path in pending.read_text(encoding='utf8').splitlines():
            if path and path.startswith('/') and not any(x in path for x in ['?', '#', '//','..']):
                matrix.setdefault(path,('pending',set()))
            elif path: raise ValueError('Invalid pending path')
    if not matrix: raise ValueError('Empty sitemap')
    return matrix

if __name__=='__main__':
    m=build(Path(sys.argv[1]))
    with open(sys.argv[2],'w',encoding='utf8',newline='') as f:
        w=csv.writer(f,delimiter='\t',lineterminator='\n')
        w.writerow(['path','check','listed','needed'])
        for path,(kind,listed) in sorted(m.items()):
            w.writerow([path,kind,','.join(l for l in LANGS if l in listed),','.join(l for l in LANGS if l not in listed) or 'none'])
    print(len(m),'paths,',sum(len(x[1]) for x in m.values()),'listed variants')
