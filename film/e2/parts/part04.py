# часть 4. Масса возможностей и мало времени
from kinds import K,tally
S=lambda i,D,kind,**k: dict(id=i,dur=D,kind=kind,**k)
SUN=dict(sun_el=2.4,sun_az=182,csun=(9,4.4,2.0),zen=(.07,.10,.20),hor=(.46,.30,.24),glow=(1.9,.85,.38),deep=(.004,.015,.024),amp=.5)
SH=[
S('01',13,'tour',name='p4_losangeles74',pos=K((-.10,-.05,.08),(.10,.05,-.45)),zoom=1.10),
S('02',11,'earth',route=[[-118.24,34.05],[-71.06,42.36]],arc=1,plane=.045,follow=True,cam=K((40,-128,34),(22,-96,42)),sun=K((-95,24),(-70,24)),go=K(.02,.985,'ez'),places=[('la',-118.24,34.05),('bo',-71.06,42.36)]),
S('03',14,'books',eye=K((-1.45,1.25,2.35),(-2.15,.62,1.75))),
S('04',16,'tour',name='pier27',pos=K((-.28,.18,.35),(.20,.30,-.85)),pitch=K(2.5,0),zoom=1.12,sat=.75,con=1.10,mul=(1.,.96,.90),lens=.02),
S('05',12,'lamp',eye=K((.75,1.05,2.95),(.10,1.22,2.45))),
S('06',14,'tour',name='p4_speaks_side',pos=K((-.03,0,.06),(.03,.01,-.32)),zoom=1.05),
S('07',15,'tour',name='p4_montreal67',pos=K((-.10,-.04,.08),(.10,.05,-.50)),zoom=1.10),
S('08',12,'sea',look=SUN,eye=(0,3.2,0),tgt=(-100,9.5,0),seed=61),
S('09',14,'press',eye=K((1.02,1.75,2.55),(.75,2.15,2.1)),tgt=K((-.10,.75,.2),(-.1,.85,-.1)),speed=1.0),
S('10',14,'shelf',count=6,eye=K((-.35,.50,1.25),(.15,.58,1.5)),tgt=K((-.35,.66,-.1),(-.1,.55,-.1))),
S('11',16,'tour',name='p4_harmonium',pos=K((-.08,.02,.08),(.08,.0,-.42)),zoom=1.06),
S('12',26,'tour',name='p4_wvhills15',pos=K((-.10,-.04,.10),(.10,.05,-.80)),zoom=1.10),
S('13',14,'lamp',eye=K((.10,1.22,2.45),(.75,1.05,2.95))),
S('14',17,'diya',eye=K((-2.1,.50,2.6),(-1.0,.80,3.0))),
S('15',12,'kartals',eye=K((-.1,1.35,2.45),(.55,1.15,2.7)),hits=[1.0,3.0,5.0,7.0,9.0]),
S('16',14,'tour',name='p4_hamburg69',pos=K((-.12,-.03,.08),(.12,.05,-.50)),zoom=1.10,snd=dict(sea=.25)),
S('17',14,'plane',mode='day',eye=K((40,10,46),(20,5,52)),tgt=(1,0,0),fov=34),
S('18',22,'sea',credits=True,look=SUN,eye=(0,3.4,0),tgt=(-100,9.0,0),seed=73),
]
N='Шрила Прабхупада';E='Śrīla Prabhupāda'
T=[
('01',2.0,11.8,110,720,'l',1250,dict(ru=("Январь 1968. Лос-Анджелес","Новый храм: голая комната на Вест-Пико-бульваре. Алтарь стоит на двух ящиках из-под апельсинов.","Вокзал Юнион-стейшн, снимок 1974 года"),en=("January 1968. Los Angeles","A new temple: a bare room on West Pico Boulevard. The altar is made of two orange crates.","Union Station, photographed in 1974"))),
('02',1.6,9.8,960,760,'t',1700,dict(ru=("Ачарья Широмани. Часть четвёртая","Масса возможностей и мало времени"),en=("Acharya Shiromani. Part Four","Unlimited Opportunity, Limited Time"))),
('03',2.0,12.8,110,110,'l',1300,dict(ru=("Май 1968. Массачусетский технологический институт","«Где в этом университете факультет, на котором преподаётся наука о различии живого и мёртвого тел?»",N),en=("May 1968. Massachusetts Institute of Technology","“Where in this university is there a department to teach scientifically the difference between a living body and a dead body?”",E))),
('04',2.2,14.8,110,700,'l',1400,dict(ru=("Май 1968. Бостон, причал Коммонуэлт","Сюда он сошёл с корабля в 1965 году. «Но сейчас у меня есть несколько ребят, и даже если меня не станет, всё будет идти своим чередом».",N+". Снимок 1927 года"),en=("May 1968. Commonwealth Pier, Boston","Here he stepped off the ship in 1965. “But now I have got some boys, and even if I am not here, it will go on.”",E+". Photographed in 1927"))),
('05',2.2,10.8,110,110,'l',1000,dict(ru=("Май 1968. Бостон, ночное радио","«Бессмертие это не вопрос веры. Это факт».",N),en=("May 1968. Boston, late-night radio","“Immortality is not a question of belief. It is a fact.”",E))),
('06',2.2,12.8,1200,360,'l',620,dict(ru=("Май 1968. Бостон","Ученики спрашивают, как к нему обращаться. С этих дней они зовут его Шрила Прабхупада.","Снимок 1969 года"),en=("May 1968. Boston","His disciples ask what they should call him. From these days on they call him Śrīla Prabhupāda.","Photographed in 1969"))),
('07',2.2,13.8,110,700,'l',1250,dict(ru=("Лето 1968. Монреаль","Храм в бывшем кегельбане, на третьем этаже. Ученице, которая тоскует без него: «Звук важнее физического присутствия».",N+". Монреаль, снимок 1967 года"),en=("Summer 1968. Montreal","The temple is a former bowling alley on the third floor. To a disciple who misses him: “Vibration is more important than physical presence.”",E+". Montreal, photographed in 1967"))),
('08',2.0,10.8,110,110,'l',1000,dict(ru=("Осень 1968. Лос-Анджелес, ученикам","«Я пожилой человек. Я могу уйти в любую минуту».",N),en=("Autumn 1968. Los Angeles, to his disciples","“I am an old man. I could pass away at any moment.”",E))),
('09',2.2,12.8,110,110,'l',1250,dict(ru=("Конец 1968. Нью-Йорк, издательство «Макмиллан»","Вышла «Бхагавад-гита как она есть»: 1500 книг в твёрдой обложке и 35 000 в мягкой."),en=("Late 1968. New York, The Macmillan Company","Bhagavad-gītā As It Is is published: 1,500 hardbound copies and 35,000 paperbacks."))),
('10',2.2,12.8,110,700,'l',1300,dict(ru=("Январь 1969. Лос-Анджелес, письмо","«Будут они продаваться или нет, я хочу, чтобы книги были напечатаны. Таково моё желание».",N),en=("January 1969. Los Angeles, a letter","“Selling or not selling, I want to see these books published. This is my ambition.”",E))),
('11',2.2,14.8,110,110,'l',900,dict(ru=("Май 1969. Колумбус, университет Огайо","В зале тысяча студентов, ещё тысяча стоит в проходах и на сцене. Он танцует, и весь зал танцует и поёт вместе с ним."),en=("May 1969. Ohio State University, Columbus","A thousand students fill the seats, a thousand more crowd the aisles and stage. He dances, and the hall dances and chants with him."))),
('12',2.0,12.4,110,110,'l',1100,dict(ru=("21 мая 1969. Нью-Вриндаван, Западная Виргиния","Машина застряла. Последние две мили до фермы он идёт пешком, через лес и ручей.","Дорога у реки Огайо, снимок 2015 года"),en=("May 21, 1969. New Vrindaban, West Virginia","The car is stuck. He walks the last two miles to the farm, through the forest and across a stream.","Road by the Ohio River, photographed in 2015"))),
('12',13.6,24.8,110,110,'l',1100,dict(ru=("Май 1969. Нью-Вриндаван","Сто двадцать акров, два старых дома, одна корова. «В последний раз я пил такое молоко 65 лет назад».",N),en=("May 1969. New Vrindaban","A hundred and twenty acres, two old buildings, one cow. “I haven't tasted milk like this in sixty-five years.”",E))),
('13',2.2,12.8,110,110,'l',1100,dict(ru=("Май 1969. Нью-Вриндаван","Он хочет видеть здесь семь храмов и даёт общине правило: «жить просто и мыслить возвышенно».",N),en=("May 1969. New Vrindaban","He wants seven temples here and gives the community its keynote: “simple living and high thinking.”",E))),
('14',2.4,15.8,110,90,'l',1500,dict(ru=("23 июня 1969. Лос-Анджелес, новый храм","Храм теперь в бывшей церкви. Устанавливая Божества Шримати Радхарани и Кришны, он молится: «Кришна, я самый ничтожный и падший, но я принёс это для Тебя».",N),en=("June 23, 1969. Los Angeles, the new temple","The temple is now in a former church. Installing the Deities of Śrīmatī Rādhārāṇī and Kṛṣṇa, he prays: “Kṛṣṇa, I am most rotten and fallen, but I have brought this thing for You.”",E))),
('15',2.0,10.8,110,90,'l',1150,dict(ru=("Июль 1969. Сан-Франциско, Ратха-ятра","За два года праздник вырос с пятисот человек до десяти тысяч."),en=("July 1969. San Francisco, Ratha-yātrā","In two years the festival has grown from five hundred people to ten thousand."))),
('16',2.0,12.8,110,110,'l',1150,dict(ru=("25 августа 1969. Гамбург","Он прилетает в Европу. В Гамбурге его ждут четверо учеников и маленький храм в бывшем магазине.","Порт Гамбурга, снимок 1969 года"),en=("August 25, 1969. Hamburg","He flies to Europe. In Hamburg four disciples and a small storefront temple are waiting for him.","Port of Hamburg, photographed in 1969"))),
('17',2.0,12.8,110,110,'l',1150,dict(ru=("Начало сентября 1969. Гамбург","«Те, кто удачливы, примут наши слова; ну, а нет, мы будем продолжать своё дело».",N),en=("Early September 1969. Hamburg","“Those who are fortunate will take; otherwise we shall go on canvassing.”",E))),
]
LAB=dict(ru=dict(la='Лос-Анджелес',bo='Бостон'),en=dict(la='Los Angeles',bo='Boston'))
TITLE=dict(ru='Ачарья Широмани. Часть четвёртая. Масса возможностей и мало времени',en='Acharya Shiromani. Part Four. Unlimited Opportunity, Limited Time')
MOOD=dict(sa=138.59,scale='bhupali',phr=.85,mrid=.3)
CR=dict(
ru=[("Конец четвёртой части",["Из Гамбурга он летит в Лондон"]),
("Слова и события",["«Шрила Прабхупада-лиламрита», том 1, глава 29","Том 2, главы 57–59, 61, 62. Сатсварупа дас Госвами"]),
("Подлинные снимки",["Шрила Прабхупада, Колумбус, 12 мая 1969, два снимка. A. V. Shirk, Columbus Metropolitan Library","Лос-Анджелес, 1974. Charles O’Rear, DOCUMERICA, US National Archives","Причал Коммонуэлт, 1927. Thomas E. Marr & Son","Монреаль, 1967. The Webhamster, CC BY-SA 2.0; Гамбург, 1969. Xocolatl","Западная Виргиния, 2015. Nyttend"]),
("Объём, свет и звук",["Рельеф и поверхность Земли: NASA Blue Marble, Terrain Tiles, Natural Earth","Самолёт, печатный станок, лампа и океан рассчитаны для этого фильма","Поёт Шрила Прабхупада. «Яшомати-нандана», Шрила Бхактивинода Тхакур","Запись: Bhaktivedanta Book Trust, CC BY-SA 3.0, Wikimedia Commons; дана отрывком. Фильм открыт для всех на условиях CC BY-SA 4.0"])],
en=[("End of Part Four",["From Hamburg he flies to London"]),
("Words and events",["Śrīla Prabhupāda-līlāmṛta, Volume 1, chapter 29","Volume 2, chapters 57–59, 61, 62. Satsvarūpa dāsa Goswami"]),
("Original photographs",["Śrīla Prabhupāda, Columbus, May 12, 1969, two photographs. A. V. Shirk, Columbus Metropolitan Library","Los Angeles, 1974. Charles O’Rear, DOCUMERICA, US National Archives","Commonwealth Pier, 1927. Thomas E. Marr & Son","Montreal, 1967. The Webhamster, CC BY-SA 2.0; Hamburg, 1969. Xocolatl","West Virginia, 2015. Nyttend"]),
("Depth, light and sound",["Relief and surface of the Earth: NASA Blue Marble, Terrain Tiles, Natural Earth","The airplane, the printing press, the lamp and the ocean were computed for this film","Sung by Śrīla Prabhupāda. “Yaśomatī-nandana,” Śrīla Bhaktivinoda Ṭhākura","Recording: Bhaktivedanta Book Trust, CC BY-SA 3.0, Wikimedia Commons; excerpt. The film is open to everyone under CC BY-SA 4.0"])])
