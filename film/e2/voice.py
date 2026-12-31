# звук части: поёт Шрила Прабхупада, подлинная запись. Рассчитанной музыки нет: ни тампуры, ни струны, ни мриданги, ни звонов.
# Под голосом тихо только море, дождь и ветер, и лишь в своих кадрах. В части можно задать MOOD=dict(voice='файл.ogg',start=секунда)
import numpy as np,os,subprocess,wave
from scipy.signal import butter,sosfilt,sosfiltfilt
SR=48000;HERE=os.path.dirname(os.path.abspath(__file__));SND=os.path.join(HERE,'..','sound/')
AUTO=dict(sea=dict(sea=1.),shore=dict(sea=.35),snow=dict(wind=.6))
UNDER=dict(sea=15,rain=21,wind=22) # на сколько дБ тише голоса при уровне 1
db=lambda x:20*np.log10(np.sqrt((x**2).mean())+1e-9);rms=lambda x:np.sqrt((x**2).mean())+1e-12
def build(m,out=None):
    M=dict(voice='yasomati-nandana.ogg',start=0.,seed=11);M.update({k:v for k,v in getattr(m,'MOOD',{}).items() if k in M});TOTAL=m.TOTAL;N=int(TOTAL*SR);t=np.arange(N)/SR;rng=np.random.default_rng(M['seed']);IN=1.6
    b=subprocess.run(['ffmpeg','-loglevel','error','-ss',str(M['start']),'-i',SND+M['voice'],'-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout
    v=np.frombuffer(b,'<f4').reshape(-1,2).astype('f8');n0=int(IN*SR);assert len(v)>=N-n0,f'запись короче части: {len(v)/SR:.0f} с, нужно {TOTAL-IN:.0f}'
    v=sosfiltfilt(butter(2,45/(SR/2),'high',output='sos'),v-v.mean(0),axis=0);voc=np.zeros((N,2));voc[n0:]=v[:N-n0]
    voc*=(np.clip((t-IN)/(.35 if M['start']==0 else 2.5),0,1)*np.sin(np.clip((TOTAL-.4-t)/6,0,1)*np.pi/2)**1.3)[:,None];V=rms(voc[n0:])
    def bp(lo,hi): return sosfilt(butter(2,[lo/(SR/2),hi/(SR/2)],'band',output='sos'),rng.normal(size=(N,2)),axis=0)
    sw=lambda f,p:.5+.5*np.sin(2*np.pi*t*f+p+.9*np.sin(2*np.pi*t*f*.37+p));mix=voc.copy();bed=np.zeros((N,2))
    MAKE=dict(sea=lambda:bp(50,260)*1.5*(.55+.6*sw(.093,0))[:,None]+bp(260,1200)*np.stack([sw(.11,1)**2,sw(.103,2.2)**2],1)*.8+bp(1800,6000)*.3*np.stack([sw(.11,.6)**4,sw(.103,1.8)**4],1),rain=lambda:bp(1200,8000),wind=lambda:bp(180,900)*(.4+.6*sw(.07,1))[:,None])
    snd=[{**AUTO.get(s['kind'],{}),**({'rain':1.} if s.get('rain') else {}),**({'wind':.5} if s.get('snow') else {})} for s in m.SH]
    for k,f in MAKE.items():
        if not any(d.get(k) for d in snd): continue
        P=[(0,0.)];l=0.
        for s,d in zip(m.SH,snd): a=m.START[s['id']];x=d.get(k,0.);P+=[(a+.05,l),(a+1.4,x)];l=x
        P=[p for p in P if p[0]<TOTAL-3]+[(TOTAL-3,l),(TOTAL-.1,0)];q=f();bed+=q/rms(q)*np.interp(t,[p[0] for p in P],[p[1] for p in P])[:,None]*V*10**(-UNDER[k]/20)
    o=out or m.OUT;raw=o+'sound_raw.f32';wav=o+'sound.wav';mix=(mix+bed);C=['ffmpeg','-hide_banner','-f','f32le','-ar',str(SR),'-ac','2','-i',raw];mix.astype('<f4').tofile(raw)
    meas=lambda a:[float(x.split(':')[1].split()[0]) for x in subprocess.run(a+['-af','ebur128=peak=true:framelog=quiet','-f','null','-'],capture_output=True,text=True).stderr.splitlines() if x.strip().startswith(('I:','Peak:'))]
    g=-18-meas(C)[0];subprocess.run(C[:1]+['-y','-loglevel','error']+C[2:]+['-af',f'volume={g}dB,alimiter=limit=0.80:attack=4:release=80:level=false','-c:a','pcm_s16le',wav],check=True);os.remove(raw)
    I,pk=meas(['ffmpeg','-hide_banner','-i',wav]);print(f'звук {wav}: {TOTAL:.0f} с, {I} LUFS, пик {pk} дБ, фон тише голоса на {db(voc[n0:])-db(bed[n0:]):.0f} дБ')
