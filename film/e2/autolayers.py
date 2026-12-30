#!/usr/bin/env python3
"""Быстрая разметка снимка в глубину. Все координаты в долях ширины и высоты (0..1).
  autolayers.py ИМЯ                             только сетка для глаз, ничего не пишет
  autolayers.py ИМЯ street vp=.80,.36 w=9,3 cam=4        улица: точка схода, стены слева и справа в метрах от оси, высота камеры
  autolayers.py ИМЯ plain  h=.5 cam=1.7 d=30             земля и один задний план на расстоянии d
  autolayers.py ИМЯ far    h=.78 cam=20 d=900 water=.80,.86   дальний берег: вода между двумя линиями
  autolayers.py ИМЯ flat                                 один слой (портрет, документ): только медленный ход
  предметы: obj=x0,y0,x1,y1[,метры]  (GrabCut; без метров глубина по нижнему краю рамки на земле), tree=... (листва по цвету, рамку брать только над небом или ровным фоном), poly=метры:x,y;x,y;... (или 12>26: глубина от левого края к правому)
  sky=auto|none|доля  crop=x0,y0,x1,y1  clean=x0,y0,x1,y1  gs=строка начала земли
Пишет spec/ИМЯ.json и маски, собирает слои, печатает готовую строку кадра и лист /tmp/al_ИМЯ.jpg"""
import sys,json,os,cv2,numpy as np
from layers import run_json,P,A,SP
F=1500.
def main(a):
    name=a[0];mode=a[1] if len(a)>1 and '=' not in a[1] else None;op={};ob=[]
    for x in a[1:]:
        if '=' in x:
            k,v=x.split('=',1)
            if k in('obj','tree','poly'): ob.append((k,v))
            elif k=='clean': op.setdefault(k,[]).append([float(q) for q in v.split(',')])
            else: op[k]=[float(q) for q in v.split(',')] if v.replace('.','').replace(',','').replace('-','').isdigit() else v
    im=cv2.imread(P+name+'.jpg');cr=op.get('crop')
    if cr: H_,W_=im.shape[:2];im=im[int(cr[1]*H_):int(cr[3]*H_),int(cr[0]*W_):int(cr[2]*W_)].copy()
    lo=cv2.resize(im,(1600,int(round(1600*im.shape[0]/im.shape[1]))),interpolation=cv2.INTER_AREA);h,w=lo.shape[:2];g=lo.copy()
    for i in range(1,20):
        c=(60,220,255) if i%2==0 else (150,150,150);t=2 if i%2==0 else 1;cv2.line(g,(w*i//20,0),(w*i//20,h),c,t);cv2.line(g,(0,h*i//20),(w,h*i//20),c,t)
        if i%2==0: cv2.putText(g,'.%d'%(i//2),(w*i//20+4,26),0,.8,(0,0,255),2);cv2.putText(g,'.%d'%(i//2),(4,h*i//20-5),0,.8,(0,0,255),2)
    if mode is None: cv2.imwrite(f'/tmp/al_{name}.jpg',g);print(f'/tmp/al_{name}.jpg',im.shape);return
    L=[];save=lambda n,m:(cv2.imwrite(SP+n,(m>0).astype('u1')*255),n)[1];small=cv2.resize(lo,(400,h//4),interpolation=cv2.INTER_AREA);sh=small.shape[0]
    cam=op.get('cam',[1.7])[0];d=op.get('d',[40.])[0];vp=op.get('vp');hy=op['h'][0] if 'h' in op else vp[1] if vp else .45
    # небо
    sk=op.get('sky','auto');lim=hy if mode!='flat' else 1;sky=None
    if sk=='auto' and mode!='flat':
        G=cv2.cvtColor(small,cv2.COLOR_BGR2GRAY).astype('f4');lb=cv2.cvtColor(small,cv2.COLOR_BGR2LAB).astype('f4');sd=np.sqrt(np.maximum(cv2.blur(G*G,(7,7))-cv2.blur(G,(7,7))**2,0));top=max(6,int(sh*lim*.35));sm=sd<np.percentile(sd[:top],40)+2.
        if sm[:top].mean()>.08:
            # цвет неба меняется по высоте: опорная линия по строкам от гладких мест
            rows=np.arange(sh);ref=[np.median(lb[y][sm[y]],0) if sm[y].sum()>12 else None for y in range(int(sh*lim))];ok=[y for y in range(len(ref)) if ref[y] is not None];med=np.array([ref[y] for y in ok]);
            for y in range(1,len(ok)): # резкий скачок строки означает, что гладкое место уже не небо
                if np.abs(med[y]-med[y-1]).sum()>14: med[y]=med[y-1]
            R=np.stack([np.interp(rows,ok,cv2.blur(med[:,c:c+1].astype('f4'),(1,9))[:,0]) for c in range(3)],-1)[:,None];df=np.abs(lb-R)*np.array([1,1.6,1.6]);m=((df.sum(-1)<26)&(rows[:,None]<sh*min(1,lim+.02))).astype('u1');m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((3,3)));l=cv2.connectedComponents(m)[1];keep=[q for q in np.unique(l[:top]) if q and (l==q).sum()>60];m=np.isin(l,keep).astype('u1')
            M=cv2.resize(m,(w,h),interpolation=cv2.INTER_LINEAR);gg=np.where(cv2.erode(M,np.ones((9,9)))>0,1,np.where(cv2.dilate(M,np.ones((13,13)))>0,2,0)).astype('u1');gg[(gg==2)&(M>0)]=3;sky=M
            if (gg==1).sum()>500 and (gg==0).sum()>500: cv2.grabCut(lo,gg,None,np.zeros((1,65)),np.zeros((1,65)),2,cv2.GC_INIT_WITH_MASK);sky=cv2.morphologyEx(((gg==1)|(gg==3)).astype('u1'),cv2.MORPH_OPEN,np.ones((3,3)))
    elif isinstance(sk,list): sky=np.zeros((h,w),'u1');sky[:int(sk[0]*h)]=1
    if sky is not None: print('небо %.0f%%'%(sky.mean()*100))
    # предметы
    k=F*cam;done=np.zeros((h,w),'u1');near=1e9
    for i,(t,v) in enumerate(ob):
        if t=='poly': 
            dd,pt=v.split(':');pt=[[float(c) for c in q.split(',')] for q in pt.split(';')];ds=[float(q) for q in dd.split('>')];xs=[q[0] for q in pt];L.append((min(ds),dict(name=f'poly{i}',poly=[pt],gc=7,z=['z',ds[0]] if len(ds)==1 else ['x',min(xs),ds[0],max(xs),ds[1]])));near=min(near,*ds);continue
        v=[float(q) for q in v.split(',')];x0,y0,x1,y1=[int(q*s) for q,s in zip(v[:4],(w,h,w,h))];x0,y0,x1,y1=max(0,x0),max(0,y0),min(w,x1),min(h,y1);dd=v[4] if len(v)>4 else k/max(y1-hy*h,4)
        px,py=int((x1-x0)*.35)+20,int((y1-y0)*.25)+20;X0,Y0,X1,Y1=max(0,x0-px),max(0,y0-py),min(w,x1+px),min(h,y1+py);c=lo[Y0:Y1,X0:X1].copy();gm=np.zeros(c.shape[:2],'u1');gm[y0-Y0:y1-Y0,x0-X0:x1-X0]=3
        if t=='tree':
            lab=cv2.cvtColor(c,cv2.COLOR_BGR2LAB).astype('f4');sf=cv2.GaussianBlur(lab,(0,0),.8);ref=lab[max(0,y0-Y0):y1-Y0,x0-X0:x1-X0];hi=np.percentile(ref[...,0],70);bb=np.median(ref[...,2]);e=(sf[...,0]<hi-48)|(sf[...,2]>bb+13);dm=cv2.blur(e.astype('f4'),(61,61));gm=np.where((gm==3)&e&(dm>.02),1,0).astype('u1')
        else:
            cy,cx=(y0+y1)//2-Y0,(x0+x1)//2-X0;rx,ry=(x1-x0)*.16,(y1-y0)*.34;yy,xx=np.mgrid[0:c.shape[0],0:c.shape[1]];gm[((xx-cx)/max(rx,2))**2+((yy-cy)/max(ry,2))**2<1]=1
        if t=='obj': cv2.grabCut(c,gm,None,np.zeros((1,65)),np.zeros((1,65)),6,cv2.GC_INIT_WITH_MASK)
        m=((gm==1)|(gm==3)).astype('u1')
        if t=='obj': m=cv2.morphologyEx(cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((9,9))),cv2.MORPH_OPEN,np.ones((5,5)));l,_n,st,_=cv2.connectedComponentsWithStats(m)[1],0,cv2.connectedComponentsWithStats(m)[2],0;m=np.isin(l,[q for q in range(1,len(st)) if st[q,4]>.06*(m.sum()+1)]).astype('u1')
        M=np.zeros((h,w),'u1');M[Y0:Y1,X0:X1]=m;L.append((dd,dict(name=f'{t}{i}',mask=save(f'{name}_o{i}.png',M),**(dict(occ=11,solid=0) if t=='tree' else {}),z=['z',round(dd,2)])));near=min(near,dd)
    L=[q for _,q in sorted(L,key=lambda q:q[0])]
    if sky is not None: # небо за листвой тоже небо
        tm=np.zeros((h,w),'u1')
        for q in L:
            if q['name'].startswith('tree'): tm|=(cv2.imread(SP+q['mask'],0)>0).astype('u1')
        if tm.any():
            tm=cv2.dilate(tm,np.ones((17,17)));a_=cv2.blur((sky*(1-tm)).astype('f4'),(121,121));b_=cv2.blur((1-tm).astype('f4'),(121,121));sky=np.where((tm>0)&(a_>.6*b_),1,sky).astype('u1')
    if mode=='street':
        wl,wr=op.get('w',[8,8]);vx=vp[0]*w;hh=hy*h;s=op.get('sl',[None])[0]
        xl=lambda m:vx-F*m*0;yb=lambda x,m:hh+cam/m*abs(vx-x);yy,xx=np.mgrid[0:h,0:w];base=np.where(xx<vx,hh+cam/wl*(vx-xx),hh+cam/wr*(xx-vx));gr=yy>np.maximum(base,hh+6);ns=np.ones((h,w),bool) if sky is None else sky==0
        dl=lambda x,m:min(220.,F*m/max(abs(vx-x),F*m/220.));L.append(dict(name='земля',poly=[[[0,min(1,(hh+cam/wl*vx)/h)],[vp[0],(hh+5)/h],[1,min(1,(hh+cam/wr*(w-vx))/h)],[1,1],[0,1]]],fade=20,z=['g',hy,cam]))
        x1=vx-F*wl/220.;L.append(dict(name='стена слева',mask=save(f'{name}_wl.png',(yy<np.maximum(base,hh+6)+40)&ns&(xx<=vx+14)),z=['x',0.,round(dl(0,wl),2),x1/w,220.]))
        x1=vx+F*wr/220.;L.append(dict(name='стена справа',mask=save(f'{name}_wr.png',(yy<np.maximum(base,hh+6)+40)&ns&(xx>vx)),z=['x',x1/w,220.,1.,round(dl(w,wr),2)]))
    elif mode=='plain':
        gs=op.get('gs',[min(.98,hy+k/d/h)])[0];L.append(dict(name='земля',poly=[[[0,gs],[1,gs],[1,1],[0,1]]],fade=20,z=['g',hy,cam]));L.append(dict(name='задний план',mask=save(f'{name}_b.png',np.ones((h,w),'u1') if sky is None else sky==0),z=['z',d]))
    elif mode=='far':
        wa=op.get('water');ns=np.ones((h,w),'u1') if sky is None else (sky==0).astype('u1');W0=wa[0] if wa else 1.
        if wa and wa[1]<.995: L.append(dict(name='ближний берег',poly=[[[0,wa[1]],[1,wa[1]],[1,1],[0,1]]],fade=10,z=['g',hy,cam]))
        if wa: L.append(dict(name='вода',poly=[[[0,wa[0]],[1,wa[0]],[1,1],[0,1]]],fade=6,z=['g',hy,cam],water=1))
        L.append(dict(name='берег',mask=save(f'{name}_b.png',ns),z=['z',min(d,k/max((W0-hy)*h,1),300) if wa and W0>hy else min(d,300)]))
    if sky is not None or mode=='flat': L.append(dict(name='небо' if mode!='flat' else 'лист',z=['z',400. if mode!='flat' else 10.],solid=1))
    J=dict(layers=L)
    if cr:J['crop']=cr
    if 'clean' in op:J['clean']=op['clean']
    json.dump(J,open(SP+name+'.json','w'),ensure_ascii=False,indent=1);run_json(name)
    # ход камеры по ближнему предмету
    D=np.load(A+name+'.npz',allow_pickle=True);import core,tour
    q=tour.tour(name,wat=tour.waters(name));zs=[]
    for i,l in enumerate(J['layers']):
        z=l['z'];zs.append(z[1] if z[0]=='z' else min(z[2],z[4]) if z[0]=='x' else k/max((1-hy)*h,1) if z[0]=='g' else 10)
    n0=min(zs);a0=(-.030*n0,.004*n0,.01*n0);b0=(.026*n0,.014*n0,-.075*n0);zo=1.12;r=lambda v:'('+','.join('%.2f'%x for x in v)+')'
    if op.get('a'): a0=tuple(op['a'])
    if op.get('b'): b0=tuple(op['b'])
    lab=lo.copy();rng=[(80,80,255),(80,220,80),(255,150,60),(60,220,255),(255,80,255),(255,255,80),(120,160,255),(160,255,160),(200,120,255),(90,200,200)]
    for i in range(int(D['n'])-1,-1,-1):
        al=cv2.resize(D[f'l{i}'][...,3],(w,h),interpolation=cv2.INTER_AREA)[...,None]/255.*.42;lab=(lab*(1-al)+np.array(rng[i%10])*al).astype('u1')
    for i,l in enumerate(J['layers']):
        ys,xs=np.nonzero(cv2.resize(D[f'l{i}'][...,3],(w,h))>128)
        if len(xs): cv2.putText(lab,f"{i}",(int(np.median(xs))-10,int(np.median(ys))),0,1.3,(0,0,0),7);cv2.putText(lab,f"{i}",(int(np.median(xs))-10,int(np.median(ys))),0,1.3,(255,255,255),2)
        print(i,l['name'],l['z'])
    fit=lambda c:cv2.copyMakeBorder(cv2.resize(c,(int(540*c.shape[1]/c.shape[0]),540)) if c.shape[1]/c.shape[0]<16/9 else cv2.resize(c,(960,int(960*c.shape[0]/c.shape[1]))),0,0,0,0,0);S=np.zeros((1080,1920,3),'u1')
    for i,c in enumerate((g,lab)): c=fit(c);S[:c.shape[0],i*960:i*960+c.shape[1]]=c
    for i,p in enumerate((a0,b0)): c=core.frame(lambda t,j:q.draw(t,j,p,zoom=zo,hz=.0002 if mode=='far' else .0009),2.,1,raw=1);cv2.imwrite(f'/tmp/al_{name}_{i}.jpg',c[...,::-1]);S[540:,i*960:i*960+960]=cv2.resize(c[...,::-1],(960,540),interpolation=cv2.INTER_AREA)
    cv2.imwrite(f'/tmp/al_{name}.jpg',S);print(f"dict(id='..',dur=10,kind='tour',name='{name}',pos=K({r(a0)},{r(b0)}),zoom={zo}{'' if mode!='far' else ',hz=.0002'})");print(f'/tmp/al_{name}.jpg')
if __name__=='__main__':
    if len(sys.argv)<2: print(__doc__)
    else: main(sys.argv[1:])
