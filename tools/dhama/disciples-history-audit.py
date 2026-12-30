#!/usr/bin/env python3
"""Research registry validation: read only the two source lists and the draft.
The legacy rows are deliberately not promoted to verified biographical facts.
Usage: python3 tools/dhama/disciples-history-audit.py [repo-root] [registry]
"""
import json, sys, datetime, collections, re, hashlib
from pathlib import Path
from urllib.parse import urlsplit
ROOT=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).resolve().parents[2]
folder=ROOT/'docs/dhama/disciples-history'
REG=Path(sys.argv[2]) if len(sys.argv)>2 else folder/'pilot.json'
read=lambda p: json.loads(Path(p).read_text(encoding='utf-8'))
def date_ok(obj):
    v,p=obj.get('value'),obj.get('precision')
    if p in ('unknown','conflict'): return v is None
    if not isinstance(v,str):return False
    try:
        if p=='day':return bool(re.fullmatch(r'\d{4}-\d{2}-\d{2}',v)) and datetime.date.fromisoformat(v) is not None
        if p=='month':return bool(re.fullmatch(r'\d{4}-\d{2}',v)) and 1<=int(v[5:])<=12 and 1<=int(v[:4])<=9999
        if p=='year':return bool(re.fullmatch(r'\d{4}',v)) and 1<=int(v)<=9999
        if p=='range':return bool(re.fullmatch(r'\d{4}(-\d{2}(-\d{2})?)?',v)) and isinstance(obj.get('end'),str) and obj['end']>=v
    except ValueError:return False
    return False
