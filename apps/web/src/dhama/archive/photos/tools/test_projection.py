#!/usr/bin/env python3
"""Offline metadata-only projection checks. Input paths must be supplied locally."""
import argparse,copy,json
from pathlib import Path
from project_archive_facts import project,synthetic,CODES,load
p=argparse.ArgumentParser();p.add_argument("--have",type=Path,required=True);p.add_argument("--cut",type=Path,required=True);p.add_argument("--bbt",type=Path,required=True);a=p.parse_args()
h=[r for r in load(a.have) if r.get("key","").upper() in CODES]
c=[r for r in load(a.cut) if r.get("key","").upper() in CODES]
b=load(a.bbt);versions=[]
for gen,rows in [('have',h),('cut2',c)]:
    i,sh=project(h,c,b,gen);m={x['key'].upper():x for x in rows};g=i['archiveFacts'];count=0
    for block in sh:
        for j,r in enumerate(block['archiveFacts']):
            ordinal=block['shard']*i['shardSize']+j;line=m[r['code']]
            profile=g['geometryProfiles'][g['geometryByOrdinal'][ordinal]]
            assert profile==[line['tw'],line['th'],line['fw'],line['fh']]
            claims=g['groups'][r['group']]
            assert claims['date']['value']=='1976' and claims['date']['precision']=='year' and claims['date']['scope']=='series-range'
            assert claims['individual_photographer'] is None and g['availability']==g['permission']=='unverified'
            count+=1
    assert count==418;versions.append(i['version'])
    assert sum(bool(r['master_card']) for s in sh for r in s['archiveFacts'])==35
    assert sum(r['identity_hold'] for s in sh for r in s['archiveFacts'])==1
    print(gen,count,'exact dimension profiles by record',len(g['geometryProfiles']),'distinct')
assert versions[0]!=versions[1]
for mode in ['lineage','missing','duplicate','cut_version','geometry','bbt_node','bbt_filename']:
    hh,cc,bb=copy.deepcopy(h),copy.deepcopy(c),copy.deepcopy(b)
    if mode=='lineage':cc[0]['sha']='1'*40
    elif mode=='missing':cc.pop()
    elif mode=='duplicate':cc.append(cc[0])
    elif mode=='cut_version':cc[0]['cut']=1
    elif mode=='geometry':cc[0]['tw']=cc[0]['fw']+1
    elif mode=='bbt_node':next(x for x in bb['cards'] if x['id'] in CODES)['node']=1
    else:next(x for x in bb['cards'] if x['id'] in CODES)['filename_id']='SP-CT099/999'
    try:project(hh,cc,bb,'cut2')
    except ValueError:pass
    else:raise AssertionError(mode)
i,sh=synthetic();g=i['archiveFacts']['groups']
assert g[0]['group_photographer']['scope']=='series-range' and g[0]['individual_photographer'] is None
assert g[1]['individual_photographer']['scope']=='individual' and g[1]['date']['precision']=='day'
assert g[2]['date'] is None and g[3]['date']['precision']=='month'
print('7 negative cases and 4 synthetic attribution scenarios passed')

