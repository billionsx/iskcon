# часть 6. Танцующие белые слоны
from kinds import K,tally
S=lambda i,D,kind,**k: dict(id=i,dur=D,kind=kind,**k)
DAWN=dict(sun_el=3.0,sun_az=181,csun=(9,4.6,2.1),zen=(.07,.11,.22),hor=(.46,.31,.25),glow=(1.8,.85,.40),deep=(.004,.015,.024),amp=.5)
F=dict(pos=K((-.10,.0,.10),(.10,.02,-.55)))
SH=[
S('01',13,'earth',route=[[139.7,35.7],[88.4,22.6]],arc=1,plane=.045,follow=True,cam=K((40,150,36),(18,168,44)),sun=K((150,24),(110,24)),go=K(.02,.985,'ez'),places=[('tok',139.7,35.7),('cal',88.4,22.6)]),
S('02',11,'plane',mode='day',eye=K((46,10,40),(30,4,50)),tgt=(1,0,0),fov=34),
S('03',15,'tour',name='p6_calcutta66',pos=K((-.13,.02,.05),(.11,.06,-.34)),zoom=1.12),
S('04',13,'tour',name='p6_schiphol1',zoom=1.1,**F),
S('05',12,'tour',name='p6_amritsar',pos=K((-.38,.06,.12),(.34,.16,-.95)),zoom=1.16),
S('06',14,'tour',name='p6_allahabad',pos=K((-.42,.06,.14),(.36,.20,-1.05)),zoom=1.12),
S('07',15,'tour',name='p6_bombay66',pos=K((-.6,.02,.2),(.5,.25,-1.6)),zoom=1.12),
S('08',12,'earth',route=[[72.9,19.1],[77.2,28.6],[37.6,55.7]],arc=1,plane=.045,follow=True,cam=K((34,20,38),(16,6,46)),sun=K((60,24),(30,30)),go=K(.02,.985,'ez'),places=[('bom',72.9,19.1),('mos',37.6,55.7)]),
S('09',14,'tour',name='p6_redsquare71',pos=K((-.9,.14,.3),(.8,.45,-2.3)),zoom=1.12),
S('10',15,'tour',name='p6_moscow71',zoom=1.08,**F),
S('11',14,'lamp',eye=K((.15,1.22,2.45),(.75,1.05,2.95))),
S('12',13,'sea',look=dict(sun_el=8,sun_az=186,csun=(6.2,4.4,3.0),zen=(.12,.18,.32),hor=(.50,.44,.42),glow=(.9,.6,.38),deep=(.010,.024,.032),amp=.6),eye=(0,3.2,0),tgt=(-100,9.5,0),seed=90),
S('13',14,'tour',name='p6_nairobi73',pos=K((-1.2,.19,.4),(1.0,.5,-2.8)),zoom=1.14),
S('14',14,'diya',eye=K((-1.2,.75,2.9),(-2.0,.52,2.6))),
S('15',22,'sea',credits=True,look=DAWN,eye=(0,3.4,0),tgt=(-100,9.0,0),seed=40),
]
N='Шрила Прабхупада';E='Śrīla Prabhupāda'
T=[
('01',2.4,12.0,110,760,'l',1250,dict(ru=("Август 1970. Из Токио в Калькутту","«Я открыл Запад. Теперь я повезу в Индию своих танцующих белых слонов».",N),en=("August 1970. From Tokyo to Calcutta","“I have opened the West. Now I will take my dancing white elephants to India.”",E))),
('02',1.6,9.8,960,170,'t',1500,dict(ru=("Ачарья Широмани. Часть шестая","Танцующие белые слоны"),en=("Acharya Shiromani. Part Six","Dancing White Elephants"))),
('03',2.0,14.0,110,700,'l',1300,dict(ru=("Сентябрь 1970. Калькутта","Каждый день западные ученики поют на главных улицах. Он любовно зовёт их своими танцующими белыми слонами.","Калькутта, снимок 1966 года"),en=("September 1970. Calcutta","Every day his Western disciples chant on the main streets. He affectionately calls them his dancing white elephants.","Calcutta, photographed in 1966"))),
('04',2.2,11.8,110,110,'l',560,dict(ru=("Октябрь 1970. Бомбей","«Сейчас мы спасаем всех Джагаев и Мадхаев, всех без исключения».",N),en=("October 1970. Bombay","“Now we are saving, wholesale, Jagāis and Mādhāis.”",E))),
('04',2.6,11.8,110,990,'l',620,dict(ru=("Снимок 1972 года, Амстердам",""),en=("Photographed in Amsterdam, 1972",""))),
('05',2.0,10.8,110,760,'l',1200,dict(ru=("Октябрь 1970. Амритсар, Золотой храм. О бесплатной кухне храма","«Вот так нужно распространять прасад».",N+". Снимок начала XX века"),en=("October 1970. The Golden Temple, Amritsar. On its free kitchen","“This is how to distribute prasādam.”",E+". Photographed in the early 20th century"))),
('06',2.0,12.8,110,720,'l',1250,dict(ru=("Январь 1971. Аллахабад, Кумбха-мела","«Мы пришли, чтобы проповедовать преданное служение».",N+". Аллахабад, снимок 2015 года"),en=("January 1971. Kumbha-melā, Allahabad","“We have come to preach devotional service.”",E+". Allahabad, photographed in 2015"))),
('07',2.0,13.8,110,700,'l',1300,dict(ru=("25 марта 1971. Бомбей, Кросс-майдан","Огромный шатёр посреди города. Днём десять тысяч человек, вечером двадцать тысяч. Праздник идёт одиннадцать дней.","Бомбей, снимок 1966 года"),en=("March 25, 1971. Cross Maidan, Bombay","A huge tent in the middle of the city. Ten thousand people by day, twenty thousand that night. The festival lasts eleven days.","Bombay, photographed in 1966"))),
('08',2.4,11.0,110,790,'l',1150,dict(ru=("20 июня 1971","Он летит в Москву. Книги и открытые лекции там запрещены."),en=("June 20, 1971","He flies to Moscow. Books and public lectures are forbidden there."))),
('09',2.0,12.8,110,110,'l',1100,dict(ru=("Июнь 1971. Москва","Пять дней он живёт в гостинице «Националь» у Красной площади."),en=("June 1971. Moscow","For five days he stays at the Hotel National near Red Square."))),
('09',2.4,12.8,110,990,'l',900,dict(ru=("Красная площадь, снимок 1971 года",""),en=("Red Square, photographed in 1971",""))),
('10',2.4,13.8,110,90,'l',560,dict(ru=("Июнь 1971. Москва, Красная площадь","«Люди не понимают разницы между телом и душой и принимают тело за саму личность».",N+", Москва, 1971"),en=("June 1971. Red Square, Moscow","“The people don’t understand the difference between the body and the spirit. They accept the body as the real person.”",E+", Moscow, 1971"))),
('11',2.4,12.8,110,110,'l',1000,dict(ru=("Июнь 1971. Москва, гостиница «Националь»","Он учит русского юношу готовить чапати, не есть мяса и повторять шестнадцать кругов в день."),en=("June 1971. Hotel National, Moscow","He teaches a young Russian to cook capātīs, to give up meat, and to chant sixteen rounds a day."))),
('12',2.0,11.8,110,130,'l',1150,dict(ru=("Август 1971. Лондон, во время болезни","«Умереть, исполняя долг, большая честь».",N),en=("August 1971. London, during an illness","“If I die working, it is a great credit.”",E))),
('13',2.0,12.8,110,740,'l',1250,dict(ru=("Сентябрь 1971. Найроби","«Африканцы здесь хозяева, и мы должны проповедовать им».",N+". Найроби, снимок 1973 года"),en=("September 1971. Nairobi","“They are the proprietors. We should be preaching to them.”",E+". Nairobi, photographed in 1973"))),
('14',2.2,12.8,110,110,'l',1250,dict(ru=("9 сентября 1971. Найроби","«Кто бы вы ни были: индус, мусульманин или буддист, неважно».",N),en=("September 9, 1971. Nairobi","“Whether you are Hindu, Muslim, or Buddhist, that doesn’t matter.”",E))),
]
LAB=dict(ru=dict(tok='Токио',cal='Калькутта',bom='Бомбей',mos='Москва'),en=dict(tok='Tokyo',cal='Calcutta',bom='Bombay',mos='Moscow'))
TITLE=dict(ru='Ачарья Широмани. Часть шестая. Танцующие белые слоны',en='Acharya Shiromani. Part Six. Dancing White Elephants')
MOOD=dict(sa=146.83,scale='bhupali',phr=.85,mrid=.6)
CR=dict(
ru=[("Конец шестой части",["С августа 1970 до осени 1971 года: Индия, Австралия, Малайзия, Москва, Европа, Америка, Африка"]),
("Слова и события",["«Шрила Прабхупада-лиламрита», главы 32, 33, 34 и 36. Сатсварупа дас Госвами","Воспоминания Судамы даса о Шриле Прабхупаде, Prabhupada Memories"]),
("Подлинные снимки",["Шрила Прабхупада, Амстердам, 28 июля 1972. W. Punt, Anefo, Nationaal Archief","Шрила Прабхупада, Москва, 1971. Samuel Speerstra, CC BY-SA 3.0","Калькутта и Бомбей, 1966, Красная площадь, 1971. Wilford Peloquin, CC BY 2.0","Амритсар, начало XX века; Аллахабад, 2015. juggadery, CC BY-SA 2.0","Найроби, 1973. Collectie Tropenmuseum, CC BY-SA 3.0; снимки переведены в объём"]),
("Объём, свет и звук",["Рельеф и поверхность Земли: NASA Blue Marble, Terrain Tiles, Natural Earth","Самолёт, лампады и океан рассчитаны для этого фильма","Поёт Шрила Прабхупада. «Яшомати-нандана», Шрила Бхактивинода Тхакур","Запись: Bhaktivedanta Book Trust, CC BY-SA 3.0, Wikimedia Commons; дана отрывком. Фильм открыт для всех на условиях CC BY-SA 4.0"])],
en=[("End of Part Six",["August 1970 to autumn 1971: India, Australia, Malaysia, Moscow, Europe, America, Africa"]),
("Words and events",["Śrīla Prabhupāda-līlāmṛta, chapters 32, 33, 34 and 36. Satsvarūpa dāsa Goswami","Sudāmā dāsa on Śrīla Prabhupāda, Prabhupada Memories"]),
("Original photographs",["Śrīla Prabhupāda, Amsterdam, July 28, 1972. W. Punt, Anefo, Nationaal Archief","Śrīla Prabhupāda, Moscow, 1971. Samuel Speerstra, CC BY-SA 3.0","Calcutta and Bombay, 1966, Red Square, 1971. Wilford Peloquin, CC BY 2.0","Amritsar, early 20th century; Allahabad, 2015. juggadery, CC BY-SA 2.0","Nairobi, 1973. Collectie Tropenmuseum, CC BY-SA 3.0; photographs rendered in depth"]),
("Depth, light and sound",["Relief and surface of the Earth: NASA Blue Marble, Terrain Tiles, Natural Earth","The airplane, the lamps and the ocean were computed for this film","Sung by Śrīla Prabhupāda. “Yaśomatī-nandana,” Śrīla Bhaktivinoda Ṭhākura","Recording: Bhaktivedanta Book Trust, CC BY-SA 3.0, Wikimedia Commons; excerpt. The film is open to everyone under CC BY-SA 4.0"])])
