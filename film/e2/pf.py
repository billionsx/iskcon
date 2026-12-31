#!/usr/bin/env python3
# общий исполнитель частей. pf.py still|render|compose|final|frames|all ЧАСТЬ [кадр ...]
import sys,os,json,time,math,subprocess,importlib.util,numpy as np
R=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,R);W,H=1920,1080;FPS=24;XF=24;CH=96
def load(n):
    n='%02d'%int(n) if str(n).isdigit() else n;sp=importlib.util.spec_from_file_location('part'+n,f'{R}/parts/part{n}.py');m=importlib.util.module_from_spec(sp);sp.loader.exec_module(m);m.N=n;m.OUT=os.environ.get('PF_OUT','/home/user/film/out2')+f'/{n}/';os.makedirs(m.OUT,exist_ok=True)
    m.ids=[s['id'] for s in m.SH];assert len(set(m.ids))==len(m.ids),'повтор id';m.by={s['id']:s for s in m.SH};m.START={};a=0
    for s in m.SH: m.START[s['id']]=a;a+=s['dur']
    m.TOTAL=a+1;return m
nf=lambda s:int(round((s['dur']+1)*FPS)) # с хвостом в секунду
X264=lambda crf,pre,thr:['-c:v','libx264','-preset',pre,'-crf',str(crf),'-threads',str(thr),'-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-g','48']
def enc(p,args,w=W,h=H): return subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{w}x{h}','-r',str(FPS),'-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv',*args,p],stdin=subprocess.PIPE)
# --- рисование
def one(s,t,i,n=None):
    import kinds;from core import frame
    f,df=kinds.KIND[s['kind']];q={**df,**s};D=q['dur'];r={}
    def d(tt,j):
        v=f(q,tt+q.get('t0',0),j,D)
        if isinstance(v,dict): r.update(v)
    bl=kinds.val(q['bloom'],t,D);ex=kinds.val(q['expo'],t,D)
    im=frame(d,t,n or q['n'],expo=ex,raw=q['raw'],bloom=bl,seed=i,vig=q['vig']);return im,r
def work(part,q,res):
    os.environ['LP_NUM_THREADS']='1';m=load(part)
    while True:
        k=q.get()
        if k is None: return
        sid,a,b=k;p=f'{m.OUT}{sid}_{a:05d}'
        try:
            t0=time.time();e=enc(p+'.tmp.mp4',X264(12,'superfast',1));pl={}
            for i in range(a,b):
                im,r=one(m.by[sid],i/FPS,i);e.stdin.write(im.tobytes())
                if r: pl[i]=r
            e.stdin.close();assert e.wait()==0;json.dump(pl,open(p+'.json','w'));os.rename(p+'.tmp.mp4',p+'.mp4');res.put((sid,a,b,time.time()-t0,None))
        except Exception as x: import traceback;res.put((sid,a,b,0,traceback.format_exc()))
def ffn(p): # число кадров
    try: return int(subprocess.run(['ffprobe','-v','error','-count_packets','-select_streams','v','-show_entries','stream=nb_read_packets','-of','csv=p=0',p],capture_output=True,text=True).stdout.strip().strip(','))
    except ValueError: return 0
def render(m,ids,jobs):
    import multiprocessing as mp;mp.set_start_method('spawn',force=True);q,res=mp.Queue(),mp.Queue();todo=[]
    for sid in ids:
        N=nf(m.by[sid])
        if os.path.exists(m.OUT+sid+'.mp4') and ffn(m.OUT+sid+'.mp4')==N: continue
        for a in range(0,N,CH):
            if not os.path.exists(f'{m.OUT}{sid}_{a:05d}.mp4'): todo.append((sid,a,min(N,a+CH)))
    for k in todo: q.put(k)
    J=min(jobs,max(1,len(todo)));[q.put(None) for _ in range(J)];ps=[mp.Process(target=work,args=(m.N,q,res)) for _ in range(J if todo else 0)];[p.start() for p in ps];t0=time.time();cost={};bad=0;done=0
    for i in range(len(todo)):
        while True:
            try: sid,a,b,dt,er=res.get(timeout=30);break
            except Exception:
                if not any(p.is_alive() for p in ps): print('рабочие остановились');bad=1;break
        if bad==1 and not any(p.is_alive() for p in ps): break
        if er: print('ОШИБКА',sid,a,er,flush=True);bad=2
        done+=b-a;c=cost.setdefault(sid,[0,0]);c[0]+=dt;c[1]+=b-a;print(f'{sid} {b}/{nf(m.by[sid])}  {time.time()-t0:.0f} с, {(time.time()-t0)/max(done,1):.3f} с/кадр',flush=True)
    for sid in ids:
        N=nf(m.by[sid]);cs=[f'{m.OUT}{sid}_{a:05d}' for a in range(0,N,CH)]
        if not all(os.path.exists(c+'.mp4') for c in cs): continue
        open(m.OUT+sid+'.txt','w').write(''.join(f"file '{c}.mp4'\n" for c in cs));subprocess.run(['ffmpeg','-y','-loglevel','error','-f','concat','-safe','0','-i',m.OUT+sid+'.txt','-c','copy',m.OUT+sid+'.mp4'],check=True)
        pl={};[pl.update(json.load(open(c+'.json'))) for c in cs];json.dump(pl,open(m.OUT+sid+'.json','w'))
        if ffn(m.OUT+sid+'.mp4')==N: [os.remove(c+x) for c in cs for x in('.mp4','.json')];os.remove(m.OUT+sid+'.txt')
        else: print(sid,'число кадров не сошлось')
    for s,(t,n) in cost.items(): print(f'{s} {m.by[s]["kind"]}: {t/n:.2f} с ядра на кадр')
    return bad
