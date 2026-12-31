# часть 2. Бесценные дары
from kinds import K,tally
S=lambda i,D,kind,**k: dict(id=i,dur=D,kind=kind,**k)
DUSK=dict(sun_el=2.0,sun_az=183,csun=(8.6,4.2,1.9),zen=(.06,.09,.19),hor=(.44,.28,.22),glow=(1.9,.82,.36),deep=(.004,.014,.021),amp=.55)
MORN=dict(sun_el=12,sun_az=150,csun=(6,5,4),zen=(.14,.25,.45),hor=(.55,.60,.68),glow=(.5,.4,.3),amp=.3,deep=(.006,.022,.035))
F=dict(pos=K((-.10,.0,.10),(.10,.02,-.55)))
SH=[
S('01',14,'press',eye=K((1.02,1.75,2.55),(.75,2.15,2.1)),tgt=K((-.10,.75,.2),(-.1,.85,-.1)),speed=1.0),
S('02',11,'shore',name='manhattan64',look=MORN,eye=K((-6,5,0),(8,7,-20)),tgt=(0,40,-250),fov=36,mul=(1.3,1.0,.75)),
S('03',13,'tour',name='p2_skyline69',pos=K((-3.2,.2,1),(3.0,.8,-9)),zoom=1.12),
S('04',14,'tour',name='p2_69street73',pos=K((-.12,-.10,.08),(.12,.12,-.55)),zoom=1.12),
S('05',13,'lamp',eye=K((.75,1.05,2.95),(.10,1.22,2.45))),
S('06',21,'snow',eye=K((1.2,1.3,4.8),(.7,1.65,4.0))),
S('07',15,'shore',name='kesi',look=dict(sun_el=9,sun_az=205,csun=(5.2,3.6,2.2),zen=(.17,.24,.36),hor=(.60,.50,.43),glow=(.8,.5,.3),amp=.085,deep=(.040,.042,.036)),eye=K((6,2.6,-22),(20,1.7,-72)),tgt=K((8,17,-150),(33,24,-165)),mul=(1.42,1.2,1.),hk=.0004),
S('08',14,'books',eye=K((-2.15,.62,1.75),(-1.45,1.25,2.35))),
S('09',20,'tour',name='p2_bowery09',pos=K((-.12,-.05,.08),(.12,.08,-.55)),zoom=1.10,sat=.55),
S('10',16,'sheet',name='p2_map_manhattan',water=None,fold=.5,eye=K((980,1300,2500),(1010,520,1830)),tgt=K((880,0,1150),(880,0,1250)),fov=34,sun=K((26,215),(18,240)),csun=(2.3,1.8,1.2)),
S('11',18,'type',text='ISKCON',t1=2.0,step=.75),
S('12',14,'diya',eye=K((-2.1,.50,2.6),(-1.1,.78,2.95))),
S('13',14,'tour',name='p2_tompkins1910',**F,zoom=1.10),
S('14',14,'tour',name='p2_tree',pos=K((0,-1.0,.05),(0,.75,-.20)),zoom=1.06),
S('15',15,'kartals',eye=K((.55,1.15,2.7),(-.1,1.35,2.45)),hits=[2.0,5.0,8.0,11.0]),
S('16',22,'sea',credits=True,look=DUSK,eye=(0,3.4,0),tgt=(-100,9.0,0),seed=71),
]
N='Шрила Прабхупада';E='Śrīla Prabhupāda'
T=[
('01',2.2,12.8,110,110,'l',1150,dict(ru=("22 сентября 1965. Батлер, Пенсильвания. Местной газете","«Моя миссия заключается в том, чтобы возродить в людях сознание Бога».",N),en=("September 22, 1965. Butler, Pennsylvania. To the local newspaper","“My mission is to revive a people’s God consciousness.”",E))),
('02',1.6,9.8,960,170,'t',1500,dict(ru=("Ачарья Широмани. Часть вторая","Бесценные дары"),en=("Acharya Shiromani. Part Two","Matchless Gifts"))),
('03',2.0,11.8,110,110,'d',940,dict(ru=("8 ноября 1965. Нью-Йорк, письмо в Индию","«Я здесь и вижу огромное поле для деятельности, но что я могу сделать один, без людей и денег?»",N+". Нью-Йорк, конец 1960-х"),en=("November 8, 1965. New York, a letter to India","“I am here and see a good field for work, but I am alone, without men and money.”",E+". New York, late 1960s"))),
('04',2.2,12.8,110,700,'l',1350,dict(ru=("Ноябрь 1965. Западная 72-я улица, 143","Он находит дом для храма. Цена сто тысяч долларов, двадцать тысяч сразу. Из Индии отвечают, что денег не дадут.","69-я Западная улица, снимок 1973 года"),en=("November 1965. 143 West 72nd Street","He finds a house for a temple. The price is $100,000, with $20,000 in cash. The answer from India: no funds.","West 69th Street, photographed in 1973"))),
('05',2.6,11.8,110,110,'l',1000,dict(ru=("Конец 1965. Ответ на отказ","«Я не тот человек, который отступает перед трудностями».",N),en=("Late 1965. His reply to the refusal","“I’m not a man to be disappointed.”",E))),
('06',2.0,9.4,110,110,'l',1150,dict(ru=("22 января 1966. Нью-Йорк","На город обрушивается снежная буря. Он, как всегда, выходит на прогулку: тонкое дхоти, сверху пальто."),en=("January 22, 1966. New York","A snowstorm hits the city. He goes out for his walk as usual, in a thin dhotī under an overcoat."))),
('06',10.4,19.8,110,110,'l',1150,dict(ru=("Зима 1966. На скамье в парке","«Я не бедняк. Я богач. Храмы и книги уже есть. Они уже существуют, и только время отделяет нас от них».",N),en=("Winter 1966. On a park bench","“I am not a poor man, I am rich… There are temples and books, they are existing, they are there, but the time is separating us from them.”",E))),
('07',2.4,13.8,110,740,'l',1350,dict(ru=("Конец зимы 1966. Комната 307, лекция","«Сейчас я в Нью-Йорке, величайшем, великолепнейшем городе мира, но сердце моё всегда стремится во Вриндаван».",N),en=("Late winter 1966. Room 307, a lecture","“Here I am now sitting in New York, the world’s greatest city, such a magnificent city, but my heart is always hankering after that Vṛndāvana.”",E))),
('08',2.4,12.8,110,110,'l',1050,dict(ru=("Там же","«Вы спросите: „Тогда почему вы здесь?“ Потому что это мой долг. Я принёс для вас послание».",N),en=("The same lecture","“But then, ‘Why are you here?’ Now, because it is my duty. I have brought some message for you people.”",E))),
('09',2.0,9.2,110,740,'l',1250,dict(ru=("Апрель 1966. Нью-Йорк","Комнату 307 обокрали: унесли пишущую машинку и магнитофон. Он переезжает на чердак в Бауэри, 94.","Улица Бауэри, снимок 2009 года"),en=("April 1966. New York","Room 307 is broken into, and his typewriter and tape recorder are stolen. He moves to a loft at 94 Bowery.","The Bowery, photographed in 2009"))),
('09',10.2,18.8,110,740,'l',1250,dict(ru=("Июнь 1966. Бауэри, газетчику","«Да, впереди у нас долгий путь. Но я очень терпелив».",N),en=("June 1966. The Bowery, to a reporter","“Well, we have got a long way to go. But I am very patient.”",E))),
('10',2.6,14.8,110,690,'l',1350,dict(ru=("Конец июня 1966. Вторая авеню, 26","Друзья снимают ему магазинчик за 125 долларов в месяц и квартирку за 71. Над витриной старая вывеска: «Бесценные дары».","Нью-Йорк на карте 1879 года"),en=("End of June 1966. 26 Second Avenue","Friends rent him a storefront for $125 a month and a small apartment for $71. An old sign hangs over the window: Matchless Gifts.","New York on a map of 1879"))),
('11',2.2,16.8,110,110,'l',1250,dict(ru=("Июль 1966. Нью-Йорк","Зарегистрировано Международное общество сознания Кришны. В уставе семь целей. «Мы назовём наше общество ИСККОН».",N),en=("July 1966. New York","The International Society for Krishna Consciousness is incorporated. Its charter names seven purposes. “We shall call our society ISKCON.”",E))),
('12',2.4,12.8,110,90,'l',1300,dict(ru=("9 сентября 1966. Вторая авеню, 26","На следующий день после Джанмаштами он даёт первое посвящение. Одиннадцать учеников, одиннадцать чёток."),en=("September 9, 1966. 26 Second Avenue","The day after Janmāṣṭamī he gives the first initiation. Eleven disciples, eleven strands of beads."))),
('13',2.0,12.8,110,720,'l',1350,dict(ru=("9 октября 1966. Парк Томпкинс-сквер","Под большим деревом он поёт Харе Кришна несколько часов. Собирается больше ста человек. Назавтра об этом пишет «Нью-Йорк таймс».","Томпкинс-сквер, снимок около 1910 года"),en=("October 9, 1966. Tompkins Square Park","Under a large tree he chants Hare Kṛṣṇa for hours. More than a hundred people gather. The New York Times reports it the next day.","Tompkins Square, photographed around 1910"))),
('14',2.2,12.8,110,700,'l',1150,dict(ru=("Октябрь 1966. Ученикам","«Я уже старик, а вы молоды, и сделать это в ваших силах».",N+". То самое дерево, снимок 2008 года"),en=("October 1966. To his disciples","“I am an old man, but you are young, and you can do it.”",E+". The same tree, photographed in 2008"))),
('15',2.2,13.8,110,90,'l',1150,dict(ru=("Декабрь 1966. Студия у Таймс-сквер","Записана первая пластинка. «Даже ребёнок может принять участие в этом пении и танце, даже собака».",N),en=("December 1966. A studio near Times Square","The first record is made. “Even a child can take part in the chanting, or even a dog can take part in it.”",E))),
]
LAB=dict(ru={},en={})
TITLE=dict(ru='Ачарья Широмани. Часть вторая. Бесценные дары',en='Acharya Shiromani. Part Two. Matchless Gifts')
MOOD=dict(sa=130.81,scale='desh',phr=.75,mrid=.2)
CR=dict(
ru=[("Конец второй части",["В январе 1967 года Шрила Прабхупада впервые в жизни поднялся на борт самолёта"]),
("Слова и события",["«Шрила Прабхупада-лиламрита», главы 13–21. Сатсварупа дас Госвами"]),
("Подлинные снимки и карта",["Нижний Манхэттен, 1964. Roger W, CC BY-SA 2.0; конец 1960-х. Dada1960, CC BY-SA 4.0","69-я Западная улица, 1973. Suzanne Szasz, DOCUMERICA, US National Archives","Кеши-гхат, Вриндаван, 2015. Alexey Komarov, CC BY 3.0","Улица Бауэри, 2009. Patrick Nielsen Hayden, CC BY 2.0","Нью-Йорк, карта 1879 года. Root & Tinker, Library of Congress","Томпкинс-сквер, около 1910. Bain News Service, Library of Congress","Дерево Харе Кришна, 2008. David Shankbone, CC BY-SA 3.0; снимки переведены в объём"]),
("Объём, свет и звук",["Лампа, снег, пишущая и печатная машины и океан рассчитаны для этого фильма","Поёт Шрила Прабхупада. «Яшомати-нандана», Шрила Бхактивинода Тхакур","Запись: Bhaktivedanta Book Trust, CC BY-SA 3.0, Wikimedia Commons; дана отрывком. Фильм открыт для всех на условиях CC BY-SA 4.0"])],
en=[("End of Part Two",["In January 1967 Śrīla Prabhupāda boarded an airplane for the first time in his life"]),
("Words and events",["Śrīla Prabhupāda-līlāmṛta, chapters 13–21. Satsvarūpa dāsa Goswami"]),
("Original photographs and map",["Lower Manhattan, 1964. Roger W, CC BY-SA 2.0; late 1960s. Dada1960, CC BY-SA 4.0","West 69th Street, 1973. Suzanne Szasz, DOCUMERICA, US National Archives","Keśī-ghāṭa, Vṛndāvana, 2015. Alexey Komarov, CC BY 3.0","The Bowery, 2009. Patrick Nielsen Hayden, CC BY 2.0","New York, map of 1879. Root & Tinker, Library of Congress","Tompkins Square, around 1910. Bain News Service, Library of Congress","The Hare Krishna Tree, 2008. David Shankbone, CC BY-SA 3.0; photographs rendered in depth"]),
("Depth, light and sound",["The lamp, the snow, the typewriter, the press and the ocean were computed for this film","Sung by Śrīla Prabhupāda. “Yaśomatī-nandana,” Śrīla Bhaktivinoda Ṭhākura","Recording: Bhaktivedanta Book Trust, CC BY-SA 3.0, Wikimedia Commons; excerpt. The film is open to everyone under CC BY-SA 4.0"])])
