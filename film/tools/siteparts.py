"""siteparts.py 02 05 …: вписать готовые части в данные страницы (ряд под большим кадром, обложки, источники). Длина из готового файла."""
import sys,json,subprocess,importlib
sys.path[:0]=['/home/user/film/e2','/home/user/film/e2/parts'];C='/home/claude/iskcon/apps/web/src/dhama/persons/content/prabhupada/'
NUM=dict(zip('02 03 04 05 06 07 08 09 10'.split(),['Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten']))
Y={'02':'1965–1966','03':'1967','04':'1968–1969','05':'1968–1969','06':'1970–1971','07':'1971–1975','08':'1972–1976','09':'1965–1977','10':'1977'}
ALT={'02':('Нью-Йорк, 1964 год, кадр из фильма','New York, 1964, a scene from the film'),
'03':('Шрила Прабхупада с Господом Джаганнатхой в парке Золотые Ворота, Сан-Франциско, 1967 год','Śrīla Prabhupāda with Lord Jagannātha in Golden Gate Park, San Francisco, 1967'),
'04':('Шрила Прабхупада с фисгармонией среди студентов, Колумбус, май 1969 года','Śrīla Prabhupāda at the harmonium among students, Columbus, May 1969'),
'05':('Шрила Прабхупада с караталами среди учеников, Амстердам, июль 1972 года','Śrīla Prabhupāda with karatālas among his disciples, Amsterdam, July 1972'),
'06':('Шрила Прабхупада у храма Василия Блаженного, Москва, июнь 1971 года','Śrīla Prabhupāda by Saint Basil’s Cathedral, Moscow, June 1971'),
'07':('Шрила Прабхупада улыбается, рядом ученица, Амстердам, июль 1972 года','Śrīla Prabhupāda smiling beside a disciple, Amsterdam, July 1972'),
'08':('Шрила Прабхупада играет на фисгармонии в студии, Германия, июнь 1974 года','Śrīla Prabhupāda plays the harmonium in a studio, Germany, June 1974'),
'09':('Шрила Прабхупада с учениками на утренней прогулке, Германия, июнь 1974 года','Śrīla Prabhupāda with his disciples on a morning walk, Germany, June 1974'),
'10':('Самадхи Шрилы Прабхупады во Вриндаване ночью','The samādhi of Śrīla Prabhupāda in Vṛndāvana at night')}
def pl(n,a,b,c): return a if n%10==1 and n%100!=11 else b if 2<=n%10<=4 and not 12<=n%100<=14 else c
rd=lambda f:json.load(open(C+f+'.json'));wr=lambda f,d:open(C+f+'.json','w').write(json.dumps(d,ensure_ascii=False,indent=1)+'\n')
st,me,no=rd('story'),rd('media'),rd('notes');s=next(x for x in st if x['id']=='film');o=s['own'];o['all']=dict(en='The parts of the film',ru='Части фильма');o['back']=dict(en='Previous parts',ru='Предыдущие части');o['next']=dict(en='Next parts',ru='Следующие части');P={p['media'][4:]:p for p in o.get('parts',[])}
for n in sys.argv[1:]:
    m=importlib.import_module('part'+n);d=round(float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f'/home/user/film/web/part{n}-ru-1080.mp4'])));a,b=divmod(d,60);k='part'+n
    t={l:[x for x in m.T if x[5]=='t'][0][7][l][1] for l in('ru','en')}
    P[n]=dict(n=dict(en=f'Part {NUM[n]}',ru='Часть '+m.TITLE['ru'].split('Часть ')[1].split('.')[0]),title=dict(en=t['en'],ru=t['ru']),years=dict(en=Y[n],ru=Y[n]),media=k,long=f'{a}:{b:02d}',say=dict(en=f'{a} minutes {b} seconds',ru=f"{a} {pl(a,'минута','минуты','минут')} {b} {pl(b,'секунда','секунды','секунд')}"),files=dict(en=k+'-en',ru=k+'-ru'))
    me[k]=dict(kind='image',w=1440,h=810,alt=dict(en=ALT[n][1],ru=ALT[n][0]))
    no[k]={l:(f"Фильм, часть {m.TITLE['ru'].split('Часть ')[1].split('.')[0]}, «{t['ru']}». " if l=='ru' else f"The film, Part {NUM[n]}, “{t['en']}.” ")+' '.join(h+': '+'; '.join(r)+'.' for h,r in m.CR[l][1:]) for l in('en','ru')}
o['parts']=[P[k] for k in sorted(P)];wr('story',st);wr('media',me);wr('notes',no);print([p['n']['ru'] for p in o['parts']])
