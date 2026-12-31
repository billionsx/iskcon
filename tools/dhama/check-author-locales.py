"""Check the draft catalog structure, never treat it as human review."""
import json
from pathlib import Path
root=Path(__file__).resolve().parents[2]
base=json.loads((root/'apps/web/src/dhama/book/author.json').read_text())
def compare(src,draft):
    if isinstance(src,dict) and set(src)=={'en','ru','hi','bn'}:
        assert isinstance(draft,str) and draft.strip() and all(src.values())
        return 1
    if isinstance(src,list):
        assert len(src)==len(draft)
        return sum(compare(a,b) for a,b in zip(src,draft))
    if isinstance(src,dict):
        assert src.keys()==draft.keys()
        return sum(compare(src[k],draft[k]) for k in src)
    assert src==draft
    return 0
for locale in ('es','pt-BR','fr','zh-Hans','zh-Hant','ja','vi','ko','id','ar'):
    path=root/'docs/i18n/dasa'/(locale+'.json')
    print(locale,compare(base,json.loads(path.read_text(encoding='utf8'))),'draft strings')
