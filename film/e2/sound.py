# звук части по списку кадров: всё рассчитано, чужих записей нет
import numpy as np,wave,subprocess,math
from scipy.signal import butter,sosfilt,fftconvolve
SR=48000
def bp(x,lo,hi,o=2):
    if lo<=0: s=butter(o,hi/(SR/2),'low',output='sos')
    elif hi>=SR/2: s=butter(o,lo/(SR/2),'high',output='sos')
    else: s=butter(o,[lo/(SR/2),hi/(SR/2)],'band',output='sos')
    return sosfilt(s,x,axis=0).astype('f4')
def pluck(f,d,bright=.5,jaw=0.,seed=0):
    n=int(d*SR);t=np.arange(n)/SR;o=np.zeros(n);r=np.random.default_rng(seed)
    for k in range(1,int(min(38,9000/f))+1):
        fk=f*k*math.sqrt(1+.00006*k*k);a=(1/k**(1.25-.55*bright))*abs(math.sin(math.pi*k*.13))**.5;ev=np.exp(-t/(d*.42/(1+.10*k*(1-bright*.6))))
        if jaw: ev=ev*(.25+jaw*1.5*np.exp(-((t-.10-.055*k)/(.18+.028*k))**2))
        o+=a*ev*np.sin(2*np.pi*fk*t+r.uniform(0,6.28))
    o*=np.minimum(1,t/.004);o[-int(.05*SR):]*=np.linspace(1,0,int(.05*SR));return (o/np.max(np.abs(o))).astype('f4')
def karta(seed=0,d=2.2): # звон караталов: пары близких частот, лёгкое касание
    r=np.random.default_rng(seed);x=np.arange(int(d*SR))/SR;o=np.zeros(len(x))
    for f,a,tau in((2093,.55,.95),(3310,.8,.75),(4720,.5,.42),(6240,.32,.28),(8110,.18,.16)):
        for q in(-1,1): o+=a*np.sin(2*np.pi*f*(1+q*.0013*r.uniform(.6,1.4))*x+r.uniform(0,6))*np.exp(-x/tau)
    o+=.4*bp(r.normal(size=len(x)),5000,14000)*np.exp(-x/.006);return (o*np.minimum(1,x/.0012)/np.max(np.abs(o))).astype('f4')
def drum(kind,seed=0):
    r=np.random.default_rng(seed);x=np.arange(int(.7*SR))/SR
    if kind=='ge': ph=2*np.pi*np.cumsum(64+34*np.exp(-x/.045)+10*np.exp(-((x-.10)/.06)**2))/SR;o=np.sin(ph)*np.exp(-x/.20)+.12*bp(r.normal(size=len(x)),90,700)*np.exp(-x/.012)
    else:
        f=392 if kind=='na' else 415;o=sum(a*np.sin(2*np.pi*f*k*x+k)*np.exp(-x/t) for k,a,t in((1,.5,.10),(2.01,.8,.085),(3.0,.45,.05),(4.03,.25,.03)))
        o*=1 if kind=='na' else np.exp(-x/.05);o+=.35*bp(r.normal(size=len(x)),1200,6000)*np.exp(-x/.004)
    return (o*np.minimum(1,x/.0015)/np.max(np.abs(o))).astype('f4')
def click(seed):
    r=np.random.default_rng(seed);n=int(.11*SR);x=np.arange(n)/SR;o=bp(r.normal(size=n),700,7500)*np.exp(-x/.0065)*1.5+bp(r.normal(size=n),120,500)*np.exp(-x/.018)*2.2
    for f in(2350,3420,5130): o+=.16*np.sin(2*np.pi*f*r.uniform(.97,1.03)*x)*np.exp(-x/.02)
    d=int(.038*SR);o[d:]+=.35*(bp(r.normal(size=n),1200,8000)*np.exp(-x/.004))[:-d];return (o/np.max(np.abs(o))).astype('f4')
