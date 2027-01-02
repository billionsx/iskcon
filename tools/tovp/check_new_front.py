#!/usr/bin/env python3
"""P9 supplemental camera only; no model edits, no source photos embedded.

Run from repository root:
  OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 python tools/tovp/check_new_front.py
Pixel landmarks refer to g-y23-1920.webp (1920 x 1440), listed in the audit.
The signed conic residual is a first-order approximation; far from an arc it
is not a literal nearest-pixel distance. The top points and upper ring are
held out throughout. Prints the 12 sensitivity cases and JSON results.
"""
def setup(cam):
    az,d,h,f,pitch,px,py,roll=cam
    pos=np.array([d*np.sin(az),-d*np.cos(az),h]); right=np.array([np.cos(az),np.sin(az),0])
    up=np.array([-np.sin(az)*np.sin(pitch),np.cos(az)*np.sin(pitch),np.cos(pitch)])
    forward=np.cross(up,right)
    RR=np.array([right,-up,forward])
    K=np.array([[f*np.cos(roll),-f*np.sin(roll),px],[f*np.sin(roll),f*np.cos(roll),py],[0,0,1.]])
    mat=K@RR
    return np.c_[mat,-mat@pos]
def proj(mat,pt):
    q=mat@np.array([*pt,1.])
    return q[:2]/q[2]
from scipy.optimize import least_squares
import numpy as np,json
import sys
D={x['id']:x['m'] for x in json.load(open(sys.argv[1] if len(sys.argv)>1 else 'docs/tovp-model/dimensions.json'))['dimensions']}
C={'M':(D['photo.mainShell.fitCenterX'],D['photo.mainShell.fitCenterY'],D['el.ring']),'W':(-D['photo.sideRingBaseline']/2,0,D['photo.west.ringEL']),'E':(D['photo.sideRingBaseline']/2,0,D['photo.east.ringEL'])}
# g-y23 front, 1920x1440. Blue shell bases and eaves read from manual pixel grid; no tips or collars used for fitting.
obs={
'M':[(786,1075),(820,1062),(870,1052),(920,1048),(970,1047),(1020,1048),(1070,1052),(1120,1060),(1170,1075),(1198,1090)],
'E':[(1400,1196),(1450,1194),(1500,1194),(1550,1195),(1590,1203)],
'W':[(440,1205),(460,1198),(485,1195)],
'outer-west-front':[(252,1195),(280,1193),(310,1193),(340,1194),(370,1202),(387,1211)],
'inner-west-front':[(501,1077),(550,1070),(600,1071),(650,1073),(682,1085)],
'inner-east-front':[(1202,1063),(1245,1054),(1290,1052),(1330,1054),(1375,1057),(1386,1063)],
'outer-east-front':[(1639,1190),(1680,1185),(1720,1184),(1760,1184),(1783,1188)],
}
# Upper shell ring, separately held out: projected visible lower rim under gold collar.
upper={'M':[(950,869),(970,864),(990,863),(1010,865),(1030,870)],
       'E':[(1427,1079),(1440,1076),(1455,1075),(1470,1076),(1486,1080)]}
# safe holdout tip observations are separate, and none used in camera fitting.
hold={'main_chakra':(C['M'][:2]+(D['height.chakra'],),[995,752]),'main_mast':(C['M'][:2]+(D['height.tip'],),[999,720]),'east_chakra':(C['E'][:2]+(D['photo.east.chakraTopEL'],),[1439,1000]),'west_chakra':(C['W'][:2]+(D['photo.west.chakraTopEL'],),[580,1008])}
def get_ellipse(k):
 if k in C:
  r=D['main.diameter']/2 if k=='M' else D[{'E':'east','W':'west'}[k]+'.diameter']/2
  return C[k],r,r,3
 g='inner' if k.startswith('inner') else 'outer'
 p='photo.chhatri.'+k
 return (D[p+'.x'],D[p+'.y'],D['photo.'+g+'Chhatri.eaveEL']),D['photo.chhatri.'+g+'.roofWidth']/2,D['photo.chhatri.'+g+'.roofDepth']/2,9
