# часть 5. Лондон: мечта сбылась
from kinds import K,tally
S=lambda i,D,kind,**k: dict(id=i,dur=D,kind=kind,**k)
NIGHT=dict(sun_el=2.2,sun_az=178,csun=(8,4.2,2.0),zen=(.05,.08,.17),hor=(.38,.27,.24),glow=(1.6,.75,.38),deep=(.004,.013,.020),amp=.6)
SH=[
S('01',13,'earth',route=[[-73.6,45.5],[-0.12,51.5]],arc=1,plane=.045,follow=True,cam=K((38,40,38),(17,14,46)),sun=K((-70,24),(-30,24)),go=K(.02,.985,'ez'),places=[('mon',-73.6,45.5),('lon',-0.12,51.5)]),
S('02',11,'plane',mode='sunset',eye=K((30,3,44),(46,7,28)),tgt=(0,.5,0)),
S('03',12,'tour',name='p5_trafalgar66',pos=K((-.16,.02,.05),(.13,.05,-.34)),zoom=1.12),
S('04',13,'tour',name='p5_whitehall69',pos=K((-.26,.03,.09),(.23,.12,-.66)),zoom=1.12),
S('05',14,'tour',name='p5_heathrow69',pos=K((-.30,.03,.12),(.24,.10,-.80)),zoom=1.12),
S('06',15,'tour',name='p5_karatals72',pos=K((-.10,.0,.10),(.10,.02,-.55)),zoom=1.08),
S('07',17,'lamp',eye=K((.75,1.05,2.95),(.10,1.22,2.45))),
S('08',15,'sheet',name='p5_map1892',eye=K((560,900,1420),(1330,430,1240)),tgt=K((900,0,640),(1150,0,720)),fov=34,sun=K((26,210),(20,240)),csun=(2.35,1.85,1.25)),
S('09',13,'tour',name='p5_conway',pos=K((.12,-.5,.05),(-.10,.18,-.75)),pitch=K(1.5,0),zoom=1.12),
S('10',14,'press',eye=K((1.02,1.75,2.55),(.75,2.15,2.1)),tgt=K((-.10,.75,.2),(-.1,.85,-.1)),speed=1.0),
S('11',13,'tour',name='p5_burypl',pos=K((-.32,.04,.09),(.28,.13,-.85)),zoom=1.12),
S('12',15,'tour',name='p5_museum',pos=K((-.8,-.3,-.6),(.8,-.1,-3.2)),zoom=1.42),
S('13',11,'kartals',eye=K((.55,1.15,2.7),(-.1,1.35,2.45)),hits=[1.6,4.6,7.6]),
S('14',17,'diya',eye=K((-2.1,.50,2.6),(-1.0,.80,3.0))),
S('15',14,'plane',mode='night',eye=K((26,8,34),(12,4,40)),tgt=(3,0,0),fov=38),
S('16',22,'sea',credits=True,look=NIGHT,eye=(0,3.4,0),tgt=(-100,9.0,0),seed=20),
]
import json,os;THAMES=json.load(open(os.path.join(os.path.dirname(__file__),'thames.json')))
SH[7]['water']=THAMES;SH[7]['redo']=0
N='Шрила Прабхупада';E='Śrīla Prabhupāda'
T=[
('01',2.6,12.0,110,780,'l',1150,dict(ru=("Август 1968. Монреаль","Три молодые семьи учеников едут в Лондон, чтобы открыть там храм."),en=("August 1968. Montreal","Three young married couples, his disciples, leave for London to open a temple there."))),
('02',1.6,9.8,960,170,'t',1500,dict(ru=("Ачарья Широмани. Часть пятая","Лондон: мечта сбылась"),en=("Acharya Shiromani. Part Five","London: A Dream Fulfilled"))),
('04',2.0,12.0,110,700,'l',1250,dict(ru=("Август 1969. Лондон","Выходит пластинка «Hare Krishna Mantra». В первый день продано семьдесят тысяч экземпляров.","Уайтхолл, снимок 1969 года"),en=("August 1969. London","The record Hare Krishna Mantra is released. Seventy thousand copies are sold the first day.","Whitehall, photographed in 1969"))),
('03',1.8,11.0,110,700,'l',1250,dict(ru=("27 июля 1969. Лондон","Первая Ратха-ятра в Лондоне идёт от Мраморной арки до Трафальгарской площади.","Трафальгарская площадь, снимок 1966 года"),en=("July 27, 1969. London","London’s first Ratha-yātrā goes from Marble Arch to Trafalgar Square.","Trafalgar Square, photographed in 1966"))),
('05',2.2,12.8,110,110,'l',1000,dict(ru=("11 сентября 1969. Лондон, аэропорт Хитроу","«Я пытаюсь учить тому, о чём вы забыли».",N),en=("September 11, 1969. London, Heathrow Airport","“I am trying to teach what you have forgotten.”",E))),
('05',2.6,12.8,110,990,'l',900,dict(ru=("Хитроу, снимок апреля 1969 года",""),en=("Heathrow, photographed in April 1969",""))),
('06',2.4,13.8,110,110,'l',900,dict(ru=("11 сентября 1969. Репортёрам","«Вы можете прийти ко мне с любой чепухой, и я докажу вам, что Бог есть».",N),en=("September 11, 1969. To the reporters","“Any nonsense can come to me. I shall prove that there is God.”",E))),
('06',2.8,13.8,110,990,'l',900,dict(ru=("Шрила Прабхупада, снимок 1972 года, Амстердам",""),en=("Śrīla Prabhupāda, photographed in Amsterdam, 1972",""))),
('07',4.0,15.8,110,110,'l',1000,dict(ru=("Сентябрь 1969. Имение Титтенхёрст","Он живёт в маленькой сырой комнате во флигеле для слуг. Около часа ночи встаёт и диктует книгу «Кришна»."),en=("September 1969. The Tittenhurst estate","He lives in a small, damp room in the servants’ quarters. At about one in the morning he rises and dictates the book Kṛṣṇa."))),
('08',3.0,13.8,110,760,'l',1200,dict(ru=("Осень 1969. У Темзы","«Это же просто канал! Я-то думал, что она больше, чем Ганга».",N+". Лондон на карте конца XIX века"),en=("Autumn 1969. By the Thames","“It’s only a canal. In my mind I thought it was bigger than the Ganges.”",E+". London on a map of the late 19th century"))),
('09',2.0,11.8,110,740,'l',1250,dict(ru=("Осень 1969. Конвей-холл","«Если вы продаёте бриллианты, не ожидайте, что за ними выстроится очередь».",N+". Конвей-холл, снимок 2024 года"),en=("Autumn 1969. Conway Hall","“When you are selling diamonds, you don’t expect many customers.”",E+". Conway Hall, photographed in 2024"))),
('10',2.6,12.8,110,110,'l',1050,dict(ru=("Осень 1969. Книга «Кришна»","На издание нужно около 19 000 долларов. Их даёт Джордж Харрисон, он же пишет предисловие."),en=("Autumn 1969. The book Kṛṣṇa","Printing will cost about $19,000. George Harrison gives it and writes the foreword."))),
('11',2.0,11.8,110,700,'l',1250,dict(ru=("Ноябрь 1969. Бери-плейс","«Мне не нужна комфортабельная квартира. Я хочу только одного: жить с преданными».",N+". Улица Бери-плейс, снимок 2019 года"),en=("November 1969. Bury Place","“I am not attached to a comfortable apartment. My attachment is to living in the association of devotees.”",E+". Bury Place, photographed in 2019"))),
('12',2.4,13.8,110,760,'l',1250,dict(ru=("14 декабря 1969. Лондон, Бери-плейс, 7","Рядом с Британским музеем открыт храм.","Британский музей, снимок 2009 года"),en=("December 14, 1969. 7 Bury Place, London","A temple opens near the British Museum.","The British Museum, photographed in 2009"))),
('13',1.6,9.8,110,110,'l',900,dict(ru=("14 декабря 1969","Божества получили имя Радха-Лондонишвара."),en=("December 14, 1969","The Deities are named Rādhā-Londonīśvara."))),
('14',2.4,15.8,110,90,'l',1400,dict(ru=("Мечта сбылась","За сто лет до этого Бхактивинода Тхакур мечтал о дне, когда сознание Кришны придёт в Англию. Этого же хотел Шрила Бхактисиддханта Сарасвати Тхакур Прабхупада."),en=("A dream fulfilled","A hundred years before, Bhaktivinoda Ṭhākura had hoped for the day when Kṛṣṇa consciousness would come to England. Śrīla Bhaktisiddhānta Sarasvatī Ṭhākura Prabhupāda had also desired it."))),
('15',2.2,12.8,110,110,'l',1150,dict(ru=("Декабрь 1969. Прощаясь с Лондоном","«Просто делай то, чему я тебя научил, и твоя жизнь станет совершенной».",N),en=("December 1969. Leaving London","“Simply practice what I have taught you, and your life will be perfect.”",E))),
]
LAB=dict(ru=dict(mon='Монреаль',lon='Лондон'),en=dict(mon='Montreal',lon='London'))
TITLE=dict(ru='Ачарья Широмани. Часть пятая. Лондон: мечта сбылась',en='Acharya Shiromani. Part Five. London: A Dream Fulfilled')
MOOD=dict(sa=138.59,scale='yaman',phr=.8,mrid=.25)
CR=dict(
ru=[("Конец пятой части",["21 декабря 1969 года Шрила Прабхупада улетел из Лондона в Бостон"]),
("Слова и события",["«Шрила Прабхупада-лиламрита», главы 29 и 30. Сатсварупа дас Госвами","Fifty Years of Hare Krishna in the UK. Деваки деви, журнал Back to Godhead, 2019"]),
("Подлинные снимки и карта",["Шрила Прабхупада, Амстердам, 28 июля 1972. W. Punt, Anefo, Nationaal Archief","Лондон, карта конца XIX века. Charles Baker & Co.","Уайтхолл, 1969. Markku Lepola, CC BY 4.0; Хитроу, 1969. Barry Lewis, CC BY 2.0","Трафальгарская площадь, 1966. Wilford Peloquin, CC BY 2.0; Конвей-холл, 2024. Daderot","Британский музей, 2009. Yair Haklai, CC BY-SA 4.0","Бери-плейс, 2019. Ethan Doyle White, CC BY-SA 4.0; снимки переведены в объём"]),
("Объём, свет и звук",["Рельеф и поверхность Земли: NASA Blue Marble, Terrain Tiles, Natural Earth","Самолёт, лампа, печатная машина и океан рассчитаны для этого фильма","Поёт Шрила Прабхупада. «Яшомати-нандана», Шрила Бхактивинода Тхакур","Запись: Bhaktivedanta Book Trust, CC BY-SA 3.0, Wikimedia Commons; дана отрывком. Фильм открыт для всех на условиях CC BY-SA 4.0"])],
en=[("End of Part Five",["On December 21, 1969, Śrīla Prabhupāda flew from London to Boston"]),
("Words and events",["Śrīla Prabhupāda-līlāmṛta, chapters 29 and 30. Satsvarūpa dāsa Goswami","Fifty Years of Hare Krishna in the UK. Devakī devī, Back to Godhead, 2019"]),
("Original photographs and map",["Śrīla Prabhupāda, Amsterdam, July 28, 1972. W. Punt, Anefo, Nationaal Archief","London, map of the late 19th century. Charles Baker & Co.","Whitehall, 1969. Markku Lepola, CC BY 4.0; Heathrow, 1969. Barry Lewis, CC BY 2.0","Trafalgar Square, 1966. Wilford Peloquin, CC BY 2.0; Conway Hall, 2024. Daderot","The British Museum, 2009. Yair Haklai, CC BY-SA 4.0","Bury Place, 2019. Ethan Doyle White, CC BY-SA 4.0; photographs rendered in depth"]),
("Depth, light and sound",["Relief and surface of the Earth: NASA Blue Marble, Terrain Tiles, Natural Earth","The airplane, the lamp, the press and the ocean were computed for this film","Sung by Śrīla Prabhupāda. “Yaśomatī-nandana,” Śrīla Bhaktivinoda Ṭhākura","Recording: Bhaktivedanta Book Trust, CC BY-SA 3.0, Wikimedia Commons; excerpt. The film is open to everyone under CC BY-SA 4.0"])])
