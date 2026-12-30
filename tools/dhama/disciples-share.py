#!/usr/bin/env python3
"""Типографические карточки ссылок. Никаких изображений лица или чужих снимков.
Шрифт Noto Sans, 1200×630. Запуск из корня: python3 tools/dhama/disciples-share.py.
"""
import json
from pathlib import Path
from PIL import Image,ImageFont,ImageDraw
ROOT=Path(__file__).resolve().parents[2]
profiles=json.loads((ROOT/'apps/web/src/dhama/disciples/profiles.json').read_text())
out=ROOT/'apps/web/public/share/disciples';out.mkdir(parents=True,exist_ok=True)
base=Path('/usr/share/fonts/truetype/noto')
font_names={'en':'NotoSans-Regular.ttf','ru':'NotoSans-Regular.ttf','hi':'NotoSansDevanagari-Regular.ttf','bn':'NotoSansBengali-Regular.ttf'}
brand={'en':'Mahābhāva Dhāma','ru':'Махабхава Дхама','hi':'महाभाव धाम','bn':'মহাভাব ধাম'}
label={'en':'Documented chronology','ru':'Хронология по источникам','hi':'स्रोत-आधारित जीवनक्रम','bn':'নথিভুক্ত জীবনক্রম'}
def wrap(draw,text,font,width):
 from itertools import combinations
 words=text.split()
 for count in (1,2,3):
  candidates=[]
  for cuts in combinations(range(1,len(words)),count-1):
   indices=(0,*cuts,len(words))
   lines=[' '.join(words[indices[i]:indices[i+1]]) for i in range(count)]
   lengths=[draw.textlength(x,font=font) for x in lines]
   if max(lengths)>width:continue
   orphan=1000000 if count>1 and len(lines[-1].split())==1 else 0
   candidates.append((orphan+sum((a-sum(lengths)/count)**2 for a in lengths),lines))
  if candidates:
   cost,lines=min(candidates,key=lambda x:x[0])
   if cost<1000000:return lines
 return [text] if draw.textlength(text,font=font)<=width else []
for p in profiles:
 for l,f in font_names.items():
  img=Image.new('RGB',(1200,630),(0,0,0));draw=ImageDraw.Draw(img)
  normal=base/f
  small=ImageFont.truetype(str(normal),28);subtitle=ImageFont.truetype(str(normal),32)
  for size in range(66,38,-2):
   name=ImageFont.truetype(str(normal),size)
   lines=wrap(draw,p['name'][l],name,1000)
   if lines and len(lines)<=3:break
  y=204
  draw.text((100,72),brand[l],font=small,fill=(134,134,139))
  for line in lines:
   draw.text((100,y),line,font=name,fill=(245,245,247));y+=int(size*1.32)
  draw.text((100,y+22),p['years'],font=subtitle,fill=(134,134,139))
  draw.text((100,540),label[l],font=small,fill=(245,245,247))
  img.save(out/(p['id']+'-'+l+'.jpg'),quality=92,optimize=True)
