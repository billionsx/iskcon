# звук первой части: поёт Шрила Прабхупада («Яшомати-нандана», BBT, CC BY-SA 3.0); рассчитанной музыки нет, только тихие море и дождь под голосом
import numpy as np,wave,subprocess,sys
from scipy.signal import butter,sosfilt,sosfiltfilt
from compose import START as S,DUR,TOTAL
SR=48000;N=int(TOTAL*SR);rng=np.random.default_rng(11);t=np.arange(N)/SR
subprocess.run('ffmpeg -y -loglevel error -i /home/user/film/snd/sound/yasomati-nandana.ogg -ac 2 -ar 48000 -f f32le /tmp/yn.f32',shell=True,check=True)
v=np.fromfile('/tmp/yn.f32','<f4').reshape(-1,2).astype('f8');v-=v.mean(0);v=sosfiltfilt(butter(2,45/(SR/2),'high',output='sos'),v,axis=0)
IN=1.6 # море вступает первым, голос через IN секунд
db=lambda x:20*np.log10(np.sqrt((x**2).mean())+1e-9)
# конец: самое тихое место между строками в последних секундах, к нему ведёт плавный уход
end=TOTAL-.4;L=int(.25*SR);c=[(db(v[int((x-IN)*SR):int((x-IN)*SR)+L]),x) for x in np.arange(TOTAL-7,TOTAL-1.2,.05)];q=min(c);print('тихое место у конца',q)
voc=np.zeros((N,2));m=int(IN*SR);voc[m:]=v[:N-m]
f=np.ones(N);f[:m]=0;f*=np.clip((t-IN)/.35,0,1);z=np.clip((end-t)/6.,0,1);f*=np.sin(z*np.pi/2)**1.3;voc*=f[:,None]
def bp(x,lo,hi):
    s=butter(2,[lo/(SR/2),hi/(SR/2)],'band',output='sos');return sosfilt(s,x,axis=0)
nz=lambda:rng.normal(size=(N,2))
def swell(f,ph): return .5+.5*np.sin(2*np.pi*t*f+ph+.9*np.sin(2*np.pi*t*f*.37+ph))
sea=bp(nz(),50,260)*1.5*(.55+.6*swell(.093,0))[:,None]+bp(nz(),260,1200)*np.stack([swell(.11,1)**2,swell(.103,2.2)**2],1)*.8+bp(nz(),1800,6000)*.3*np.stack([swell(.11,.6)**4,swell(.103,1.8)**4],1)
rain=bp(nz(),1200,8000)
def env(p): return np.interp(t,[a[0] for a in p],[a[1] for a in p])[:,None]
at=lambda k,x=0:S[k]+x
se=env([(0,0),(1.5,1.),(IN+2,.55),(at('02'),.5),(at('03',2),0),(at('14')-1,0),(at('14',2),.55),(at('16'),.5),(at('16',1.5),.9),(at('17',1),.55),(at('22',2),.4),(at('23',2),0),(at('24'),0),(at('24',2),.45),(at('25'),.45),(TOTAL-5,.6),(TOTAL-.1,0)])
re=env([(at('16')-.3,0),(at('16',1.5),1),(at('17'),.8),(at('17',1.5),0)])
rms=lambda x:np.sqrt((x**2).mean());V=rms(voc[m:])
bed=sea/rms(sea)*se*V*10**(-15/20)+rain/rms(rain)*re*V*10**(-21/20)
mix=voc+bed;g=10**((float(sys.argv[1]) if len(sys.argv)>1 else 4)/20);mix*=g
mix.astype('<f4').tofile('/tmp/mix.f32')
subprocess.run('ffmpeg -y -loglevel error -f f32le -ar 48000 -ac 2 -i /tmp/mix.f32 -af alimiter=limit=0.80:attack=4:release=80:level=false -c:a pcm_s16le out/sound.new.wav',shell=True,check=True,cwd='/home/user/film')
w=wave.open('/home/user/film/out/sound.new.wav');a=np.frombuffer(w.readframes(w.getnframes()),'<i2').reshape(-1,2)/32768.
print('длина',len(a)/SR,'фон ниже голоса, дБ:',{k:round(db(voc[int(S[k]*SR):int((S[k]+DUR[k])*SR)])-db(bed[int(S[k]*SR):int((S[k]+DUR[k])*SR)]+1e-9)) for k in('01','02','14','16','21','24','25')})
W=int(.4*SR);r=np.array([db(a[i:i+W]) for i in range(0,len(a)-W,W)]);print('тише -50 дБ, с:',[round(i*.4,1) for i in np.where(r<-50)[0]])
d=np.abs(np.diff(a.mean(1)));print('наиб. скачок',d.max().round(3),'пик',np.abs(a).max().round(3),'конец',db(a[-4800:]).round(0))
gr=np.abs(mix).max();print('пик до ограничителя',20*np.log10(gr),'доля выше порога',(np.abs(mix).max(1)>.8).mean())