def residual(mat,center,a,b,points):
 x,y,z=center
 H=np.column_stack([mat[:,0],mat[:,1],mat[:,2]*z+mat[:,3]])
 inv=np.linalg.inv(H)
 Q=inv.T@np.array([[1/a**2,0,-x/a**2],[0,1/b**2,-y/b**2],[-x/a**2,-y/b**2,x*x/a**2+y*y/b**2-1]])@inv
 o=np.c_[points,np.ones(len(points))]
 grad=2*o@Q
 return np.sum(o*(o@Q),axis=1)/np.linalg.norm(grad[:,:2],axis=1)
# 25mm EXIF 35mm-equivalent, 4:3 sensor => f approximately 1387px diagonally,
# or 1333px if equivalent based on width. Adobe Photoshop Express editing/crop unknown; deliberately broad prior.
def fun(cam,prior=1387,weights=True, omit=()):
 mat=setup(cam)
 errors=[]
 for k,pts in obs.items():
  if k in omit:continue
  c,a,b,s=get_ellipse(k)
  errors.extend(residual(mat,c,a,b,np.array(pts))/s)
 if weights:errors.extend([(cam[3]-prior)/200,(cam[6]-720)/90,(cam[5]-960)/90,(cam[2]-2)/5,cam[7]/.02])
 return errors
lo=np.array([-.8,70,-10,850,-1.05,700,450,-.1]);hi=np.array([.8,400,25,2050,.15,1220,1000,.1])
res=[]
for p in (1200,1387,1600):
 for omit in ((),('W',),('inner-west-front',),('outer-east-front','outer-west-front')):
  RR=[]
  for x0 in ([.15,180,2,p,-.3,960,720,0],[.15,175.82,-1.71,1307.22,-.64,1000.70,630.09,.03],[.06,179.76,2.11,1200.47,-.58,960.13,720.1,0]):
    rr=least_squares(lambda c:fun(c,p,True,omit),x0,bounds=(lo,hi),loss='soft_l1',max_nfev=300)
    RR.append(rr)
  r=min(RR,key=lambda r:r.cost);mat=setup(r.x)
  errs={k:residual(mat,*get_ellipse(k)[:3],np.array(pts)).tolist() for k,pts in obs.items()}
  scale=np.linalg.norm(proj(mat,(*C['M'][:2],D['height.tip']))-proj(mat,(*C['M'][:2],0)))
  hh={k:{'obs':pt,'pred':proj(mat,xyz).tolist(),'error_px':float(np.linalg.norm(proj(mat,xyz)-pt)),'error_percent':float(np.linalg.norm(proj(mat,xyz)-pt)/scale*100)} for k,(xyz,pt) in hold.items()}
  uu={}
  for k,pts in upper.items():
    family='main' if k=='M' else 'side'; dome='main' if k=='M' else 'east'
    xyz=(*C[k][:2],C[k][2]+D[dome+'.rise']); radius=D['photo.'+family+'Shell.upperDiameter']/2
    ee=residual(mat,xyz,radius,radius,np.array(pts))
    uu[k]={'rms_px':float(np.sqrt(np.mean(ee**2))), 'max_px':float(max(abs(ee))), 'max_percent':float(max(abs(ee))/scale*100)}
  row=dict(upper_holdout=uu,prior=p,omit=omit,camera=r.x.tolist(),mask=r.active_mask.tolist(),scale=scale,weighted_rms=float(np.sqrt(np.mean(r.fun**2))),errors=errs,holdout=hh)
  res.append(row)
  print(p,omit,'camera',np.round(r.x,2),'mask',r.active_mask,'scale',round(scale,2),'rms',round(row['weighted_rms'],2),'hold',[(k,round(v['error_percent'],2)) for k,v in hh.items()])
print('JSON_START'); print(json.dumps(res,indent=2))
