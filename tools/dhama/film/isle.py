# древо на острове: кадр из объёма в две картины сцены (телефон и Мак)
from PIL import Image
D='/mnt/project-files/dhama-shots/'; W='/tmp/build/apps/web/src/dhama/worlds/'
a=Image.open(D+'Древо Гауранги Махапрабху, Mac.jpg').convert('RGB'); w,h=a.size
a.resize((2400,1326),Image.LANCZOS).save(W+'isle-d.webp',quality=80,method=6)
c=a.crop((round(.452*w),round(.09*h),round(.926*w),h)); print(c.size); c.resize((1300,round(1300*c.height/c.width)),Image.LANCZOS).save(W+'isle-m.webp',quality=80,method=6); print(Image.open(W+'isle-m.webp').size)
