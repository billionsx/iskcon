"""Отбор снимков страницы /tovp. Пишет config.json для put.py и photos.json для страницы."""
import json
A=json.load(open('/tmp/listA.json'));B=json.load(open('/tmp/listB.json'))
G=[] # (id, src, when iso, precision, ru, en, crop, group)
def a(i): return A[i]
def b(i): return B[i]
BBTC=(.035,.022,.965,.978)
M7="15 августа 2017"
rows=[
 # 1971–1972, BBT
 ("bbt-model-1",a(128),"1971","year","Первый макет храма в калькуттском храме ИСККОН, 1971 год. Шрила Прабхупада на вьясасане","The first model of the temple in the ISKCON temple of Calcutta, 1971. Śrīla Prabhupāda on the vyāsāsana",None),
 ("bbt-model-2",a(129),"1971","year","Шрила Прабхупада говорит о храме в Маяпуре рядом с первым макетом, 1971 год","Śrīla Prabhupāda speaks beside the first model of the Māyāpur temple, 1971",None),
 ("bbt-model-3",a(130),"1971","year","Огненное жертвоприношение рядом с первым макетом храма, 1971 год","A fire sacrifice beside the first model of the temple, 1971",None),
 ("bbt-stone-1",a(125),"1972-02-29","day","Закладка краеугольного камня, Гаура-пурнима, 29 февраля 1972 года","Laying of the cornerstone, Gaura-pūrṇimā, 29 February 1972",BBTC),
 ("bbt-stone-2",a(123),"1972-02-29","day","Шрила Прабхупада у ямы основания, 29 февраля 1972 года","Śrīla Prabhupāda at the foundation pit, 29 February 1972",BBTC),
 ("bbt-stone-3",a(126),"1972-02-29","day","Шрила Прабхупада с учениками на церемонии закладки, 29 февраля 1972 года","Śrīla Prabhupāda with disciples at the cornerstone ceremony, 29 February 1972",BBTC),
 ("bbt-stone-4",a(127),"1972-02-29","day","Шрила Прабхупада у края ямы основания, 29 февраля 1972 года","Śrīla Prabhupāda at the edge of the foundation pit, 29 February 1972",BBTC),
 ("bbt-stone-5",a(121),"1972-02-29","day","Шрила Прабхупада берётся за лестницу, чтобы спуститься в яму основания","Śrīla Prabhupāda takes hold of the ladder to go down into the foundation pit",BBTC),
 ("bbt-stone-6",a(122),"1972-02-29","day","Шрила Прабхупада спускается в яму основания, 29 февраля 1972 года","Śrīla Prabhupāda goes down into the foundation pit, 29 February 1972",BBTC),
 ("bbt-stone-7",a(124),"1972-02-29","day","Шрила Прабхупада на лестнице, 29 февраля 1972 года","Śrīla Prabhupāda on the ladder, 29 February 1972",BBTC),
 ("bbt-stone-8",a(120),"1972-02-29","day","Шрила Прабхупада в яме основания, 29 февраля 1972 года","Śrīla Prabhupāda inside the foundation pit, 29 February 1972",BBTC),
 # 2012
 ("patna",a(0),"2012-10-24","day","Праздничный павильон Дурга-пуджи в виде храма, Патна, 24 октября 2012 года: до оболочки главного купола остаётся полтора месяца","A Durgā-pūjā pavilion in the form of the temple, Patna, 24 October 2012, six weeks before the first shell panel of the main dome",None),
]
B17=[(18,"Главный купол без плитки, южная сторона","The main dome before the tiles, south side"),(10,"Храм в лесах над гостевыми домами","The temple in scaffolding above the guest houses"),(8,"Главный купол: бетон, два яруса арок и леса","The main dome: concrete, two tiers of arches and scaffolding"),(65,"Лестница лесов на главном куполе","Scaffold stairs on the main dome"),(7,"Купол бокового крыла","The dome of a side wing"),(6,"Каркас калаши на куполе бокового крыла","The frame of the kalaśa on the dome of a side wing"),(28,"Чатри в лесах: плитка уже на кровле","A chatri in scaffolding, its roof already tiled"),(9,"Восточная башня чатри","The eastern chatri tower"),(12,"Фасад и башня чатри в лесах","The façade and a chatri tower in scaffolding"),(11,"Купол и стена фасада","The dome and the façade wall"),(26,"Башня чатри снизу","A chatri tower from below"),(25,"Храм от площади, сборный снимок","The temple from the square, a stitched photograph"),(56,"Калаша Пушпа-самадхи Шрилы Прабхупады и главный купол за ней","The kalaśa of Śrīla Prabhupāda’s Puṣpa-samādhi and the main dome behind it"),(15,"Храм за полем, два башенных крана","The temple beyond the field, two tower cranes"),(16,"Храм за полем","The temple beyond the field"),(21,"Два купола и краны над садом","Two domes and the cranes above the garden"),(20,"Купола над прудом","The domes above the pond"),(22,"Дорога к храму","The road to the temple"),(24,"Храм над лотосовым прудом","The temple above the lotus pond"),(19,"Храм со стороны полей","The temple from the fields"),(13,"Храм за деревьями у ворот","The temple behind the trees by the gate"),(107,"Башенный кран на стройке","A tower crane on the site"),(108,"Дом служения TOVP","The TOVP seva office"),(109,"Цех, где отливали детали храма","The workshop where parts of the temple were cast"),(110,"Заготовки у цеха","Cast pieces outside the workshop")]
for i,ru,en in B17: rows.append((f"y17-{i:03d}",a(i),"2017-08-15","day",ru,en,None))
rows+=[("y19",a(75),"2019-01-06","day","Три калаши с чакрами на месте, плитка поднимается по главному куполу","The three kalaśas and cakras are in place, tiles climb the main dome",None)]
for n,i in enumerate([7,5,10,8,9]): rows.append((f"y21-{n+1}",b(i),"2021-03-20","day",["Храм с другого берега реки, вид из Навадвипы","Храм над рекой","Три купола над рекой","Храм и пристань","Храм от реки, издали"][n],["The temple from across the river, seen from Navadvīpa","The temple above the river","The three domes above the river","The temple and the jetty","The temple from the river, at a distance"][n],None))
for n,i in enumerate([26,28]): rows.append((f"nrs-{n+1}",b(i),"2021-08-07","day",["Шри Нрисимхадев в прежнем храме, арати","Шри Нрисимхадев, светильник во время арати"][n],["Śrī Nṛsiṁhadeva in the former temple, ārati","Śrī Nṛsiṁhadeva, the lamp during ārati"][n],None))
rows+=[
 ("y23",a(106),"2023-03-26","day","Южный фасад: три купола, башни чатри, вход","The south façade: three domes, chatri towers, the entrance",None),
 ("bird",a(1),"2023-05","month","Чатри храма, на переднем плане птица","A chatri of the temple, a bird in the foreground",None),
 ("sunset",a(86),"2023-10-13","day","Закат с колоннады храма","Sunset from the temple colonnade",None),
 ("y24-1",a(84),"2024-12-03","day","Пушпа-самадхи Шрилы Прабхупады и Храм Ведического Планетария","Śrīla Prabhupāda’s Puṣpa-samādhi and the Temple of the Vedic Planetarium",None),
 ("y24-2",a(85),"2024-12-03","day","Купола храма за Пушпа-самадхи Шрилы Прабхупады","The domes of the temple beyond Śrīla Prabhupāda’s Puṣpa-samādhi",None),
 ("y26-river",a(116),"2026-03-23","day","Храм над рекой","The temple above the river",None),
 ("y26-dome",a(117),"2026-07-05","day","Главный купол: плитка, золотые рёбра, калаша, чакра и флаг","The main dome: tiles, golden ribs, kalaśa, cakra and flag",None),
 ("garden",a(118),"","none","Южный фасад, купола и портик входа","The south façade, the domes and the entrance portico",None),
]
PX={116:(36987347,"Souvik Sen","https://www.pexels.com/photo/elegant-view-of-the-temple-of-the-vedic-planetarium-36987347/"),117:(38504811,"Ritesh Jha","https://www.pexels.com/photo/majestic-temple-dome-at-iskcon-mayapur-38504811/"),118:(34827379,"Dinesh Kalola","https://www.pexels.com/photo/magnificent-temple-view-in-mayapur-india-34827379/")}
LIC={"CC BY 3.0":"https://creativecommons.org/licenses/by/3.0/","CC BY 4.0":"https://creativecommons.org/licenses/by/4.0/","CC BY-SA 3.0":"https://creativecommons.org/licenses/by-sa/3.0/","CC BY-SA 4.0":"https://creativecommons.org/licenses/by-sa/4.0/"}
import re,urllib.parse
def src(x):
  if x['artist']=='pexels':
    n=[k for k in PX if A[k] is x][0]; p=PX[n]; return f"https://images.pexels.com/photos/{p[0]}/pexels-photo-{p[0]}.jpeg",p[1],"Pexels License","https://www.pexels.com/license/",p[2]
  if x['artist']=='BBT': return x['url'],"","© The Bhaktivedanta Book Trust International","https://bbt.org/","https://tovp.org/prabhupada/srila-prabhupada-views-the-first-model-of-the-tovp-1971/" if 'model' in x['url'] else "https://tovp.org/history/"
  t=x['title'][5:]; w=min(x['w'],1920 if x['w']>1920 else x['w'])
  url="https://commons.wikimedia.org/wiki/Special:FilePath/"+urllib.parse.quote(t.replace(' ','_'))+("?width=1920" if x['w']>1920 else "")
  if x is A[106]: url="https://commons.wikimedia.org/wiki/Special:FilePath/"+urllib.parse.quote(t.replace(' ','_'))
  au="Biswarup Ganguly" if 'iswarup' in x['artist'] else "Sandip Paul" if 'sandip' in x['artist'] else "Yogabrat" if x is A[75] else x['artist']
  return url,au,x['lic'],LIC[x['lic']],"https://commons.wikimedia.org/wiki/File:"+urllib.parse.quote(t.replace(' ','_'))
