# часть 9. В каждом городе и деревне
from kinds import K,tally
import routes_data as RD
S=lambda i,D,kind,**k: dict(id=i,dur=D,kind=kind,**k)
SUN=dict(sun_el=2.4,sun_az=182,csun=(9,4.4,2.0),zen=(.07,.10,.20),hor=(.46,.30,.24),glow=(1.9,.85,.38),deep=(.004,.015,.024),amp=.5)
KESI=dict(sun_el=9,sun_az=205,csun=(5.2,3.6,2.2),zen=(.17,.24,.36),hor=(.60,.50,.43),glow=(.8,.5,.3),amp=.085,deep=(.040,.042,.036))
F=dict(pos=K((.03,0,.06),(-.03,.01,-.32)),zoom=1.05)
GO=K(0,1,'lin')
SH=[
S('01',16,'diya',eye=K((-2.1,.50,2.6),(-1.0,.80,3.0))),
S('02',11,'earth',cam=K((60,20,66,0,40),(95,24,60,0,42)),sun=K((110,18),(130,20))),
S('03',20,'routes',cam=K((60,20,150,0,80),(-50,24,135,0,74)),go=GO,sun=K((90,18),(-20,20)),counter=RD.counter(GO,20)),
S('04',15,'tour',name='p9_schloss_side',**F),
S('05',15,'tour',name='p9_durkheim_side',**F),
S('06',15,'tour',name='p9_danda_side',pos=K((.02,-.05,.10),(-.02,.06,-.30)),zoom=1.05),
S('07',17,'earth',route=[[72.9,19.1],[114.2,22.3],[139.7,35.7],[-157.9,21.3],[-118.2,34.0]],arc=1,plane=.050,follow=True,cam=K((52,20,30),(40,-14,40)),sun=K((90,22),(-150,22)),go=K(.01,.99,'ez'),places=[('bom',72.9,19.1),('hk',114.2,22.3),('tok',139.7,35.7),('hon',-157.9,21.3),('la',-118.2,34.0)]),
S('08',13,'tour',name='p9_hongkong71',pos=K((-.10,-.03,.08),(.10,.04,-.50)),zoom=1.10),
S('09',13,'shore',name='kesi',look=KESI,eye=K((6,2.6,-22),(20,1.7,-72)),tgt=K((8,17,-150),(33,24,-165)),mul=(1.42,1.2,1.),hk=.0004),
S('10',13,'tour',name='p9_airport',pos=K((-.08,-.03,.08),(.08,.04,-.50)),zoom=1.10),
S('11',14,'lamp',eye=K((.75,1.05,2.95),(.10,1.22,2.45))),
S('12',14,'tour',name='p9_walk_side',**F),
S('13',14,'tour',name='p7_kbmandir',pos=K((-.10,-.03,.08),(.10,.04,-.50)),zoom=1.10),
S('14',14,'type',text='HARE KRISHNA',t1=1.6,step=.42),
S('15',14,'tour',name='p9_disciples_side',**F),
S('16',15,'lamp',eye=K((.10,1.22,2.45),(.75,1.05,2.95))),
S('17',14,'tour',name='p2_skyline69',pos=K((-.6,0,0),(.6,.05,-2.5)),zoom=1.12),
S('18',15,'tour',name='p9_singing_side',**F),
S('19',15,'plane',mode='sunset',eye=K((46,7,28),(30,3,44)),tgt=(0,.5,0)),
S('20',22,'sea',credits=True,look=SUN,eye=(0,3.4,0),tgt=(-100,9.0,0),seed=111),
]
N='Шрила Прабхупада';E='Śrīla Prabhupāda'
T=[
('01',2.4,14.8,110,90,'l',1500,dict(ru=("Предсказание XVI века","«Движение санкиртаны Господа Чайтаньи охватит весь мир, придя в каждый город и каждую деревню».","Предсказание Гауранги Махапрабху. «Шри Чайтанья-бхагавата», Антья-кханда, 4.126"),en=("A prophecy of the sixteenth century","“In all the villages and towns all over the world, everywhere, the saṅkīrtana movement of Lord Caitanya will be preached.”","The prophecy of Gaurāṅga Mahāprabhu. Śrī Caitanya-bhāgavata, Antya-khaṇḍa, 4.126"))),
('02',1.6,9.8,960,760,'t',1700,dict(ru=("Ачарья Широмани. Часть девятая","В каждом городе и деревне"),en=("Acharya Shiromani. Part Nine","In Every Town and Village"))),
('03',2.4,18.8,110,740,'l',1000,dict(ru=("1965–1977","365 переездов, 111 городов и мест, больше семисот тысяч километров. Это восемнадцать длин экватора."),en=("1965–1977","365 journeys, 111 cities and places, over seven hundred thousand kilometers. That is eighteen times the length of the equator."))),
('04',2.2,13.8,110,330,'l',640,dict(ru=("18 июня 1974. Замок Реттерсхоф","Двадцать машин провожают его в замок на холме. «Сердце радуется, когда слышу мридангу в немецкой деревушке».",N),en=("June 18, 1974. Schloss Rettershof","Twenty cars and vans escort him to a castle on a hill. “My heart becomes engladdened when I hear a mṛdaṅga in a German village.”",E))),
('05',2.2,13.8,110,330,'l',520,dict(ru=("22 июня 1974. Германия","С ним идёт профессор фон Дюркхайм. «Бог дал вам язык, и вы воспеваете. Это может любой бедняк».",N),en=("June 22, 1974. Germany","Professor von Dürckheim walks with him. “God has given you the tongue, and you chant. Any poor man can do it.”",E))),
('06',2.2,13.8,110,360,'l',950,dict(ru=("22 июня 1974. Германия, отцу Эммануэлю, бенедиктинцу","«…Я не индуист, не мусульманин и не христианин, я слуга Бога. Это чистая религия».",N+". Германия, июнь 1974"),en=("June 22, 1974. Germany, to Father Emmanuel, a Benedictine monk","“…I am neither Hindu nor Muslim nor Christian, but I am servitor of God – that is pure religion.”",E+". Germany, June 1974"))),
('07',2.4,15.8,110,740,'l',1250,dict(ru=("25 января 1975. Из Бомбея","Восьмой раз за десять лет он отправляется вокруг света: семь стран, двенадцать городов, пятьдесят дней, 55 000 километров."),en=("January 25, 1975. From Bombay","For the eighth time in ten years he sets out around the world: seven countries, twelve cities, fifty days, 34,000 miles."))),
('08',2.0,11.8,110,740,'l',1250,dict(ru=("Февраль 1975","«Кришна послал мне сотни прекрасных резиденций. Но задерживаться в них не велел».",N+". Гонконг, снимок 1971 года"),en=("February 1975","“Kṛṣṇa has given me hundreds of nice places of residence. But His order is you cannot stay.”",E+". Hong Kong, photographed in 1971"))),
('09',2.0,11.8,110,110,'l',1100,dict(ru=("1975","«Мой единственный дом это лотосные стопы Кришны».",N),en=("1975","“My only home is the lotus feet of Kṛṣṇa.”",E))),
('10',2.0,11.8,110,740,'l',1250,dict(ru=("Декабрь 1975","Всё, чем он владеет, занимает половину одного красного чемодана.","Гонолулу, снимок 1973 года"),en=("December 1975","Everything he owns fills only half of one large red suitcase.","Honolulu, photographed in 1973"))),
('11',2.2,12.8,110,110,'l',1200,dict(ru=("Полночь","Ученики спят. Он встаёт, час повторяет святые имена, включает настольную лампу и диктует «Шримад-Бхагаватам»."),en=("Midnight","His disciples sleep. He rises, chants the holy names for an hour, turns on the desk light and dictates Śrīmad-Bhāgavatam."))),
('12',2.2,12.8,110,360,'l',620,dict(ru=("6:30","Утренняя прогулка: ровно полчаса туда и обратно. Ученики едва поспевают за ним.","Германия, июнь 1974"),en=("6:30 a.m.","The morning walk: exactly half an hour out, and then back. His disciples struggle to keep up.","Germany, June 1974"))),
('13',2.2,12.8,110,720,'l',1250,dict(ru=("7:30","Ровно в половине восьмого он входит в храм, кланяется Божествам и говорит о «Шримад-Бхагаватам».","Кришна-Баларам Мандир, снимок 2022 года"),en=("7:30 a.m.","At precisely seven thirty he enters the temple, bows before the Deities and speaks on Śrīmad-Bhāgavatam.","Krishna-Balaram Mandir, photographed in 2022"))),
('14',2.2,12.8,110,90,'l',1300,dict(ru=("11:15","Во время массажа ему читают почту со всего мира. Каждому он отвечает через день или два."),en=("11:15 a.m.","During his massage the mail from all over the world is read to him. He answers everyone within a day or two."))),
('15',2.2,12.8,110,340,'l',480,dict(ru=("17:00","Полтора часа его двери открыты для всех. Вечером к нему приходят гости и ученики.","Германия, июнь 1974"),en=("5:00 p.m.","For an hour and a half he receives the public. In the evening guests and disciples come to him.","Germany, June 1974"))),
('16',2.2,13.8,110,110,'l',1200,dict(ru=("21:30","Стакан горячего молока и отдых. Спит он три-четыре часа в сутки, а в полночь снова встаёт за книги."),en=("9:30 p.m.","Hot milk and rest. He sleeps three to four hours a day, and at midnight he rises again for his books."))),
('17',2.0,12.8,110,110,'l',1250,dict(ru=("9 июля 1976. Нью-Йорк","«Это Бруклинский мост, не правда ли? Когда-то я приходил сюда и сидел там внизу».",N+". Нью-Йорк, снимок конца 1960-х"),en=("July 9, 1976. New York","“That is Brooklyn Bridge, I think? Sometimes I was coming here and sitting down near the bridge.”",E+". New York, photographed in the late 1960s"))),
('18',2.2,13.8,110,360,'l',950,dict(ru=("14 июля 1976. Нью-Йорк, репортёру газеты «Ньюсдей»","«Мне восемьдесят лет. Я работаю двадцать четыре часа. Думаю, я работаю больше моих молодых учеников».",N+". Германия, июнь 1974"),en=("July 14, 1976. New York, to a Newsday reporter","“I am now eighty years old. I am working twenty-four hours. I think I work more than my young disciples.”",E+". Germany, June 1974"))),
('19',2.2,13.8,110,110,'l',1200,dict(ru=("Июль 1976. Нью-Йорк, перед отлётом","Ученики просят его остаться. «Я хочу благословения продолжать сражаться за Кришну, как Арджуна».",N),en=("July 1976. New York, before departure","His disciples beg him to stay. “I want the benediction to go on fighting for Kṛṣṇa, just like Arjuna.”",E))),
]
LAB=dict(ru=dict(bom='Бомбей',hk='Гонконг',tok='Токио',hon='Гонолулу',la='Лос-Анджелес'),en=dict(bom='Bombay',hk='Hong Kong',tok='Tokyo',hon='Honolulu',la='Los Angeles'))
TITLE=dict(ru='Ачарья Широмани. Часть девятая. В каждом городе и деревне',en='Acharya Shiromani. Part Nine. In Every Town and Village')
MOOD=dict(sa=138.59,scale='desh',phr=.8,mrid=.4)
CR=dict(
ru=[("Конец девятой части",["Святое имя звучит на всех континентах"]),
("Слова и события",["«Шрила Прабхупада-лиламрита», главы 36, 44, 48, 50, 65. Сатсварупа дас Госвами","«Трансцендентный дневник», том 1, глава 2. Хари-шаури дас","Записи бесед, Германия, 22 июня 1974, и Нью-Йорк, 14 июля 1976","Переезды посчитаны по датам Vanipedia, «Лиламриты» и дневников"]),
("Подлинные снимки",["Шрила Прабхупада, Германия, июнь 1974, шесть снимков. Christian Jansen, CC BY 3.0","Гонолулу, 1973. Charles O’Rear, DOCUMERICA, US National Archives","Гонконг, 1971. wilford peloquin, CC BY 2.0; Нью-Йорк, конец 1960-х. Dada1960, CC BY-SA 4.0","Кришна-Баларам Мандир, 2022. Goutam1962, CC BY-SA 4.0","Кеши-гхат, Вриндаван. Alexey Komarov, CC BY 3.0"]),
("Объём, свет и звук",["Рельеф и поверхность Земли: NASA Blue Marble, Terrain Tiles, Natural Earth","Маршруты, самолёт, лампа и океан рассчитаны для этого фильма","Поёт Шрила Прабхупада. «Яшомати-нандана», Шрила Бхактивинода Тхакур","Запись: Bhaktivedanta Book Trust, CC BY-SA 3.0, Wikimedia Commons; дана отрывком. Фильм открыт для всех на условиях CC BY-SA 4.0"])],
en=[("End of Part Nine",["The holy name is heard on every continent"]),
("Words and events",["Śrīla Prabhupāda-līlāmṛta, chapters 36, 44, 48, 50, 65. Satsvarūpa dāsa Goswami","A Transcendental Diary, Volume 1, chapter 2. Hari-śauri dāsa","Recorded conversations, Germany, June 22, 1974, and New York, July 14, 1976","Journeys counted from the dates of Vanipedia, the Līlāmṛta and the diaries"]),
("Original photographs",["Śrīla Prabhupāda, Germany, June 1974, six photographs. Christian Jansen, CC BY 3.0","Honolulu, 1973. Charles O’Rear, DOCUMERICA, US National Archives","Hong Kong, 1971. wilford peloquin, CC BY 2.0; New York, late 1960s. Dada1960, CC BY-SA 4.0","Krishna-Balaram Mandir, 2022. Goutam1962, CC BY-SA 4.0","Kesi Ghat, Vṛndāvana. Alexey Komarov, CC BY 3.0"]),
("Depth, light and sound",["Relief and surface of the Earth: NASA Blue Marble, Terrain Tiles, Natural Earth","The routes, the airplane, the lamp and the ocean were computed for this film","Sung by Śrīla Prabhupāda. “Yaśomatī-nandana,” Śrīla Bhaktivinoda Ṭhākura","Recording: Bhaktivedanta Book Trust, CC BY-SA 3.0, Wikimedia Commons; excerpt. The film is open to everyone under CC BY-SA 4.0"])])
