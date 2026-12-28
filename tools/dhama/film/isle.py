# древо на острове: кадр из объёма в две картины сцены (телефон и Мак)
from PIL import Image
D='/mnt/project-files/dhama-shots/'; W='/tmp/build/apps/web/src/dhama/worlds/'
a=Image.open(D+'Древо Гауранги Махапрабху, Mac.jpg').convert('RGB'); w,h=a.size
# Мак: дерево стоит правее слов, небо сверху продолжено
import numpy as np
b=a.resize((3050,1685),Image.LANCZOS); n=np.pad(np.asarray(b),((115,0),(0,0),(0,0)),mode='edge').astype('f'); from PIL import ImageFilter; g=np.asarray(Image.fromarray(n.astype('u1')).filter(ImageFilter.GaussianBlur(30))).astype('f'); k=np.clip((230-np.arange(1800))/115,0,1)[:,None,None]; n=(n*(1-k)+g*k+np.random.default_rng(1).normal(0,1.2,n.shape)*k).clip(0,255).astype('u1'); C=Image.new('RGB',(2880,1800)); C.paste(Image.fromarray(n),(5,0)); C.save(W+'isle-d.webp',quality=80,method=6)
c=a.crop((round(.452*w),round(.09*h),round(.926*w),h)); print(c.size); c.resize((1300,round(1300*c.height/c.width)),Image.LANCZOS).save(W+'isle-m.webp',quality=80,method=6); print(Image.open(W+'isle-m.webp').size)