# --- надписи и переход
class Rd:
    def __init__(s,p,skip=0): s.p=subprocess.Popen(['ffmpeg','-loglevel','error','-threads','2',*(['-ss',str(skip/FPS)] if skip else []),'-i',p,'-vf','scale=in_color_matrix=bt709','-f','rawvideo','-pix_fmt','rgb24','-'],stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,bufsize=W*H*3);s.last=np.zeros((H,W,3),'u1')
    def get(s):
        b=s.p.stdout.read(W*H*3)
        if len(b)==W*H*3: s.last=np.frombuffer(b,'u1').reshape(H,W,3)
        return s.last.copy()
    def end(s): s.p.stdout.close();s.p.kill();s.p.wait()
def seg(m,k,langs=('ru','en'),thr=1):
    import cv2;from overlay import Overlay;cv2.setNumThreads(1)
    O=Overlay(getattr(m,'T',[]),getattr(m,'CR',None),getattr(m,'LAB',None),m.SH);i=m.ids.index(k);s=m.by[k];last=i==len(m.ids)-1;N=int(round(s['dur']*FPS))+(FPS if last else 0);r=Rd(m.OUT+k+'.mp4');pl=json.load(open(m.OUT+k+'.json'));pr=None
    if i: p=m.SH[i-1];pd=p['dur'];pr=Rd(m.OUT+p['id']+'.mp4',int(round(pd*FPS)));ppl=json.load(open(m.OUT+p['id']+'.json'))
    Es={l:(enc(f'{m.OUT}seg_{l}_{k}.tmp.mp4',[*X264(20,'fast',thr),'-tune','film','-maxrate','9M','-bufsize','18M']),enc(f'{m.OUT}lite_{l}_{k}.tmp.mp4',[*X264(25,'veryfast',1),'-maxrate','2200k','-bufsize','4400k'],1280,720)) for l in langs}
    for n in range(N):
        f=r.get();p=pr.get() if pr and n<XF else None
        for l in langs:
            a=O.draw(f.copy(),k,n/FPS,l,pl.get(str(n)))
            if p is not None: q=O.draw(p.copy(),m.ids[i-1],pd+n/FPS,l,ppl.get(str(int(round(pd*FPS))+n)));x=(n+.5)/XF;x=x*x*(3-2*x);a=cv2.addWeighted(q,1-x,a,x,0)
            g=1.
            if i==0: g*=min(1,n/60)
            if last: g*=min(1,max(0,(N-n)/40))
            if g<1: a=cv2.convertScaleAbs(a,alpha=g)
            Es[l][0].stdin.write(a.tobytes());Es[l][1].stdin.write(cv2.resize(a,(1280,720),interpolation=cv2.INTER_AREA).tobytes())
    for l in langs:
        for e,q in zip(Es[l],('seg','lite')): e.stdin.close();assert e.wait()==0;os.rename(f'{m.OUT}{q}_{l}_{k}.tmp.mp4',f'{m.OUT}{q}_{l}_{k}.mp4')
    r.end();pr and pr.end();return k