cfg=[];ph=[]
for id,x,d,pr,ru,en,crop in rows:
  u,au,lic,licu,page=src(x); cfg.append(dict(name="g-"+id,url=u,crop=crop)); ph.append(dict(id="g-"+id,date=d,precision=pr,ru=ru,en=en,author=au,license=lic,licenseUrl=licu,page=page))
# снимки сцен
def S(name,k,crop=None,w=None): u=[c for c in cfg if c['name']=="g-"+k][0]['url']; cfg.append(dict(name=name,url=u,crop=crop,scene=1))
S("hero","y26-dome")
S("look","y23",(.10,.475,1,1))          # осмотр: южный фасад целиком
S("look-tall","y23",(.30,.475,.985,1))
S("film-17","y17-018",(0,0,1,.84)); S("film-19","y19",(0,0,1,.86)); S("film-21","y21-1",(.12,.10,.92,.90)); S("film-23","y23",(.06,.36,1,1)); S("film-24","y24-1",(.40,.0,1,.99)); S("film-26","garden",(0,0,1,.80))
S("model-71","bbt-model-1"); S("stone-72","bbt-stone-1",BBTC); S("pit-72","bbt-stone-8",BBTC); S("model-71b","bbt-model-2")
S("river","y26-river",(.0,.30,1,1)); S("sundown","sunset"); S("samadhi","y24-1")
json.dump(cfg,open('config.json','w'),ensure_ascii=False,indent=0); json.dump(ph,open('photos-raw.json','w'),ensure_ascii=False,indent=1); print(len(rows),len(cfg))