def main():
    sp=read(ROOT/'apps/web/src/dhama/disciples/disciples.json')
    bst=read(ROOT/'apps/web/src/dhama/persons/content/bhaktisiddhanta/disciples.json')
    d=read(REG);errors=[]
    try:
        import jsonschema
        schema=read(REG.parent/'schema.json') if (REG.parent/'schema.json').exists() else read(folder/'schema.json')
        jsonschema.Draft202012Validator(schema,format_checker=jsonschema.FormatChecker()).validate(d)
    except ImportError:pass
    except Exception as exc: errors.append('JSON schema: '+str(exc).splitlines()[0])
    people=sp['people']; rows=bst['dated']+bst['rest']; refs=d.get('sources',{})
    def need(test,msg):
        if not test:errors.append(msg)
    def linked(keys,msg):
        need(bool(keys) and all(k in refs for k in keys),msg+' — источник отсутствует')
    for k,s in refs.items():need(urlsplit(s['url']).scheme=='https' and bool(urlsplit(s['url']).netloc),k+' — URL')
    indexfile=REG.parent/'anchors.json'
    need(indexfile.exists(),'нет карты постоянных якорей')
    index=read(indexfile) if indexfile.exists() else {'sp':{},'bst':{}}
    def anchor_key(x):
        return hashlib.sha256(json.dumps([x[0],x[3],x[4],x[5].get('l')],ensure_ascii=False,separators=(',',':')).encode()).hexdigest()[:24]
    spkeys={anchor_key(x) for x in people}; bstkeys={x['id'] for x in rows}
    need(len(spkeys)==len(people),'в исходном списке неоднозначные якоря')
    need(spkeys==set(index['sp']),'постоянные якоря SP не покрывают исходный список')
    need(bstkeys==set(index['bst']),'постоянные якоря BST не покрывают исходный список')
    assigned=list(index['sp'].values())+list(index['bst'].values())
    need(len(assigned)==len(set(assigned)),'повтор постоянного ID')
    ids=set();event_ids=set();anchors=set()
    for p in d.get('people',[]):
        pid=p['id'];need(pid not in ids,pid+' — повтор ID');ids.add(pid)
        a=p['roster']
        if a['kind']=='bst':
            matched=[x for x in rows if x['id']==a['existingId']]
            need(p['teacher']=='bhaktisiddhanta',pid+' — не тот учитель')
        else:
            matched=[x for x in people if x[0]==a['spiritualName'] and x[3]==a['date'] and x[4]==a['placeIndex']
                and (not a.get('letterDate') or x[5].get('l')==a['letterDate'])
                and (not a.get('secondLetterDate') or ((x[5].get('s2') or ['',''])[0]==a['secondLetterDate'] and (x[5].get('s2') or ['',''])[1]=='l'))
                and (not a.get('sannyasaName') or (x[5].get('s3') or ['','',''])[2]==a['sannyasaName'])]
            need(p['teacher']=='srila-prabhupada',pid+' — не тот учитель')
        need(len(matched)==1,pid+' — якорь прежнего списка неоднозначен')
        if len(matched)==1:
            got=index['bst'].get(a['existingId']) if a['kind']=='bst' else index['sp'].get(anchor_key(matched[0]))
            need(got==pid,pid+' — постоянный ID не совпадает с картой')
        anchor=json.dumps(a,sort_keys=True,ensure_ascii=False)
        need(anchor not in anchors,pid+' — один якорь занят дважды');anchors.add(anchor)
        profile=p['profile']
        for e in p['events']:
            eid=e['id'];need(eid not in event_ids,eid+' — повтор события');event_ids.add(eid)
            linked(e['sources'],eid)
            dt=e['date'];need(date_ok(dt),eid+' — дата/точность не совпадают')
            if dt['precision']=='conflict':
                need(e['status']=='conflicting' and len(e.get('dateClaims',[]))>=2,eid+' — разногласие требует двух показаний')
            if e['type']=='letter-acceptance':
                need(dt['role']=='letter_written' and e.get('method') in ('correspondence','representative'),eid+' — нельзя назвать дату письма датой обряда')
                need(e.get('initiationStage') in ('first','second','third','unspecified'),eid+' — стадия письма')
                if e.get('method')=='representative':need(bool(e.get('authorizedRepresentative')) and e.get('methodStatus')=='authorized-not-confirmed-performed',eid+' — порученный обряд не равен проведённому')
                need(not any(x['role']=='ceremony' for x in e.get('places',[])),eid+' — место обряда не подтверждено одним письмом')
            if e['type'].startswith('initiation-') or e['type']=='sannyasa-received':
                need(bool(e.get('guru')) and bool(e.get('method')),eid+' — учитель/способ должны быть явно указаны или неизвестны')
                need(dt['role']!='letter_written',eid+' — письмо не обряд')
            if e['type']=='sannyasa-left':
                need(len(e['sources'])>=2 or any(refs.get(k,{}).get('kind') in ('primary_document','first_person_recollection') for k in e['sources']),eid+' — требуется прямое свидетельство или два источника')
            for c in e.get('dateClaims',[]):linked(c['sources'],eid+' — альтернативная дата')
            if d.get('stage')=='reviewed-public':
                need(set(e['summary'])=={'en','ru','hi','bn'},eid+' — нет всех четырёх языков')
                need(e['status']!='unverified',eid+' — нельзя публиковать догадку')
        if d.get('stage')=='research-not-public':need(profile['status'] not in ('ready','published'),pid+' — черновой профиль не публиковать')
    for x in d.get('unresolved',[]): linked(x['sources'],x['id']);need(x['id'] not in ids,x['id']+' — неоднозначный источник уже привязан')
    a=collections.Counter(len(x[3] or '') for x in people)
    print('Prabhupāda roster:',len(people),'day',a[10],'month',a[7],'year',a[4],'undated',a[0])
    print('Legacy fields: letters',sum(bool(x[5].get('l')) for x in people),'second',sum(bool(x[5].get('s2')) for x in people),'sannyāsa',sum(bool(x[5].get('s3')) for x in people),'known place',sum(x[4]>=0 for x in people))
    print('Bhaktisiddhānta roster:',len(rows),'dated',len(bst['dated']),'undated',len(bst['rest']),'source abbreviations',len(bst['sources']))
    print('Stable legacy record anchors:',len(assigned))
    print('Research pilot:',len(ids),'identified people;',len(event_ids),'events;',len(refs),'sources;',len(d.get('unresolved',[])),'unresolved identity')
    for e in errors:print('ERROR:',e)
    return 1 if errors else 0
if __name__=='__main__':raise SystemExit(main())
