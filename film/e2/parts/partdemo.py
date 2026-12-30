# проверочная часть: по кадру каждого вида
from kinds import K,tally
S=lambda i,D,kind,**k: dict(id=i,dur=D,kind=kind,**k)
SH=[
S('tour',9,'tour',name='harrison1',pos=K((-.30,.10,.1),(.26,.16,-.75)),zoom=1.16,mul=(1.02,.98,.93),con=1.05),
S('sheet',14,'sheet',name='map1914',eye=K((1360,1300,2250),(1300,620,2350)),tgt=K((1260,0,1130),(1190,0,1700)),sun=(24,230),csun=(2.35,1.80,1.18),mark=[(1196,1186,46)],places=[]),
S('auto',14,'sheet',name='map1914',water='auto',fold=.7,eye=K((980,640,1180),(1330,520,1000)),tgt=K((1380,0,480),(1660,0,560)),fov=34,sun=(12,-60),csun=(.9,.5,.3),amb=(.05,.065,.12),sky=(.3,.3,.42),lamp=(1700,130,560),clamp_=K([(1,(.2,.13,.06)),(8,(3.3,1.95,.85))]),mark=[(1650,560,40)]),
S('earth',10,'earth',route=[[-73.8,40.6],[-122.4,37.6]],arc=1,plane=.05,follow=True,cam=K((26,60,30),(16,40,24)),sun=(-60,30),go=K(.02,.98,'ez'),places=[('ny',-74,40.7),('sf',-122.4,37.7)]),
S('sea',10,'sea',look=dict(sun_el=1.6,sun_az=180,csun=(9,3.9,1.5),zen=(.055,.09,.19),hor=(.40,.25,.20),glow=(1.9,.80,.34),deep=(.003,.012,.020),amp=.75),eye=(0,3.2,0),tgt=(-100,9.5,0),seed=50),
S('ship',10,'sea',n=2,look=dict(sun_el=24,sun_az=-62,csun=(6.6,5.6,4.5),zen=(.13,.23,.42),hor=(.60,.60,.60),glow=(.45,.36,.28),deep=(.020,.040,.042),amp=.55,haze=.00012),eye=K((108,3,58),(64,24,82)),tgt=K((-42,11,0),(18,11,0)),ship=K((-60,0),(0,0),'lin'),seed=80),
S('shore',10,'shore',name='kesi',look=dict(sun_el=9,sun_az=205,csun=(5.2,3.6,2.2),zen=(.17,.24,.36),hor=(.60,.50,.43),glow=(.8,.5,.3),amp=.085,deep=(.040,.042,.036)),eye=K((6,2.6,-22),(20,1.7,-72)),tgt=K((8,17,-150),(33,24,-165)),mul=(1.42,1.2,1.),hk=.0004),
S('books',10,'books'),
S('type',8,'type',text='HARE KRISHNA'),
S('relief',8,'relief',name='jagannath',pos=K((.50,-.42,.62),(.30,-.12,1.95)),tgt=K((.36,.10,0),(.43,0,0)),light=K((.95,.35,.42),(-.75,.62,.60))),
]
T=[('tour',1,8,110,900,'l',1100,dict(ru=("Калькутта, Харрисон-роуд",""),en=("Calcutta, Harrison Road",""))),
('sheet',2,13,110,720,'l',1180,dict(ru=("1 сентября 1896","На следующий день после Джанмаштами в Калькутте родился Абхай Чаран Де.","Калькутта на карте 1914 года"),en=("September 1, 1896","On the day after Janmashtami, Abhay Charan De was born in Calcutta.","Calcutta on a map of 1914"))),
('sea',1,9,960,250,'t',1500,dict(ru=("Ачарья Широмани. Часть вторая","Посланник воды"),en=("Acharya Shiromani. Part Two","Messenger of the Water")))]
LAB=dict(ru=dict(ny='Нью-Йорк',sf='Сан-Франциско'),en=dict(ny='New York',sf='San Francisco'))
CR={}
TITLE=dict(ru='Проба',en='Test')
import routes_data as RD
SH+=[S('routes',14,'routes',cam=K((60,20,150,0,80),(-50,24,135,0,74)),go=K(0,1,'lin'),sun=K((90,18),(-20,20)),counter=RD.counter(K(0,1,'lin'),14)),
S('plane',10,'plane',mode='day',eye=K((40,10,46),(20,5,52)),tgt=(1,0,0),fov=34),
S('sunset',10,'plane',mode='sunset',eye=K((30,3,44),(44,6,30)),tgt=(0,.5,0)),
S('night',10,'plane',mode='night',eye=K((26,8,34),(12,4,40)),tgt=(3,0,0),fov=38)]
SH+=[S('lamp',10,'lamp',eye=K((.65,1.05,2.85),(.15,1.20,2.55))),S('kartals',8,'kartals',eye=K((.55,1.15,2.7),(-.1,1.35,2.45)),hits=[2.2,5.2]),S('diya',10,'diya',eye=K((-2.1,.50,2.6),(-1.2,.75,2.9))),S('snow',10,'snow',eye=K((1.2,1.3,4.8),(.8,1.6,4.2)))]
SH+=[S('shelf',12,'shelf',count=K([(0,0.),(1,2.),(11,84.)]),eye=K((-.35,.50,1.25),(.30,.62,1.75)),tgt=K((-.35,.66,-.1),(.02,.50,-.1)),counter=tally(K([(0,0.),(1,2.),(11,84.)]),12,'томов','volumes')),
S('press',10,'press',eye=K((1.02,1.75,2.55),(.75,2.15,2.1)),tgt=K((-.10,.75,.2),(-.1,.85,-.1)),speed=1.0)]
