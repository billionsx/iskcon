import sys
A_={x.split('=',1)[0]:x.split('=',1)[1] for x in sys.argv[sys.argv.index('--')+1:]}; A_['sh']='BC'
s=open('/home/user/w/L/film.py').read(); s=s.split("def node(m,t")[0].replace("SH=A_['sh']","SH='BC'").replace("KEYS=[int(x) for x in A['keys'].split(',')]","KEYS=[]")
exec(s)
R=np.random.default_rng(3); t=np.linspace(0,1,140)[:,None]; p=np.concatenate([.9*np.sin(t*5.2),.5*np.cos(t*5.2),-1+7*t],1); o=np.repeat([[0.,-.9,.3]],140,0)+np.concatenate([.6*np.sin(t*5.2),0*t,0*t],1)
v=Vine(p,o/np.linalg.norm(o,axis=1,keepdims=True),'s',t=(0,1),R=R,r0=.075,r1=.03,step=.42,ls=.72,pf=.42,pr=.08,pb=.2,pt=.8,cam=np.array([0,-12,3.])); v.set(3); Tip(v,.8).set(3)
S.render.film_transparent=False; area((-7,6,9),(0,0,2.5),4,1500,(.80,.88,1.)); area((3,8,7),(0,0,2.5),2.5,3200,(1.,.80,.50)); area((-4,-10,8),(0,0,2.5),5,1300,(1.,.95,.90)); world((.02,.03,.035),.25)
cam=camera(S,(0,-12,3.),(0,0,2.6),62,(0,0),.35,11.4); rgb,pos,dep=render(S,5,3,6,.04); rgb=np.minimum(rgb,30); a=bloom(rgb,.75,((.0028,.20),(.010,.15),(.040,.12),(.12,.05))); tone(S,a,.62)
