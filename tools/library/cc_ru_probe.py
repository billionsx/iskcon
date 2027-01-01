"""Без сетевых запросов и записи: только числа, номера и первые два знака полей."""
import argparse
import gzip
import json
import re
from collections import Counter

JOIN = re.compile(r'[.:;!?…,](?=[^\W\d_])')
LABEL = re.compile(r'Бенгальский|Деванагари|Санскрит', re.I)
ID = re.compile(r'cc\.(adi|madhya|antya)\.\d+\.\d+(?:-\d+)?')
SPOT = {'cc.adi.17.117', 'cc.adi.17.335-336', 'cc.madhya.14.157', 'cc.antya.20.157'}


def probe(data, part, edition):
    totals = Counter()
    signs = Counter()
    labels = Counter()
    for d in data['divisions']:
        if re.fullmatch(rf'cc\.{part}\.\d+', d['id']):
            title = d.get('title')
            try:
                val = json.loads(title) if isinstance(title, str) else title
            except ValueError:
                val = None
            totals['title_json_ru' if isinstance(val, dict) and val.get('ru') else 'other_title'] += 1
    for v in data['verses']:
        key = v['id']
        if not ID.fullmatch(key) or not key.startswith(f'cc.{part}.'):
            continue
        totals['rows'] += 1
        texts = [t for t in v['texts'] if t['edition_id'] == edition]
        if len(texts) != 1:
            raise ValueError(key)
        t = texts[0]
        u, d, s = (v.get(k) or '' for k in ('uvaca', 'devanagari', 'translit'))
        p = t.get('purport') or ''
        for field, value in [('uvaca', u), ('devanagari', d), ('translit', s),
                             ('translation', t['translation']), ('purport', p),
                             ('tokens', json.dumps(v['tokens'], ensure_ascii=False))]:
            for match in LABEL.finditer(value):
                labels[field + ':' + match[0].lower() + (':prefix' if match.start() == 0 else ':inside')] += 1
        if u.strip():
            totals['uvaca'] += 1
            compact = lambda x: ' '.join(x.split())
            print(key, *(f'{k}={len(x)}:{json.dumps(x[:2], ensure_ascii=False)}' for k, x in
                         [('u', u), ('d', d), ('s', s)]),
                  'in_s=', int(compact(u) in compact(s)), 'prefix_s=', int(compact(s).startswith(compact(u))),
                  'lines_s=', len(s.splitlines()))
        if p:
            totals['commentaries'] += 1
            hits = list(JOIN.finditer(p))
            totals['joined_commentaries'] += bool(hits)
            totals['joins'] += len(hits)
            signs.update(m[0] for m in hits)
            totals['single_lf'] += len(re.findall(r'(?<!\n)\n(?!\n)', p.replace('\r\n','\n')))
            totals['double_lf'] += p.replace('\r\n','\n').count('\n\n')
            if key in SPOT:
                print(key, 'comment_chars=', len(p), 'line_lengths=', list(map(len, p.splitlines())),
                      'joins=', [(m.start(), m[0]) for m in hits], 'end_marker=', p.find('КОНЕЦ'))
    print(json.dumps({'part': part, 'totals': totals, 'labels': labels, 'signs': signs},
                     ensure_ascii=False, sort_keys=True))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source')
    parser.add_argument('--part', choices=['adi', 'madhya', 'antya'], default='adi')
    parser.add_argument('--edition', default='cc-ru')
    args = parser.parse_args()
    with gzip.open(args.source, 'rt', encoding='utf8') as f:
        probe(json.load(f), args.part, args.edition)