def _seg(a): m=load(a[0]);return seg(m,a[1])
def stillov(m,sid,ts,lang):
    """неподвижные кадры с надписями"""
    from core import save;from overlay import Overlay
    O=Overlay(getattr(m,'T',[]),getattr(m,'CR',None),getattr(m,'LAB',None),m.SH);s=m.by[sid];fs=[]
    for t in ts: im,r=one(s,t,int(t*FPS));im=im.copy();raw=im.copy();O.draw(im,sid,t,lang,r);p=f'/tmp/pf_{m.N}_{sid}_{lang}_{t:05.1f}.jpg';save(im,p);fs.append(p)
    return fs
def main():
    if sys.argv[1:2]==['time']: os.environ['LP_NUM_THREADS']='1'
    c,part,ids=sys.argv[1],sys.argv[2],[a for a in sys.argv[3:] if not a.startswith('-')];op=dict(a[1:].split('=') for a in sys.argv[3:] if a.startswith('-') and '=' in a);m=load(part);jobs=int(op.get('j',4))
    for a in ids: assert a in m.by,f'нет кадра {a}'
    al=ids or m.ids
    if c=='still': # -l=ru|en  -t=секунды через запятую
        fs=[]
        for s in al:
            D=m.by[s]['dur'];ts=[float(x) for x in op['t'].split(',')] if 't' in op else sorted({round(D*u,1) for u in(.06,.5,.95)}|({round((x[1]+x[2])/2,1) for x in getattr(m,'T',[]) if x[0]==s} if op.get('l') else set()))
            a=time.time();fs+=stillov(m,s,ts,op.get('l','ru'));print(s,m.by[s]['kind'],f'{(time.time()-a)/len(ts):.2f}',flush=True)
        sheet(fs,op.get('o','/tmp/s.jpg'))
    elif c=='time':
        os.environ.setdefault('LP_NUM_THREADS','1')
        for s in al:
            D=m.by[s]['dur'];one(m.by[s],D*.5,0);a=time.time();[one(m.by[s],D*.5+i/FPS,i) for i in range(1,6)];print(s,m.by[s]['kind'],f'{(time.time()-a)/5:.3f} с ядра на кадр',flush=True)
    elif c=='render': sys.exit(render(m,al,jobs))
    elif c=='compose':
        from multiprocessing import get_context
        with get_context('spawn').Pool(jobs) as P:
            for k in P.imap_unordered(_seg,[(part,k) for k in al if ids or not os.path.exists(f'{m.OUT}lite_en_{k}.mp4')],1): print(k,'готов',flush=True)
    elif c=='frames':
        ok=1
        for s in m.SH:
            a=ffn(m.OUT+s['id']+'.mp4') if os.path.exists(m.OUT+s['id']+'.mp4') else 0;N=int(round(s['dur']*FPS))+(FPS if s is m.SH[-1] else 0);b=[ffn(f'{m.OUT}{q}_{l}_{s["id"]}.mp4') if os.path.exists(f'{m.OUT}{q}_{l}_{s["id"]}.mp4') else 0 for q in('seg','lite') for l in('ru','en')];g=a==nf(s) and all(x==N for x in b);ok&=g;print(s['id'],s['kind'],a,'/',nf(s),b,'/',N,'верно' if g else 'НЕТ')
        print('начала кадров:',{k:round(v,1) for k,v in m.START.items()},'всего',m.TOTAL,'с');sys.exit(0 if ok else 1)
    elif c=='sound': import voice;voice.build(m)
    elif c=='final':
        import voice
        if 'nosound' not in op: voice.build(m)
        for l in('ru','en'):
            for q,o,br in(('seg',f'final_{l}.mp4','192k'),('lite',f'final_{l}_720.mp4','128k')):
                f=f'{m.OUT}{q}_{l}.txt';open(f,'w').write(''.join(f"file '{m.OUT}{q}_{l}_{k}.mp4'\n" for k in m.ids));subprocess.run(['ffmpeg','-y','-loglevel','error','-f','concat','-safe','0','-i',f,'-i',m.OUT+'sound.wav','-map','0:v','-map','1:a','-c:v','copy','-c:a','aac','-b:a',br,'-metadata','title='+getattr(m,'TITLE',{}).get(l,''),'-movflags','+faststart','-shortest',m.OUT+o],check=True);print(m.OUT+o,ffn(m.OUT+o),'кадров',os.path.getsize(m.OUT+o)>>20,'МБ')
def sheet(fs,o,w=960):
    from PIL import Image
    if not fs: return
    c=2;h=w*9//16;S=Image.new('RGB',(w*c,h*((len(fs)+c-1)//c)));[S.paste(Image.open(q).resize((w,h),Image.LANCZOS),(i%c*w,i//c*h)) for i,q in enumerate(fs)];S.save(o,quality=90);print(o)
if __name__=='__main__': main()
