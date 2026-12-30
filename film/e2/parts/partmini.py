from kinds import K
S=lambda i,D,kind,**k: dict(id=i,dur=D,kind=kind,**k)
SH=[S('01',5,'tour',name='harrison1',pos=K((-.30,.10,.1),(.0,.13,-.35)),zoom=1.16,mul=(1.02,.98,.93),con=1.05),
S('02',6,'sea',n=2,look=dict(sun_el=24,sun_az=-62,csun=(6.6,5.6,4.5),zen=(.13,.23,.42),hor=(.60,.60,.60),glow=(.45,.36,.28),deep=(.020,.040,.042),amp=.55,haze=.00012),eye=K((108,3,58),(64,24,82)),tgt=K((-42,11,0),(18,11,0)),ship=K((-60,0),(0,0),'lin'),seed=80,counter=dict(ru=lambda t:(str(1+int(t)),'День'),en=lambda t:(str(1+int(t)),'Day'))),
S('03',5,'books',credits=2.4)]
T=[('01',.6,4.8,110,900,'l',1100,dict(ru=("Калькутта, Харрисон-роуд",""),en=("Calcutta, Harrison Road","")))]
CR=dict(ru=[('Ачарья Широмани',['Проверка титров']),('Снимки',['Источник один','Источник два'])],en=[('Acharya Shiromani',['Credits test']),('Photographs',['Source one','Source two'])])
TITLE=dict(ru='Проба',en='Test')