SCALE=dict(bhupali=[1,9/8,5/4,3/2,5/3],yaman=[1,9/8,5/4,45/32,3/2,5/3,15/8],bhairavi=[1,16/15,6/5,4/3,3/2,8/5,9/5],shivranjani=[1,9/8,6/5,3/2,5/3],desh=[1,9/8,4/3,3/2,15/8])
AUTO=dict(sea=dict(sea=.8),shore=dict(sea=.18),plane=dict(plane=.7),snow=dict(wind=.35),diya=dict(sea=.10,night=.35),press=dict(press=.6),lamp=dict(reel=.35))
def build(m,out=None):
    M=dict(sa=138.59,scale='bhupali',tanpura=.30,pad=.055,phr=.75,mrid=0.,bpm=66,level=1.,seed=11);M.update(getattr(m,'MOOD',{}));TOTAL=m.TOTAL;N=int(TOTAL*SR);rng=np.random.default_rng(M['seed']);mix=np.zeros((N,2),'f4');wet=np.zeros((N,2),'f4');tt=np.arange(N,dtype='f4')/SR;S=m.START;SA=M['sa'];sc=SCALE[M['scale']];deg=lambda n:sc[n%len(sc)]*2**(n//len(sc))
    def add(s,t,g=1.,pan=0.,rv=.3):
        i=int(t*SR)
        if i>=N or i<0: return
        s=s[:N-i];s=np.stack([s*math.cos((pan+1)*math.pi/4),s*math.sin((pan+1)*math.pi/4)],1)*1.2 if s.ndim==1 else s;mix[i:i+len(s)]+=s*g*(1-rv*.5);wet[i:i+len(s)]+=s*g*rv
    env=lambda P:np.interp(tt,[p[0] for p in P],[p[1] for p in P]).astype('f4')
    snd=[{**AUTO.get(s['kind'],{}),**({'engine':.7} if s.get('ship') is not None and s['kind'] in('sea','shore') else {}),**({'rain':.8} if s.get('rain') else {}),**({'plane':.22} if s['kind']=='earth' and s.get('plane') else {}),**({'wind':.25} if s.get('snow') else {}),**s.get('snd',{})} for s in m.SH]
    def lev(k): # ровный уровень внутри кадра, переход вместе с картинкой
        P=[(0,0.)];v=0.
        for s,d in zip(m.SH,snd):
            a=S[s['id']];x=float(d.get(k,0));P+=[(a+.05,v),(a+1.15,x)];v=x
        return P+[(TOTAL-2.5,v),(TOTAL-.1,0)]
    used=lambda k:any(d.get(k,0) for d in snd);noise=lambda:rng.normal(size=(N,2)).astype('f4')
    # тампура и низкий тон
    st=[(pluck(SA*1.5,7,.75,jaw=1,seed=1),-.35),(pluck(SA*2,7,.75,jaw=1,seed=2),-.1),(pluck(SA*2.003,7,.75,jaw=1,seed=3),.12),(pluck(SA,8,.7,jaw=1,seed=4),.35)];tan=np.zeros((N,2),'f4');t=.5;i=0
    while t<TOTAL-4:
        s,p=st[i%4];a=int(t*SR);q=s[:N-a];g=rng.uniform(.88,1.05);tan[a:a+len(q),0]+=q*math.cos((p+1)*math.pi/4)*g;tan[a:a+len(q),1]+=q*math.sin((p+1)*math.pi/4)*g;t+=[.92,.92,.92,1.45][i%4]+rng.normal(0,.012);i+=1
    tan/=np.abs(tan).max();loud=np.array([min(1,.55*sum(d.get(k,0) for k in('sea','engine','rain','plane','press'))) for d in snd]);P=[(0,0),(3,.7)]
    for s,d,l in zip(m.SH,snd,loud): a=S[s['id']];x=d.get('music',1.)*(1-.55*l);P+=[(max(3.01,a+.2),P[-1][1]),(max(3.02,a+2.),x)]
    P=[(a,b) for a,b in P if a<TOTAL-6]+[(TOTAL-6,P[-1][1]),(TOTAL-.3,0)];mus=env(P)[:,None];mix+=tan*mus*M['tanpura'];wet+=tan*mus*M['tanpura']*.4;del tan
    pad=np.zeros((N,2),'f4')
    for f,a in((SA/2,.5),(SA*.75,.28),(SA,.22),(SA*1.5,.10),(SA*2,.06)):
        for d,p in((-.0017,0),(.0015,1)): lf=1+.25*np.sin(2*np.pi*tt*(.031+.013*p)+f);w=2*np.pi*((f*(1+d))*np.arange(N,dtype='f8')/SR);pad[:,p]+=(a*lf*(np.sin(w)+.22*np.sin(2*w))).astype('f4')
    mix+=pad*mus*env([(0,0),(5,1),(TOTAL-6,1),(TOTAL-.2,0)])[:,None]*M['pad'];del pad
    # фразы струны: заданные в кадре phrase=[(сек,[(ступень,длительность)…],громкость)] или рассчитанные
    pr=np.random.default_rng(M['seed']+5);mel=4
    for s,l in zip(m.SH,loud):
        ph=s.get('phrase')
        if ph is None:
            if pr.random()>M['phr'] or s['dur']<7: continue
            ph=[];t0=pr.uniform(1.6,2.8)
            while t0<s['dur']-6:
                q=[];k=int(pr.integers(3,6))
                for u in range(k): mel=int(np.clip(mel+pr.choice([-2,-1,1,2],p=[.18,.36,.32,.14]),0,9));q.append((mel,float(pr.choice([1.2,1.4,1.6])) if u<k-1 else 3.))
                q[-1]=(int(min((0,3,5,8),key=lambda z:abs(z-q[-1][0]))),3.2);ph.append((t0,q,.155*(1-.35*l)));t0+=sum(x[1] for x in q)+pr.uniform(3.5,6.5)
        for p in ph:
            t0=S[s['id']]+p[0];g=p[2] if len(p)>2 else .16
            for n,d in p[1]: add(pluck(SA*2*deg(n),5.5,.35,seed=n+20),t0,g*rng.uniform(.85,1.05),rng.uniform(-.2,.2),.75);t0+=d
    sw=lambda f,ph:.5+.5*np.sin(2*np.pi*tt*f+ph+.9*np.sin(2*np.pi*tt*f*.37+ph))
    if used('sea'): sea=bp(noise(),40,260)*1.7*(.55+.6*sw(.093,0))[:,None]+bp(noise(),260,1400)*1.1*np.stack([sw(.11,1)**2,sw(.103,2.2)**2],1)*.9+bp(noise(),1800,7000)*.55*np.stack([sw(.11,.6)**4,sw(.103,1.8)**4],1)*.7;mix+=sea*env(lev('sea'))[:,None]*.115;del sea
    if used('engine'): e=sum(a*np.sin(2*np.pi*f*tt+.4*np.sin(2*np.pi*1.83*tt)) for f,a in((27.5,1),(55,.7),(82.5,.35),(110,.25)))*(.75+.25*np.sin(2*np.pi*1.83*tt));mix+=(e*env(lev('engine')))[:,None]*.035
    if used('rain'): mix+=bp(noise(),900,9000)*.5*env(lev('rain'))[:,None]*.085
    if used('wind'): w=bp(noise(),180,900)*(.4+.6*sw(.07,1))[:,None]+bp(noise(),700,2200)*.35*(sw(.053,2)**3)[:,None];mix+=w*env(lev('wind'))[:,None]*.10
    if used('plane'): # ровный гул четырёх двигателей и воздух у обшивки
        w=bp(noise(),45,240)*1.6+bp(noise(),240,1100)*.55*(.9+.1*np.sin(2*np.pi*.31*tt))[:,None]+bp(noise(),1800,5200)*.10;h=sum(a*np.sin(2*np.pi*f*tt+1.2*np.sin(2*np.pi*.23*tt+f)) for f,a in((92.,.5),(93.1,.45),(184.5,.2),(2230.,.018),(2262.,.016)));mix+=(w*.115+h[:,None]*.03)*env(lev('plane'))[:,None]
    if used('night'): # сверчки далеко
        c=np.sin(2*np.pi*4180*tt)*np.clip(np.sin(2*np.pi*31*tt),0,1)*(np.sin(2*np.pi*.83*tt)>.1)+.7*np.sin(2*np.pi*3890*tt+1)*np.clip(np.sin(2*np.pi*27*tt),0,1)*(np.sin(2*np.pi*.61*tt+2)>.2);mix+=np.stack([c,np.roll(c,int(.31*SR))],1).astype('f4')*env(lev('night'))[:,None]*.0075
    if used('press'): # такт машины
        f=2.6;ph=(tt*f)%1;b=np.exp(-ph/.06)*np.sin(2*np.pi*58*ph/f)+.5*np.exp(-((ph+.5)%1)/.05)*np.sin(2*np.pi*88*((ph+.5)%1)/f);w=bp(noise(),300,2600)*(.35+.65*np.exp(-((ph*2)%1)/.22))[:,None];mix+=(b[:,None].astype('f4')*.17+w*.050)*env(lev('press'))[:,None]
    if used('reel'): mix+=((np.sin(2*np.pi*100*tt)*.3+np.sin(2*np.pi*50*tt)*.4)[:,None]+bp(noise(),2500,8000)*.7*(.8+.2*np.sin(2*np.pi*1.4*tt))[:,None])*env(lev('reel'))[:,None]*.012
    # события кадров
    import importlib
    for n,s in enumerate(m.SH):
        a=S[s['id']]
        if s['kind']=='type':
            tx=s['text'];r=np.random.default_rng(len(tx));o=[];u=s.get('t1',1.2)
            for c in tx: o.append(round(u,3));u+=s.get('step',.31)*(1.25 if c==' ' else 1)*r.uniform(.8,1.25)
            o=s.get('str',o)
            for i,(c,u) in enumerate(zip(tx,o)): add(click(99 if c==' ' else i),a+u,.10 if c==' ' else .22*rng.uniform(.85,1.1),.03,.18)
            x=np.arange(int(1.6*SR))/SR;add(((np.sin(2*np.pi*2637*x)+.4*np.sin(2*np.pi*5310*x))*np.exp(-x/.38)).astype('f4'),a+o[-1]+.45,.04,.25,.6)
        hits=s.get('hits',[2.2,s['dur']*.62]) if s['kind']=='kartals' else []
        for u in [*hits,*s.get('bells',[])]: add(karta(int(u*10)),a+u,.105,.1,.7)
        for u in s.get('horn',[]):
            x=np.arange(3*SR)/SR;h=sum(b/k**1.05*np.sin(2*np.pi*f*k*x*(1+.0006*np.sin(2*np.pi*4.7*x))+k) for f,b in((92.,1.),(116.,.7)) for k in range(1,16));h=bp(h,60,1500)*np.minimum(1,x/.22)*np.minimum(1,(3-x)/.45);add(h/np.abs(h).max(),a+u,.13,.15,.9)
    # тихая мриданга с караталами: mrid в кадре (0..1) или общая в MOOD
    mr=[float(s.get('mrid',M['mrid'])) for s in m.SH]
    if any(mr):
        bt=60/M['bpm']/2;ge=[drum('ge',i) for i in range(4)];na=[drum('na',i) for i in range(4)];ti=[drum('ti',i) for i in range(4)];kk=[karta(i,1.1) for i in range(3)];pat=['g','.','n','t','g','n','.','n'];pat2=['g','n','.','t','g','.','n','tt'];t=0.;i=0
        while t<TOTAL-5:
            k=max([j for j,s in enumerate(m.SH) if S[s['id']]<=t]);g=mr[k];nx=mr[min(k+1,len(mr)-1)];u=t-S[m.SH[k]['id']];pv=mr[k-1] if k else 0;g=pv+(g-pv)*min(1,u/2.);c=(pat2 if (i//8)%4==3 else pat)[i%8];v=rng.uniform(.82,1.1);z=t+rng.normal(0,.006)
            if g>.02:
                if 'g' in c: add(ge[i%4],z,.20*g*v,-.18,.35)
                if 'n' in c or c=='g': add(na[i%4],z,(.055 if c=='g' else .085)*g*v,.22,.35)
                if 't' in c: add(ti[i%4],z,.060*g*v,.2,.3)
                if c=='tt': add(ti[(i+1)%4],z+bt/2,.05*g*v,.2,.3)
                if i%8 in(0,2,4): add(kk[(i//2)%3],z,(.030 if i%8==4 else .020)*g*v,.35,.55)
            t+=bt;i+=1
    n=int(3.6*SR);x=np.arange(n)/SR;ir=bp(rng.normal(size=(n,2))*np.exp(-x/.75)[:,None],180,5200);ir[:int(.018*SR)]=0;ir/=np.sqrt((ir**2).sum(0));rev=np.stack([fftconvolve(wet[:,c],ir[:,c])[:N] for c in(0,1)],1)
    o=bp(mix+rev*.85,28,SR);o=o/np.abs(o).max()*.9*M['level'];raw=(out or m.OUT)+'sound_raw.wav';w=wave.open(raw,'wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((o*32767).astype('<i2').tobytes());w.close()
    # два прохода, чтобы громкость вышла ровно −18 LUFS
    import json;r=subprocess.run(['ffmpeg','-hide_banner','-i',raw,'-af','loudnorm=I=-18:TP=-1.5:LRA=13:print_format=json','-f','null','-'],capture_output=True,text=True).stderr;j=json.loads(r[r.rindex('{'):r.rindex('}')+1]);f=(out or m.OUT)+'sound.wav'
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',raw,'-af',f"loudnorm=I=-18:TP=-1.5:LRA=13:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true",'-ar','48000',f],check=True)
    r=subprocess.run(['ffmpeg','-hide_banner','-i',f,'-af','loudnorm=print_format=json','-f','null','-'],capture_output=True,text=True).stderr;j=json.loads(r[r.rindex('{'):r.rindex('}')+1]);print('звук',f,'%.0f с'%TOTAL,'громкость',j['input_i'],'LUFS, пик',j['input_tp'],'дБ')
    for s in m.SH: a,b=int(S[s['id']]*SR),int((S[s['id']]+s['dur'])*SR);print(s['id'],s['kind'],'%.1f дБ'%(20*np.log10(np.sqrt((o[a:b]**2).mean())+1e-9)),end='; ')
    print()
