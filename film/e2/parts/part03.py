# часть 3. Новый Джаганнатха Пури
from kinds import K,tally
S=lambda i,D,kind,**k: dict(id=i,dur=D,kind=kind,**k)
SUN=dict(sun_el=2.4,sun_az=182,csun=(9,4.4,2.0),zen=(.07,.10,.20),hor=(.46,.30,.24),glow=(1.9,.85,.38),deep=(.004,.015,.024),amp=.5)
F=dict(pos=K((-.10,.0,.10),(.10,.02,-.55)))
SH=[
S('01',14,'plane',mode='day',eye=K((40,10,46),(20,5,52)),tgt=(1,0,0),fov=34),
S('02',11,'tour',name='p3_goldengate72',pos=K((-.10,-.04,.08),(.10,.04,-.45)),zoom=1.10),
S('03',13,'tour',name='p3_arrival',zoom=1.06,**F),
S('04',14,'tour',name='p3_haight06',pos=K((-.14,-.04,.10),(.14,.05,-.60)),zoom=1.10),
S('05',16,'tour',name='p3_jagannath_side',zoom=1.05,pos=K((-.03,0,.06),(.03,.01,-.34))),
S('06',16,'sheet',name='p3_map_sf',water=None,fold=.5,eye=K((1080,1500,2250),(1180,560,1500)),tgt=K((1080,0,900),(1160,0,840)),fov=34,sun=K((26,215),(18,240)),csun=(2.3,1.85,1.25)),
S('07',14,'diya',eye=K((-2.1,.50,2.6),(-1.1,.78,2.95))),
S('08',12,'sea',look=SUN,eye=(0,3.2,0),tgt=(-100,9.5,0),seed=33),
S('09',14,'kartals',eye=K((-.1,1.35,2.45),(.55,1.15,2.7)),hits=[2.0,5.0,8.0,11.0]),
S('10',17,'tour',name='jagannath_bbsr_side',zoom=1.02,pos=K((0,0,.05),(0,0,-.05))),
S('11',14,'tour',name='p3_stinson',pos=K((-.10,-.05,.08),(.10,.05,-.50)),zoom=1.10,snd=dict(sea=.5)),
S('12',12,'plane',mode='sunset',eye=K((46,7,28),(30,3,44)),tgt=(0,.5,0)),
S('13',14,'tour',name='p3_radhadamodar_side',pos=K((-.02,-.03,.05),(.02,.03,-.34)),zoom=1.05),
S('14',13,'lamp',eye=K((.75,1.05,2.95),(.10,1.22,2.45))),
S('15',13,'books',eye=K((-1.45,1.25,2.35),(-2.15,.62,1.75))),
S('16',14,'earth',route=[[139.7,35.7],[-122.4,37.6]],arc=1,plane=.045,follow=True,cam=K((40,150,36),(18,168,44)),sun=K((150,24),(-160,24)),go=K(.02,.985,'ez'),places=[('tok',139.7,35.7),('sf',-122.4,37.6)]),
S('17',13,'plane',mode='night',eye=K((26,8,34),(12,4,40)),tgt=(3,0,0),fov=38),
S('18',22,'sea',credits=True,look=SUN,eye=(0,3.4,0),tgt=(-100,9.0,0),seed=52),
]
N='Шрила Прабхупада';E='Śrīla Prabhupāda'
T=[
('01',2.2,12.8,110,110,'l',1150,dict(ru=("16 января 1967. Из Нью-Йорка в Сан-Франциско","Первый полёт в его жизни. «Дома похожи на спичечные коробки. Представляешь, как это выглядит с точки зрения Кришны?»",N),en=("January 16, 1967. From New York to San Francisco","His first flight. “The buildings look like matchboxes. Just imagine how it looks from Kṛṣṇa’s viewpoint.”",E))),
('02',1.6,9.8,960,800,'t',1500,dict(ru=("Ачарья Широмани. Часть третья","Новый Джаганнатха Пури"),en=("Acharya Shiromani. Part Three","New Jagannātha Purī"))),
('03',2.0,11.8,110,720,'l',980,dict(ru=("16 января 1967. Аэропорт Сан-Франциско","Он ещё не сказал ни слова, а пятьдесят человек уже встречают его цветами и поют Харе Кришна."),en=("January 16, 1967. San Francisco airport","He has not yet said a word, and fifty people are already greeting him with flowers and chanting Hare Kṛṣṇa."))),
('04',2.0,12.8,110,110,'l',1250,dict(ru=("29 января 1967. Сан-Франциско, зал «Авалон»","Зал полон молодёжи. «Эта мантра пришла из Индии. Она приведёт нас в духовный мир».",N+". Угол улиц Хейт и Эшбери, снимок 2006 года"),en=("January 29, 1967. Avalon Ballroom, San Francisco","The hall is filled with young people. “This chant comes from India. It will lead us to the spiritual world.”",E+". Haight and Ashbury, photographed in 2006"))),
('05',2.4,14.8,1140,350,'l',680,dict(ru=("Начало 1967. Сан-Франциско","Ученица приносит ему деревянную фигурку из магазина. «Ты принесла Господа Джаганнатху, Господа Вселенной».",N+". Снимок 1967 года"),en=("Early 1967. San Francisco","A disciple brings him a small wooden figure from an import store. “You have brought Lord Jagannātha, the Lord of the universe.”",E+". Photographed in 1967"))),
('06',2.8,14.8,110,700,'l',1400,dict(ru=("Начало 1967. Сан-Франциско","По этой фигурке вырезают Джаганнатху, Баладеву и Субхадру почти в метр высотой. Город, говорит он, можно будет назвать Новым Джаганнатха Пури.","Сан-Франциско на карте 1878 года"),en=("Early 1967. San Francisco","From it, three-foot Deities of Jagannātha, Balarāma, and Subhadrā are carved. The city, he says, could be renamed New Jagannātha Purī.","San Francisco on a map of 1878"))),
('07',2.4,12.8,110,90,'l',1350,dict(ru=("26 марта 1967. Фредерик-стрит, 518","В день явления Гауранги Махапрабху он устанавливает Господа Джаганнатху на алтарь маленького храма."),en=("March 26, 1967. 518 Frederick Street","On the appearance day of Gaurāṅga Mahāprabhu he installs Lord Jagannātha on the altar of the small storefront temple."))),
('08',2.0,10.8,110,110,'l',1100,dict(ru=("Весна 1967. На берегу океана","Вечер у костра, пение на закате. «Слава Тихому океану!»",N),en=("Spring 1967. The ocean shore","An evening by a bonfire, chanting at sunset. “All glories to the Pacific Ocean!”",E))),
('09',2.2,12.8,110,90,'l',1150,dict(ru=("Конец мая 1967. Нью-Йорк","Он тяжело заболевает. Ученики поют всю ночь и повторяют молитву: «Наш духовный учитель ещё не завершил свой труд»."),en=("End of May 1967. New York","He falls gravely ill. His disciples chant through the night and pray: “Our master has not finished his work.”"))),
('10',2.6,15.8,110,330,'l',590,dict(ru=("9 июля 1967. Сан-Франциско","Первая Ратха-ятра в Америке. Жёлтый грузовик с Господом Джаганнатхой едет к океану, за ним идут больше пятисот человек.","Бхубанешвар, 2014"),en=("July 9, 1967. San Francisco","The first Ratha-yātrā in America. A yellow truck carries Lord Jagannātha to the ocean. More than five hundred people follow.","Bhubaneswar, 2014"))),
('11',2.0,12.8,110,110,'l',1300,dict(ru=("Июль 1967. Стинсон-Бич","У океана он набирается сил. Со слезами он говорит: «Мой духовный учитель не был обыкновенным духовным учителем».",N+". Стинсон-Бич, снимок 2016 года"),en=("July 1967. Stinson Beach","By the ocean he regains his strength. In tears he says: “My spiritual master was no ordinary spiritual master.”",E+". Stinson Beach, photographed in 2016"))),
('12',2.0,10.8,110,110,'l',1000,dict(ru=("Июль 1967. Перед отъездом в Индию","«Повторяйте мантру Харе Кришна, и я всегда буду вместе с вами».",N),en=("July 1967. Before leaving for India","“Just go on chanting Hare Kṛṣṇa, and we will be packed up together.”",E))),
('13',2.2,12.8,110,350,'l',560,dict(ru=("Август 1967. Вриндаван","«Вриндаван только для вдохновения, настоящее поле нашей деятельности весь мир».",N+". Храм Шри Шри Радхи-Дамодары, снимок 2023 года"),en=("August 1967. Vṛndāvana","“Vrindaban is an inspiration only but our real field work is all over the world.”",E+". Śrī Śrī Rādhā-Dāmodara temple, photographed in 2023"))),
('14',2.6,11.8,110,110,'l',1000,dict(ru=("Август 1967. Ученикам в Америку","«Если даже я умру, вы моя надежда, и вы сделаете это».",N),en=("August 1967. To his disciples in America","“Even if I die you are my future hopes & you will do it.”",E))),
('15',2.2,11.8,110,110,'l',1100,dict(ru=("Декабрь 1967. Письмо из Калькутты","«Когда публикуется новая книга, я чувствую, будто завоевал целую империю».",N),en=("December 1967. A letter from Calcutta","“When one book is published I think I have conquered an empire.”",E))),
('16',2.4,12.8,110,760,'l',1250,dict(ru=("14 декабря 1967. Из Токио в Сан-Франциско","После десяти часов полёта он снова в Америке. Его встречают раковиной, гирляндами и пением."),en=("December 14, 1967. From Tokyo to San Francisco","After a ten-hour flight he is back in America, met with a conch shell, garlands, and chanting."))),
('17',2.0,11.8,110,110,'l',1100,dict(ru=("Декабрь 1967. По телефону в Нью-Йорк","«Я вернулся по милости Кришны, и теперь готов тебе служить».",N),en=("December 1967. By telephone to New York","“I have returned by the grace of Kṛṣṇa, and I am now fit to serve you.”",E))),
]
LAB=dict(ru=dict(tok='Токио',sf='Сан-Франциско'),en=dict(tok='Tokyo',sf='San Francisco'))
TITLE=dict(ru='Ачарья Широмани. Часть третья. Новый Джаганнатха Пури',en='Acharya Shiromani. Part Three. New Jagannātha Purī')
MOOD=dict(sa=146.83,scale='bhupali',phr=.8,mrid=.3)
CR=dict(
ru=[("Конец третьей части",["Первая Ратха-ятра прошла в Сан-Франциско. С тех пор колесницы Господа Джаганнатхи выходят по всему миру"]),
("Слова и события",["«Шрила Прабхупада-лиламрита», главы 22–27. Сатсварупа дас Госвами","Prabhupada at the Avalon Ballroom. Мукунда Госвами, журнал Back to Godhead"]),
("Подлинные снимки и карта",["Шрила Прабхупада, Сан-Франциско, 1967, два снимка. Мукунда Госвами, CC BY-SA 3.0","Золотые Ворота, 1972. Tomas Sennett, DOCUMERICA, US National Archives","Хейт-Эшбери, 2006. Daniel Schwen, CC BY-SA 2.5; Стинсон-Бич, 2016. Anthony Gibson","Храм Радхи-Дамодары, Вриндаван, 2023. Kridha20, CC BY-SA 4.0","Сан-Франциско, карта 1878 года. Currier & Ives, Library of Congress","Джаганнатха, Баладева, Субхадра. Бхубанешвар, 2014. Krupasindhu Muduli, CC BY-SA 3.0"]),
("Объём, свет и звук",["Рельеф и поверхность Земли: NASA Blue Marble, Terrain Tiles, Natural Earth","Самолёт, лампа и океан рассчитаны для этого фильма","Поёт Шрила Прабхупада. «Яшомати-нандана», Шрила Бхактивинода Тхакур","Запись: Bhaktivedanta Book Trust, CC BY-SA 3.0, Wikimedia Commons; дана отрывком. Фильм открыт для всех на условиях CC BY-SA 4.0"])],
en=[("End of Part Three",["The first Ratha-yātrā rolled in San Francisco. Since then Lord Jagannātha’s chariots have gone out all over the world"]),
("Words and events",["Śrīla Prabhupāda-līlāmṛta, chapters 22–27. Satsvarūpa dāsa Goswami","Prabhupada at the Avalon Ballroom. Mukunda Goswami, Back to Godhead"]),
("Original photographs and map",["Śrīla Prabhupāda, San Francisco, 1967, two photographs. Mukunda Goswami, CC BY-SA 3.0","Golden Gate, 1972. Tomas Sennett, DOCUMERICA, US National Archives","Haight-Ashbury, 2006. Daniel Schwen, CC BY-SA 2.5; Stinson Beach, 2016. Anthony Gibson","Rādhā-Dāmodara temple, Vṛndāvana, 2023. Kridha20, CC BY-SA 4.0","San Francisco, map of 1878. Currier & Ives, Library of Congress","Jagannātha, Baladeva, Subhadrā. Bhubaneswar, 2014. Krupasindhu Muduli, CC BY-SA 3.0"]),
("Depth, light and sound",["Relief and surface of the Earth: NASA Blue Marble, Terrain Tiles, Natural Earth","The airplane, the lamp and the ocean were computed for this film","Sung by Śrīla Prabhupāda. “Yaśomatī-nandana,” Śrīla Bhaktivinoda Ṭhākura","Recording: Bhaktivedanta Book Trust, CC BY-SA 3.0, Wikimedia Commons; excerpt. The film is open to everyone under CC BY-SA 4.0"])])
