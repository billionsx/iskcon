# часть 8. Пожалуйста, распространяйте книги
from kinds import K,tally
S=lambda i,D,kind,**k: dict(id=i,dur=D,kind=kind,**k)
SUN=dict(sun_el=2.4,sun_az=182,csun=(9,4.4,2.0),zen=(.07,.10,.20),hor=(.46,.30,.24),glow=(1.9,.85,.38),deep=(.004,.015,.024),amp=.5)
DAY=dict(sun_el=17,sun_az=182,csun=(7,5.6,4.2),zen=(.12,.21,.38),hor=(.58,.55,.54),glow=(.7,.5,.36),deep=(.010,.030,.036),amp=.62)
F=dict(pos=K((-.03,0,.06),(.03,.01,-.32)),zoom=1.05)
C7=K([(0,0.),(1.5,3.),(13,60.)]);C15=K([(0,11.),(3.5,11.),(10,17.)]);C18=K((84.,84.))
SH=[
S('01',13,'tour',name='p8_book_smile_side',**F),
S('02',11,'books',eye=K((-1.45,1.25,2.35),(-2.15,.62,1.75))),
S('03',15,'tour',name='p8_book_talk',pos=K((-.06,-.02,.08),(.06,.03,-.42)),zoom=1.06),
S('04',13,'press',eye=K((1.02,1.75,2.55),(.75,2.15,2.1)),tgt=K((-.10,.75,.2),(-.1,.85,-.1)),speed=1.0),
S('05',13,'tour',name='p8_press',pos=K((-.10,-.05,.08),(.10,.05,-.55)),zoom=1.10,snd=dict(press=.35)),
S('06',15,'lamp',eye=K((.75,1.05,2.95),(.10,1.22,2.45))),
S('07',14,'shelf',count=C7,eye=K((-.35,.50,1.25),(.30,.62,1.75)),tgt=K((-.35,.66,-.1),(.02,.50,-.1))),
S('08',15,'tour',name='p8_library',pos=K((-.10,-.04,.08),(.10,.05,-.50)),zoom=1.08),
S('09',17,'tour',name='p8_studio74',pos=K((-.08,.02,.08),(.08,.0,-.42)),zoom=1.06),
S('10',14,'tour',name='p8_presses64',pos=K((-.10,-.05,.08),(.10,.05,-.60)),zoom=1.10,snd=dict(press=.35)),
S('11',14,'earth',cam=K((-100,20,64,0,40),(-20,24,58,0,42)),sun=K((-60,18),(-10,20))),
S('12',26,'sea',look=DAY,eye=(0,3.2,0),tgt=(-100,9.5,0),seed=91),
S('13',13,'press',eye=K((.75,2.15,2.1),(1.02,1.75,2.55)),tgt=K((-.1,.85,-.1),(-.10,.75,.2)),speed=1.4),
S('14',16,'type',text='IT IS DONE',t1=2.0,step=.55),
S('15',15,'shelf',count=C15,eye=K((-.20,.60,1.05),(-.05,.62,1.35)),tgt=K((-.20,.70,-.1),(-.05,.60,-.1)),counter=tally(C15,15,'томов','volumes')),
S('16',16,'snow',eye=K((1.2,1.3,4.8),(.8,1.6,4.2))),
S('17',16,'sea',look=SUN,eye=(0,3.2,0),tgt=(-100,9.5,0),seed=95),
S('18',16,'shelf',count=84.,eye=K((.55,.62,1.95),(-.25,.55,1.45)),tgt=K((.05,.50,-.1),(-.20,.58,-.1))),
S('19',22,'sea',credits=True,look=SUN,eye=(0,3.4,0),tgt=(-100,9.0,0),seed=97),
]
N='Шрила Прабхупада';E='Śrīla Prabhupāda'
T=[
('01',2.0,11.8,1240,380,'l',580,dict(ru=("5 января 1972. Письмо из Бомбея","«Всегда думай о том, где ещё можно распространять мои книги».",N+". Цинциннати, снимок 1973 года"),en=("January 5, 1972. A letter from Bombay","“You should always think of new outlets for distributing my books.”",E+". Cincinnati, photographed in 1973"))),
('02',1.6,9.8,960,100,'t',1700,dict(ru=("Ачарья Широмани. Часть восьмая","Пожалуйста, распространяйте книги"),en=("Acharya Shiromani. Part Eight","Please Distribute Books"))),
('03',2.2,13.8,110,700,'l',1300,dict(ru=("Декабрь 1972. Лос-Анджелес","Первый рождественский марафон. За три дня один храм распространяет почти восемнадцать тысяч книг и журналов.","Цинциннати, снимок 1973 года"),en=("December 1972. Los Angeles","The first Christmas marathon. In three days one temple distributes almost eighteen thousand books and magazines.","Cincinnati, photographed in 1973"))),
('04',2.0,11.8,110,110,'l',1200,dict(ru=("9 января 1973. Письмо из Бомбея","«Сам я не делаю ничего особенного, но те, кто помогает мне, действуют от чистого сердца».",N),en=("January 9, 1973. A letter from Bombay","“…not that personally I have done anything wonderful, but that because those who are helping me are sincere.”",E))),
('05',2.0,11.8,110,740,'l',1350,dict(ru=("3 августа 1973. Из письма","«Распространение книг, вне всякого сомнения, является самым важным из всего, что мы делаем».",N+". Гаага, снимок 1973 года"),en=("August 3, 1973. From a letter","“There is no doubt about it, to distribute books is our most important activity.”",E+". The Hague, photographed in 1973"))),
('06',2.2,13.8,110,110,'l',1250,dict(ru=("1973–1974. Час ночи","Он встаёт в час ночи и работает два-три часа. За восемнадцать месяцев готова рукопись всей «Чайтанья-чаритамриты»."),en=("1973–1974. One in the morning","He rises at one in the morning and works two or three hours. In eighteen months the whole manuscript of Caitanya-caritāmṛta is complete."))),
('07',2.2,12.8,110,720,'l',1250,dict(ru=("Январь 1974. Лос-Анджелес, лекция","«Поэтому мы так настаиваем: пожалуйста, распространяйте книги, распространяйте книги, распространяйте книги».",N),en=("January 1974. Los Angeles, a lecture","“Therefore, we are stressing so much, please distribute books, distribute books, distribute books.”",E))),
('08',2.2,13.8,110,700,'l',1350,dict(ru=("8 августа 1974. Письмо из Вриндавана","Ученики предлагают полные собрания университетам. «Попытайтесь довести количество заказов от библиотек до пятидесяти тысяч».",N+". Читальный зал, снимок 1974 года"),en=("August 8, 1974. A letter from Vṛndāvana","His disciples offer full sets to universities. “Try to increase it up to fifty thousand such orders from the libraries.”",E+". A reading room, photographed in 1974"))),
('09',2.2,15.8,110,110,'l',860,dict(ru=("Сентябрь 1974. Письмо из Вриндавана","«Это единственная отрада моей жизни. Когда я слышу, как замечательно мои ученики распространяют книги, я становлюсь бодрым и энергичным, как юноша».",N+". Германия, июнь 1974"),en=("September 1974. A letter from Vṛndāvana","“This is the only solace of my life. When I hear that my books are selling so nicely, I become energetic like a young man.”",E+". Germany, June 1974"))),
('10',2.0,12.8,110,740,'l',1350,dict(ru=("Конец 1974. США","За год: около 387 000 книг в твёрдом переплёте и почти четыре миллиона журналов.","Типография, снимок 1964 года"),en=("End of 1974. United States","In one year: about 387,000 hardbound books and almost four million magazines.","A printing hall, photographed in 1964"))),
('11',2.2,12.8,110,740,'l',1300,dict(ru=("20 июня 1975. Лос-Анджелес","«Печатайте как можно больше книг на всех языках земли. Распространяйте их по всему миру».",N),en=("June 20, 1975. Los Angeles","“Print as many books as possible in as many languages as possible, and distribute throughout the whole world.”",E))),
('12',2.0,13.4,110,110,'l',1250,dict(ru=("21 июня 1975. Лос-Анджелес, пляж Венис","Семнадцать томов «Чайтанья-чаритамриты» ещё не изданы. «Я думаю, их можно издать за два месяца».",N),en=("June 21, 1975. Venice Beach, Los Angeles","Seventeen volumes of Caitanya-caritāmṛta are still unpublished. “So I think they can be printed in two months.”",E))),
('12',14.6,24.8,110,110,'l',1100,dict(ru=("Ученики говорят, что это невозможно","«„Невозможно“ это слово из лексикона дураков».",N),en=("His disciples say it is impossible","“Impossible is a word found in the fool’s dictionary.”",E))),
('13',2.0,11.8,110,110,'l',1250,dict(ru=("Лето 1975. Лос-Анджелес","Издательство работает день и ночь. В два-три часа ночи люди засыпают прямо за столами."),en=("Summer 1975. Los Angeles","The press works around the clock. At two or three in the morning people fall asleep at their desks."))),
('14',2.4,14.8,110,90,'l',1500,dict(ru=("21 августа 1975. Телеграмма из Лос-Анджелеса","«Последний том „Чайтанья-чаритамриты“ сегодня сдаётся в типографию. Вашей милостью и божественным повелением свершилось».","Рамешвара дас"),en=("August 21, 1975. A telegram from Los Angeles","“The last volume of Caitanya-caritāmṛta is leaving today for the printer. By your mercy and divine order it is done.”","Rāmeśvara dāsa"))),
('15',2.2,13.8,110,720,'l',1150,dict(ru=("31 августа 1975. Вриндаван","В день его явления привозят последние шесть томов. «В этом успех нашей миссии».",N),en=("August 31, 1975. Vṛndāvana","On his appearance day the final six volumes arrive. “That is the success of our mission.”",E))),
('16',2.2,14.8,110,110,'l',1300,dict(ru=("Ноябрь 1975. Чикаго","Метель, дороги стоят, а преданные раздают больше двух тысяч книг за день. «Преданные санкиртаны очень, очень дороги Кришне».",N),en=("November 1975. Chicago","A blizzard, the roads are jammed, and the devotees distribute over two thousand books in a day. “The sankirtana devotees are very, very dear to Krsna.”",E))),
('17',2.2,14.8,110,110,'l',1300,dict(ru=("10 мая 1976. Гонолулу","Проработав всю ночь до пяти утра, он завершает Седьмую песнь «Шримад-Бхагаватам». «Я всего лишь смиренный слуга своего духовного учителя».",N),en=("May 10, 1976. Honolulu","He works all night until five in the morning and completes the Seventh Canto of Śrīmad-Bhāgavatam. “I am simply a humble servant of my spiritual master.”",E))),
('18',2.4,14.6,110,720,'l',1350,dict(ru=("1976. Америка","«В течение следующих десяти тысяч лет мои книги будут сводом законов, по которым будет жить всё человечество».",N),en=("1976. America","“My books will be the lawbooks for human society for the next ten thousand years.”",E))),
]
LAB=dict(ru={},en={})
TITLE=dict(ru='Ачарья Широмани. Часть восьмая. Пожалуйста, распространяйте книги',en='Acharya Shiromani. Part Eight. Please Distribute Books')
MOOD=dict(sa=146.83,scale='yaman',phr=.8,mrid=.4)
CR=dict(
ru=[("Конец восьмой части",["Его книги читают на всех континентах"]),
("Слова и события",["«Шрила Прабхупада-лиламрита», главы 45, 47, 48, 50. Сатсварупа дас Госвами","«Трансцендентный дневник», том 1, глава 2. Хари-шаури дас","Письма Шрилы Прабхупады, 1972–1975"]),
("Подлинные снимки",["Шрила Прабхупада, Германия, июнь 1974. Christian Jansen, CC BY 3.0","Цинциннати, 1973, два снимка. Tom Hubbard, DOCUMERICA, US National Archives","Гаага, 1973, и читальный зал, 1974. Rob Mieremet, Anefo, Nationaal Archief","Типография, 1964. Joop van Bilsen, Anefo, Nationaal Archief"]),
("Объём, свет и звук",["Поверхность Земли: NASA Blue Marble, Terrain Tiles, Natural Earth","Печатный станок, книги, снег и океан рассчитаны для этого фильма","Поёт Шрила Прабхупада. «Яшомати-нандана», Шрила Бхактивинода Тхакур","Запись: Bhaktivedanta Book Trust, CC BY-SA 3.0, Wikimedia Commons; дана отрывком. Фильм открыт для всех на условиях CC BY-SA 4.0"])],
en=[("End of Part Eight",["His books are read on every continent"]),
("Words and events",["Śrīla Prabhupāda-līlāmṛta, chapters 45, 47, 48, 50. Satsvarūpa dāsa Goswami","A Transcendental Diary, Volume 1, chapter 2. Hari-śauri dāsa","Letters of Śrīla Prabhupāda, 1972–1975"]),
("Original photographs",["Śrīla Prabhupāda, Germany, June 1974. Christian Jansen, CC BY 3.0","Cincinnati, 1973, two photographs. Tom Hubbard, DOCUMERICA, US National Archives","The Hague, 1973, and a reading room, 1974. Rob Mieremet, Anefo, Nationaal Archief","A printing hall, 1964. Joop van Bilsen, Anefo, Nationaal Archief"]),
("Depth, light and sound",["Surface of the Earth: NASA Blue Marble, Terrain Tiles, Natural Earth","The printing press, the books, the snow and the ocean were computed for this film","Sung by Śrīla Prabhupāda. “Yaśomatī-nandana,” Śrīla Bhaktivinoda Ṭhākura","Recording: Bhaktivedanta Book Trust, CC BY-SA 3.0, Wikimedia Commons; excerpt. The film is open to everyone under CC BY-SA 4.0"])])
