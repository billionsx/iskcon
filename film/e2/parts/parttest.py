from kinds import K
S=lambda i,D,kind,**k: dict(id=i,dur=D,kind=kind,**k)
SH=[S('snowt',9,'tour',name='waddell_street',pos=K((-.18,.02,.06),(.16,.08,-.45)),zoom=1.12,snow=1.),
S('raint',9,'tour',name='bagbazar',pos=K((.12,-3.0,-.9),(.52,.35,-1.9)),pitch=K(0,3.5),zoom=1.05,sat=0,con=1.18,rain=.9),
S('spec',9,'tour',name='manhattan64',pos=K((-1.4,.1,0),(.9,.6,-9)),hz=.0002,sat=.7),
S('spsh',9,'shore',name='manhattan64',look=dict(sun_el=12,sun_az=150,csun=(6,5,4),zen=(.14,.25,.45),hor=(.55,.60,.68),glow=(.5,.4,.3),amp=.3,deep=(.006,.022,.035)),eye=K((-6,5,0),(8,7,-20)),tgt=(0,40,-250),fov=36,mul=(1.3,1.0,.75)),
S('hops',12,'earth',route=[[-73.8,40.6],[-0.4,51.5],[77.1,28.6],[151.2,-33.9],[-157.9,21.3],[-118.4,33.9]],arc=1,plane=.045,follow=True,cam=K((55,30,42),(48,-20,40)),sun=K((-40,25),(60,20)),go=K(0,1,'lin'),cl=.4),
S('globe',9,'earth',cam=K((77,22,150,0,85),(-40,25,130,0,80)),sun=(40,20)),
S('lab',9,'sheet',name='map1914',eye=(1000,900,1800),tgt=(1000,0,1050),places=[('a',1196,1186)],mark=[(1196,1186,40)],fov=36)]
LAB=dict(ru=dict(a='Форт'),en=dict(a='Fort'))
