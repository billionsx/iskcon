import json,re,os
R='/home/claude/iskcon/apps/web/src/dhama/'
u=json.load(open('/tmp/y/used.json')); en=json.load(open(R+'en.json'))
mh=json.load(open(R+'menu/words.hi.json')); mm=json.load(open(R+'menu/words.more.json'))['es']
B={'B1':['','what-is-mahabhava','code','about'],'B2':['now','lineage'],'B3':['movement'],'B4':['history'],'B5':['companions'],'B6':['goloka','everyone']}
ENG=set('''the a an of and to in on for from with by is are at his her he she it lord text chapter disciple disciples guests companions close open menu read next previous back years year day days months month play pause video photo photos book books path way train bus plane car ship love god bliss world tree home holy names name personalities signs wave waves ocean oceans story spiritual master acharya author who what where why how one all more less learn show century viewer kingdom creeper seed sun moon earth universe universes coverings river abode causal founded unprecedented blessings divine senior meeting impossible upper lower planets middle hell worlds supreme singer king emperor teacher teachers great first second third fourth fifth history chapters original article overture lecture letter founder beloved prayer song pure devotee devotees golden age four six five ten forest hills temple temples followers parts continue download groups favorites notes watch deities russia bombay calcutta delhi cochin gibraltar boston favorite note sampradāyas sage sages brother brothers sister wife mother father son daughter servant service visits photograph credit museum street park city new york london west east north south india america trip journeys journey flight airport about our your their this that these those not no yes or as if when then there here gift morning evening night today now before after between through under over into out up down water fire air sky ego false total energy bird birds land lands lotus dawn light life soul souls body heart eyes tears hand feet face mercy peace victory glory truth absolute eternal personality godhead incarnation incarnations energies expansions source sources verse verses canto letters lectures diary conversation purport introduction preface edited foreword'''.split())
def name_only(s):
    if re.search(r'[“”.!?,;:|\d]',s.replace('H.H.','').replace('H.G.','')) : return False
    w=[x for x in re.split(r'[\s\n\-]+',s) if x]
    if any(x.lower().strip('’()') in ENG for x in w): return False
    return all(x[0].isupper() or x in('dāsa','H.H.','H.G.') or re.search('[āīūṛṣṇṅñṭḍśḥṁṃ]',x) or x in('...','sneha','rāga','prema') for x in w)
idx=[];n=0;out={}
for b,ps in B.items():
    L=[]
    for p in ps:
        for k,c in u[p]:
            n+=1; e=en.get(k,k); L.append((n,k,c,e))
    out[b]=L
M=[(i+9001,k,'menu',k) for i,k in enumerate(k for k in mh if k not in mm)]
out['M']=M
json.dump({b:[[n,k,c,e] for n,k,c,e in L] for b,L in out.items()},open('/tmp/y/index.json','w'),ensure_ascii=False)
os.makedirs('/tmp/y/src/latin',exist_ok=True);os.makedirs('/tmp/y/src/native',exist_ok=True)
MON='January February March April May June July August September October November December'.split()
nm=[]
for b,L in out.items():
    fl=open(f'/tmp/y/src/latin/{b}.tsv','w');fn=open(f'/tmp/y/src/native/{b}.tsv','w');w=0;wl=0
    for n,k,c,e in L:
        if c=='menu' and e in MON: continue
        row=f"{n}\t{c if c!='code' else '-'}\t{e}".replace('\n','⏎')+'\n'
        if c=='code' or True:
            pass
        fn.write(row);w+=len(e.split())
        if name_only(e): nm.append(e)
        else: fl.write(row);wl+=len(e.split())
    print(b,len(L),w,wl)
open('/tmp/y/names.txt','w').write('\n'.join(x.replace('\n','⏎') for x in nm))
print(len(nm))
