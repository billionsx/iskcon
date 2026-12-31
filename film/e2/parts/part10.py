# часть 10. Последний урок. Тихая: без мриданги, медленный свет
from kinds import K,tally
import routes_data as RD
S=lambda i,D,kind,**k: dict(id=i,dur=D,kind=kind,**k)
SUN=dict(sun_el=2.4,sun_az=182,csun=(9,4.4,2.0),zen=(.07,.10,.20),hor=(.46,.30,.24),glow=(1.9,.85,.38),deep=(.004,.015,.024),amp=.5)
SOFT=dict(sun_el=4.5,sun_az=182,csun=(8,5.0,3.0),zen=(.09,.14,.27),hor=(.52,.40,.35),glow=(1.3,.72,.42),deep=(.006,.020,.028),amp=.32)
SH=[
S('01',16,'tour',name='p10_mela',pos=K((-.10,-.04,.08),(.10,.05,-.45)),zoom=1.08),
S('02',12,'sea',look=SOFT,eye=(0,3.2,0),tgt=(-100,9.5,0),seed=121),
S('03',18,'snow',eye=K((.8,1.6,4.2),(1.2,1.3,4.8))),
S('04',13,'tour',name='p7_yamuna',pos=K((.22,.09,-.40),(0,.03,.06)),zoom=1.12,hz=.0002),
S('05',14,'shelf',count=84.,eye=K((-.25,.55,1.45),(.45,.62,1.95)),tgt=K((-.20,.58,-.1),(.05,.50,-.1))),
S('06',15,'tour',name='p7_kbmandir',pos=K((.12,.05,-.42),(-.10,.02,.06)),zoom=1.10),
S('07',18,'diya',eye=K((-1.0,.80,3.0),(-2.1,.50,2.6))),
S('08',14,'plane',mode='night',eye=K((26,8,34),(12,4,40)),tgt=(3,0,0),fov=38),
S('09',15,'books',eye=K((-2.15,.62,1.75),(-1.45,1.25,2.35))),
S('10',16,'tour',name='p7_juhu',pos=K((.15,.08,-.44),(-.17,.02,.06)),zoom=1.12,snd=dict(sea=.4)),
S('11',16,'earth',route=[[72.84,19.05],[73.2,22.3],[75.8,25.2],[77.67,27.5]],land=1,follow=True,cam=K((13,22,40),(9,8,44)),sun=K((95,20),(60,22)),go=K(.02,.985,'ez'),places=[('bom',72.84,19.05),('vri',77.67,27.55)]),
S('12',14,'press',eye=K((1.02,1.75,2.55),(.75,2.15,2.1)),tgt=K((-.10,.75,.2),(-.1,.85,-.1)),speed=.6),
S('13',17,'lamp',eye=K((.75,1.05,2.95),(.10,1.22,2.45))),
S('14',17,'kartals',eye=K((-.1,1.35,2.45),(.55,1.15,2.7)),hits=[3.0,7.5,12.0]),
S('15',15,'tour',name='p10_govardhan',pos=K((-.08,-.04,.08),(.08,.04,-.42)),zoom=1.08),
S('16',16,'routes',cam=K((78,24,140,0,80),(60,26,120,0,76)),go=K(.999,1.,'lin'),sun=K((70,22),(40,24))),
S('17',22,'diya',eye=K((-2.1,.50,2.6),(-1.6,.62,2.8))),
S('18',13,'tour',name='p10_samadhi',pos=K((-.08,-.05,.08),(.08,.05,-.42)),zoom=1.08),
S('19',17,'tour',name='p10_mayapur',pos=K((-.10,-.04,.08),(.10,.05,-.45)),zoom=1.08),
S('20',26,'sea',credits=True,look=SUN,eye=(0,3.4,0),tgt=(-100,9.0,0),seed=127),
]
N='Шрила Прабхупада';E='Śrīla Prabhupāda'
T=[
('01',2.2,14.8,110,700,'l',1350,dict(ru=("12 января 1977. Аллахабад, Кумбха-мела","В шатрах у слияния рек уже два миллиона паломников. «Но ведь моё единственное желание в том, чтобы как можно больше людей получили знание».",N+". Снимок 2014 года"),en=("January 12, 1977. Allahabad, the Kumbha-melā","Two million pilgrims have already camped where the rivers meet. “But my only ambition is that so many people can become enlightened.”",E+". Photographed in 2014"))),
('02',1.8,10.6,960,170,'t',1500,dict(ru=("Ачарья Широмани. Часть десятая","Последний урок"),en=("Acharya Shiromani. Part Ten","The Final Lesson"))),
('03',2.4,16.8,110,110,'l',1350,dict(ru=("20 марта 1977. Маяпур","Ему читают газету: суд Нью-Йорка признал движение подлинной религией. «Я бродил по улице. Никому не было до меня дела. Один, с книгами».",N+" о Нью-Йорке 1965 года"),en=("March 20, 1977. Māyāpur","The newspaper is read to him: a New York court calls the movement a bona fide religion. “Loitering in the street. Nobody cared for me. Alone carrying the books.”",E+", on New York in 1965"))),
('04',2.2,11.8,110,560,'l',1100,dict(ru=("18 мая 1977. Письмо из Вриндавана","«Теперь я вернулся домой, во Вриндаван».",N+". Ямуна, снимок 2011 года"),en=("May 18, 1977. A letter from Vṛndāvana","“Now I have come back to my home, Vrindavan.”",E+". The Yamunā, photographed in 2011"))),
('05',2.2,12.8,110,720,'l',1200,dict(ru=("27 мая 1977. Вриндаван","«Я не умру… Кто сделал что-то значительное, тот живёт вечно».",N),en=("May 27, 1977. Vṛndāvana","“So I am not going to die… One who has done something substantial, he lives forever.”",E))),
('06',2.2,13.8,110,720,'l',1250,dict(ru=("Июнь 1977. Вриндаван","Каждое утро он приходит к Божествам и сидит в кресле под деревом тамала во дворе храма.","Двор храма, снимок 2022 года"),en=("June 1977. Vṛndāvana","Every morning he comes to see the Deities and sits in his chair under the tamāla tree in the temple courtyard.","The courtyard, photographed in 2022"))),
('07',2.6,16.8,110,90,'l',1500,dict(ru=("14 июля 1977. Вриндаван, ученикам","«Я останусь вашим личным наставником, буду ли я рядом телесно или нет, так же как мой Гуру Махарадж лично наставляет меня».",N),en=("July 14, 1977. Vṛndāvana, to his disciples","“I shall remain your personal guidance, physically present or not physically, as I am getting personal guidance from my Guru Mahārāja.”",E))),
('08',2.2,12.8,110,110,'l',1150,dict(ru=("Август 1977. Из Дели в Лондон","Он снова отправляется на Запад. Самолёт садится через двадцать часов после вылета."),en=("August 1977. From Delhi to London","He sets out for the West once more. The plane lands twenty hours after takeoff."))),
('09',2.2,13.8,110,110,'l',1250,dict(ru=("Август 1977. Бхактиведанта-мэнор под Лондоном","Два часа ночи. Ему приносят только что напечатанные книги на итальянском, французском и голландском. «Вот моя жизнь!»",N),en=("August 1977. Bhaktivedanta Manor, near London","Two in the morning. New books are brought to him in Italian, French and Dutch. “This is my life.”",E))),
('10',2.2,14.8,110,110,'l',1350,dict(ru=("Сентябрь 1977. Бомбей, Джуху","Храм достраивают, и шум стройки его не беспокоит. О своих комнатах он говорит: «Я всё оставляю вам. Пользуйтесь».",N+". Джуху, снимок 2006 года"),en=("September 1977. Juhu, Bombay","The temple is being finished, and the noise of the work does not disturb him. Of his rooms he says: “I am leaving them for you to use.”",E+". Juhu, photographed in 2006"))),
('11',2.4,14.8,110,740,'l',1250,dict(ru=("2 октября 1977. Вриндаван","Последний переезд, поездом из Бомбея. «Вот вы и дома, Шрила Прабхупада». Он складывает ладони: «Спасибо»."),en=("October 2, 1977. Vṛndāvana","The last journey, by train from Bombay. “Now you are home, Śrīla Prabhupāda.” He folds his hands: “Thank you.”"))),
('12',2.0,12.8,110,110,'l',1250,dict(ru=("Октябрь 1977. Вриндаван","Привозят книги для Германии и Югославии: сто двадцать тысяч, шестьдесят тысяч, десять тысяч. «Тогда напечатай ещё».",N),en=("October 1977. Vṛndāvana","Books arrive for Germany and Yugoslavia: 120,000, 60,000, 10,000. “Then print more.”",E))),
('13',2.4,15.8,110,110,'l',1250,dict(ru=("Октябрь 1977. Вриндаван","Он продолжает диктовать «Шримад-Бхагаватам». Раньше он работал один, теперь двери открыты для всех. «Я не могу без вас жить».",N),en=("October 1977. Vṛndāvana","He goes on dictating Śrīmad-Bhāgavatam. He used to work alone, now everyone may come. “I cannot live without your company.”",E))),
('14',2.4,15.8,110,90,'l',1450,dict(ru=("Октябрь 1977. Вриндаван, ночь","«Как ты думаешь, наше Движение будет существовать без меня?» «Пока мы искренни и продолжаем повторять Харе Кришна и следовать принципам».",N+" и Гирирадж Свами"),en=("October 1977. Vṛndāvana, night","“Do you think this movement can go on without me?” “As long as we are sincere and go on chanting Hare Kṛṣṇa and follow the principles.”",E+" and Girirāja Swami"))),
('15',2.2,13.8,110,700,'l',1350,dict(ru=("Октябрь 1977. Вриндаван","Ученик говорит, что чувствует его присутствие в наставлениях. «Это и есть моё истинное присутствие. Физическое присутствие не так важно».",N+". Говардхан, снимок 2017 года"),en=("October 1977. Vṛndāvana","A disciple says he feels his presence in his instructions. “That is the real presence. Physical presence is not important.”",E+". Govardhana, photographed in 2017"))),
('16',2.4,14.8,110,740,'l',1200,dict(ru=("Октябрь 1977. Вриндаван","«Я ни минуты не тратил понапрасну. Я старался изо всех сил и в какой-то мере достиг успеха».",N),en=("October 1977. Vṛndāvana","“I didn’t waste a single moment. I tried my best, and it has been successful to some extent.”",E))),
('17',4.0,20.4,110,90,'l',1500,dict(ru=("14 ноября 1977. Вриндаван, половина восьмого вечера","В своей комнате в Кришна-Баларам Мандире, среди учеников, поющих святое имя, Шрила Прабхупада завершает свой земной путь."),en=("November 14, 1977. Vṛndāvana, 7:30 in the evening","In his room at the Krishna-Balaram Mandir, with his disciples chanting the holy name, Śrīla Prabhupāda completes his journey in this world."))),
('18',2.4,11.8,110,800,'l',1600,dict(ru=("Вриндаван","Его самадхи у Кришна-Баларам Мандира.","Снимок 2019 года"),en=("Vṛndāvana","His samādhi at the Krishna-Balaram Mandir.","Photographed in 2019"))),
('19',2.4,15.6,110,700,'l',1300,dict(ru=("После 1977","Ученики продолжают начатое им дело. Он присутствует в своих книгах и наставлениях, и святое имя звучит дальше.","Маяпур, снимок 2013 года"),en=("After 1977","His disciples carry on his mission. He is present in his books and instructions, and the holy name goes on.","Māyāpur, photographed in 2013"))),
]
LAB=dict(ru=dict(bom='Бомбей',vri='Вриндаван'),en=dict(bom='Bombay',vri='Vṛndāvana'))
TITLE=dict(ru='Ачарья Широмани. Часть десятая. Последний урок',en='Acharya Shiromani. Part Ten. The Final Lesson')
MOOD=dict(sa=130.81,scale='shivranjani',phr=.6,mrid=0)
CR=dict(
ru=[("Парампара продолжается",["Через учеников Шрилы Прабхупады и учеников его учеников"]),
("Слова и события",["«Шрила Прабхупада-лиламрита», главы 51–55. Сатсварупа дас Госвами","Записи бесед, 1977 год; письмо, 18 мая 1977"]),
("Подлинные снимки",["Самадхи, Вриндаван, 2019. Cinosaur, CC BY-SA 4.0; Маяпур, 2013. Joydeep, CC BY-SA 3.0","Аллахабад, Магх-мела, 2014. Adam Jones, CC BY-SA 2.0; Говардхан, 2017. Ekabhishek, CC BY-SA 4.0","Ямуна, 2011. Ekabhishek, CC BY-SA 3.0; Джуху, 2006. Rakesh, CC BY-SA 2.0","Кришна-Баларам Мандир, 2022. Goutam1962, CC BY-SA 4.0"]),
("Объём, свет и звук",["Рельеф и поверхность Земли: NASA Blue Marble, Terrain Tiles, Natural Earth","Лампады, книги, маршруты и океан рассчитаны для этого фильма","Поёт Шрила Прабхупада. «Яшомати-нандана», Шрила Бхактивинода Тхакур","Запись: Bhaktivedanta Book Trust, CC BY-SA 3.0, Wikimedia Commons; дана отрывком. Фильм открыт для всех на условиях CC BY-SA 4.0"])],
en=[("The Paramparā Continues",["Through the disciples of Śrīla Prabhupāda and the disciples of his disciples"]),
("Words and events",["Śrīla Prabhupāda-līlāmṛta, chapters 51–55. Satsvarūpa dāsa Goswami","Recorded conversations, 1977; letter, May 18, 1977"]),
("Original photographs",["The samādhi, Vṛndāvana, 2019. Cinosaur, CC BY-SA 4.0; Māyāpur, 2013. Joydeep, CC BY-SA 3.0","Allahabad, the Magh-melā, 2014. Adam Jones, CC BY-SA 2.0; Govardhana, 2017. Ekabhishek, CC BY-SA 4.0","The Yamunā, 2011. Ekabhishek, CC BY-SA 3.0; Juhu, 2006. Rakesh, CC BY-SA 2.0","Krishna-Balaram Mandir, 2022. Goutam1962, CC BY-SA 4.0"]),
("Depth, light and sound",["Relief and surface of the Earth: NASA Blue Marble, Terrain Tiles, Natural Earth","The lamps, the books, the routes and the ocean were computed for this film","Sung by Śrīla Prabhupāda. “Yaśomatī-nandana,” Śrīla Bhaktivinoda Ṭhākura","Recording: Bhaktivedanta Book Trust, CC BY-SA 3.0, Wikimedia Commons; excerpt. The film is open to everyone under CC BY-SA 4.0"])])
