"""лист кадров pf.py still -> средние кадры (с надписью) в N столбца: view.py вход выход"""
import sys
from PIL import Image
im=Image.open(sys.argv[1]);w,h=im.size;cw,ch=w//2,540
n=(h//ch)*2;C=[im.crop((i%2*cw,i//2*ch,i%2*cw+cw,i//2*ch+ch)) for i in range(n)]
C=[c for i,c in enumerate(C) if i%3!=0] if len(sys.argv)<4 else C
C=[c.resize((640,360)) for c in C];k=4;R=-(-len(C)//k);o=Image.new('RGB',(640*k,360*R))
for i,c in enumerate(C): o.paste(c,(i%k*640,i//k*360))
H=o.height//2//360*360+360*(o.height//360%2)
o.crop((0,0,o.width,H)).save(sys.argv[2]+'_0.jpg',quality=85);o.crop((0,H,o.width,o.height)).save(sys.argv[2]+'_1.jpg',quality=85);print(o.size)
