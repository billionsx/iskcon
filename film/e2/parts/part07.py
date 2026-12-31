# часть 7. Я построю для Вас чудесный храм
from kinds import K,tally
S=lambda i,D,kind,**k: dict(id=i,dur=D,kind=kind,**k)
DUSK=dict(sun_el=2.0,sun_az=183,csun=(8.6,4.2,1.9),zen=(.06,.09,.19),hor=(.44,.28,.22),glow=(1.9,.82,.36),deep=(.004,.014,.021),amp=.55)
SH=[
S('01',15,'tour',name='p7_juhu',pos=K((-.17,.02,.06),(.15,.08,-.44)),zoom=1.12,snd=dict(sea=.5)),
S('02',11,'sea',look=DUSK,eye=(0,3.2,0),tgt=(-100,9.5,0),seed=63),
S('03',15,'sheet',name='p7_map_navadvip',water='auto',eye=K((760,980,1560),(1540,470,1290)),tgt=K((1000,0,820),(1640,0,760)),fov=34,sun=K((28,215),(20,240)),csun=(2.3,1.85,1.3),mark=[(1655,770,46)]),
S('04',13,'tour',name='p7_paddy',pos=K((-.12,.02,.04),(.10,.06,-.31)),zoom=1.12),
S('05',15,'kartals',eye=K((-.1,1.35,2.45),(.55,1.15,2.7)),hits=[2.0,6.0,10.0]),
S('06',14,'tour',name='p7_ganga',pos=K((-.10,.01,.03),(.09,.04,-.24)),zoom=1.12),
S('07',14,'tour',name='p7_yamuna',pos=K((0,.03,.06),(.22,.09,-.50)),zoom=1.12,hz=.0002),
S('08',15,'press',eye=K((.75,2.15,2.1),(1.02,1.75,2.55)),tgt=K((-.1,.85,-.1),(-.10,.75,.2)),speed=.8),
S('09',14,'sheet',name='p6_map_bombay1895',water=None,fold=.6,eye=K((760,1100,1750),(1050,520,1250)),tgt=K((960,0,1150),(900,0,820)),fov=34,sun=K((24,230),(16,250)),csun=(2.3,1.75,1.15)),
S('10',14,'tour',name='p7_smile72',pos=K((-.10,.0,.10),(.10,.02,-.55)),zoom=1.08),
S('11',15,'tour',name='p7_kbmandir',pos=K((-.22,.03,.08),(.19,.10,-.56)),zoom=1.12),
S('12',14,'diya',eye=K((-2.1,.50,2.6),(-1.1,.78,2.95))),
S('13',14,'books',eye=K((-2.15,.62,1.75),(-1.45,1.25,2.35))),
S('14',22,'sea',credits=True,look=DUSK,eye=(0,3.4,0),tgt=(-100,9.0,0),seed=11),
]
N='Шрила Прабхупада';E='Śrīla Prabhupāda'
T=[
('01',2.2,13.8,110,110,'l',1250,dict(ru=("Ноябрь 1971. Бомбей, Джуху","Пять акров у Аравийского моря, трава, кустарник и пальмы. Эту землю он заметил ещё в августе 1965 года, перед отъездом в Америку.","Пляж Джуху, снимок 2006 года"),en=("November 1971. Juhu, Bombay","Five acres by the Arabian Sea, overgrown, with coconut palms. He had noticed this land in August 1965, before leaving for America.","Juhu Beach, photographed in 2006"))),
('02',1.6,9.8,960,250,'t',1500,dict(ru=("Ачарья Широмани. Часть седьмая","Я построю для Вас чудесный храм"),en=("Acharya Shiromani. Part Seven","I Will Build a Wonderful Temple for You"))),
('03',3.0,13.8,110,740,'l',1150,dict(ru=("Весна 1971. Маяпур","Ученики покупают первый участок, девять бигх поля. «Теперь можете идти отдыхать».",N+". Карта 1955 года"),en=("Spring 1971. Māyāpur","His disciples buy the first plot, nine bīghas of field. “Now you can take rest.”",E+". Map of 1955"))),
('04',2.0,11.8,110,740,'l',1250,dict(ru=("Февраль 1972. Маяпур, соломенная хижина","«Даже если бы вы построили для меня роскошные хоромы, я всё равно предпочёл бы жить здесь».",N+". Рисовые поля Бенгалии, снимок 2020 года"),en=("February 1972. A thatched hut in Māyāpur","“Even if you build me the biggest palace, still I would prefer to live here.”",E+". Rice fields of Bengal, photographed in 2020"))),
('05',2.4,13.8,110,90,'l',1300,dict(ru=("Начало 1972. Джуху. Божествам Шри Шри Радха-Расавихари","«О Господь, пожалуйста, останься здесь, и я построю для Тебя великолепный храм».",N),en=("Early 1972. Juhu. To the Deities, Śrī Śrī Rādhā-Rāsavihārī","“My dear Sir, please remain here, and I shall build a beautiful temple for You.”",E))),
('06',2.0,12.8,110,740,'l',1250,dict(ru=("29 февраля 1972. Маяпур, Гаура-пурнима","Он закладывает основание храма. Рядом с ним духовные братья и ученики со всего мира.","Берег Ганги, снимок 2013 года"),en=("February 29, 1972. Gaura-pūrṇimā, Māyāpur","He lays the foundation of the temple, with his Godbrothers and disciples from around the world.","Bank of the Ganges, photographed in 2013"))),
('07',2.0,12.8,110,430,'l',1050,dict(ru=("Март 1972. Вриндаван, Рамана-рети","«Здесь будет храм Кришны и Баларамы. Туда, где находится Кришна, придёт каждый».",N+". Ямуна, снимок 2011 года"),en=("March 1972. Ramaṇa-reti, Vṛndāvana","“This will be the Kṛṣṇa-Balarāma temple. Wherever there is Kṛṣṇa, everyone will come.”",E+". The Yamunā, photographed in 2011"))),
('08',2.4,13.8,110,110,'l',1100,dict(ru=("18 мая 1973. Джуху","Муниципалитет присылает рабочих снести временный храм. К двум часам дня снос останавливают. Божества целы. За выходные преданные поднимают храм заново."),en=("May 18, 1973. Juhu","The municipality sends men to tear down the temporary temple. By two in the afternoon they are stopped. The Deities are unharmed. Over a weekend the devotees rebuild it."))),
('09',2.6,12.8,110,700,'l',1400,dict(ru=("Осень 1973. Бомбей","Купчая подписана, земля в Джуху принадлежит ИСККОН. «Славная была битва!»",N+". Старая карта Бомбея"),en=("Autumn 1973. Bombay","The deed is signed. The land in Juhu belongs to ISKCON. “It was a good fight!”",E+". An old map of Bombay"))),
('10',2.2,12.8,1290,110,'l',560,dict(ru=("16 апреля 1975. Вриндаван","«Это рай земной. Я думаю, это самый лучший храм во всей Индии».",N+", снимок 1972 года, Амстердам"),en=("April 16, 1975. Vṛndāvana","“It is heaven on earth. I think it surpasses all the temples in India.”",E+", photographed in Amsterdam, 1972"))),
('11',2.2,13.8,110,740,'l',1300,dict(ru=("20 апреля 1975. Вриндаван, Рама-навами","Он устанавливает Божества и открывает Кришна-Баларам Мандир. С ним около тысячи учеников.","Двор храма, снимок 2022 года"),en=("April 20, 1975. Rāma-navamī, Vṛndāvana","He installs the Deities and opens the Krishna-Balaram Mandir. Almost a thousand disciples are present.","The temple courtyard, photographed in 2022"))),
('12',2.2,12.8,110,90,'l',1300,dict(ru=("Октябрь 1972. Письмо ученикам во Вриндаван","«Если вы сможете построить для меня во Вриндаване хороший храм, я буду вечно вам благодарен».",N),en=("October 1972. A letter to his disciples in Vṛndāvana","“If you can construct a nice temple in Vrndavana for me in this way, I shall be eternally grateful.”",E))),
('13',3.4,12.8,110,110,'l',1150,dict(ru=("20 апреля 1975. Вечером того же дня","Он говорит, что строить храмы важно, но издавать книги ещё важнее."),en=("April 20, 1975. That evening","“This temple construction is so important… And yet as important as it is, the book production is even more important.”",E))),
]
# письмо 1972 года стоит до открытия храма
SH.insert(7,SH.pop([s['id'] for s in SH].index('12')))
LAB=dict(ru={},en={})
TITLE=dict(ru='Ачарья Широмани. Часть седьмая. Я построю для Вас чудесный храм',en='Acharya Shiromani. Part Seven. I Will Build a Wonderful Temple for You')
MOOD=dict(sa=130.81,scale='bhairavi',phr=.75,mrid=.2)
CR=dict(
ru=[("Конец седьмой части",["Джуху, Маяпур, Вриндаван: три храма, о которых он просил"]),
("Слова и события",["«Шрила Прабхупада-лиламрита», главы 37–39, 41, 42, 44 и 45. Сатсварупа дас Госвами","Дата сноса дана по русскому изданию, английское называет 1 июня 1973 года"]),
("Подлинные снимки",["Шрила Прабхупада, Амстердам, 28 июля 1972. W. Punt, Anefo, Nationaal Archief","Джуху, 2006. Rakesh, CC BY-SA 2.0; рисовые поля, 2020. Kritzolina, CC BY-SA 4.0","Берег Ганги, 2013. Joydeep, CC BY-SA 3.0; Ямуна, 2011. Ekabhishek, CC BY-SA 3.0","Кришна-Баларам Мандир, 2022. Goutam1962, CC BY-SA 4.0; снимки переведены в объём"]),
("Карты, свет и звук",["Навадвипа, 1955. U.S. Army Map Service; карта Бомбея. The Times of India","Караталы, лампады, книги и океан рассчитаны для этого фильма","Поёт Шрила Прабхупада. «Яшомати-нандана», Шрила Бхактивинода Тхакур","Запись: Bhaktivedanta Book Trust, CC BY-SA 3.0, Wikimedia Commons; дана отрывком. Фильм открыт для всех на условиях CC BY-SA 4.0"])],
en=[("End of Part Seven",["Juhu, Māyāpur, Vṛndāvana: the three temples he asked for"]),
("Words and events",["Śrīla Prabhupāda-līlāmṛta, chapters 37–39, 41, 42, 44 and 45. Satsvarūpa dāsa Goswami","The day of the demolition follows the Russian edition; the English edition gives June 1, 1973"]),
("Original photographs",["Śrīla Prabhupāda, Amsterdam, July 28, 1972. W. Punt, Anefo, Nationaal Archief","Juhu, 2006. Rakesh, CC BY-SA 2.0; rice fields, 2020. Kritzolina, CC BY-SA 4.0","Bank of the Ganges, 2013. Joydeep, CC BY-SA 3.0; the Yamunā, 2011. Ekabhishek, CC BY-SA 3.0","Krishna-Balaram Mandir, 2022. Goutam1962, CC BY-SA 4.0; photographs rendered in depth"]),
("Maps, light and sound",["Navadvīpa, 1955. U.S. Army Map Service; map of Bombay. The Times of India","The kartals, lamps, books and ocean were computed for this film","Sung by Śrīla Prabhupāda. “Yaśomatī-nandana,” Śrīla Bhaktivinoda Ṭhākura","Recording: Bhaktivedanta Book Trust, CC BY-SA 3.0, Wikimedia Commons; excerpt. The film is open to everyone under CC BY-SA 4.0"])])
