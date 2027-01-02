#!/bin/bash
# забирает снимки экранов и складывает листы: get.sh → /home/claude/media/res/look/N-k.jpg
R=/home/claude/media/res/look; mkdir -p $R; cd $R
for i in 0 1 2 3; do rm -rf g$i; git clone -q --depth 1 -b site-gauge-tovp-$i https://github.com/billionsx/iskcon.git g$i 2>/dev/null & done; wait
python3 - <<'P'
from PIL import Image,ImageDraw
import glob,os
for i,(cols,w) in enumerate([(7,270),(5,380),(4,480),(7,270)]):
    fs=sorted(glob.glob(f'g{i}/*.jpg')); 
    if not fs: print(i,'нет'); continue
    a=Image.open(fs[0]); h=int(a.height*w/a.width); rows={0:3,1:3,2:4,3:3}[i]; per=cols*rows
    for k in range(0,len(fs),per):
        im=Image.new('RGB',(cols*(w+6),rows*(h+18)),(60,0,60))
        for j,f in enumerate(fs[k:k+per]):
            b=Image.open(f).convert('RGB').resize((w,h)); x,y=(j%cols)*(w+6),(j//cols)*(h+18); im.paste(b,(x,y+14)); ImageDraw.Draw(im).text((x+2,y+1),os.path.basename(f))
        im.save(f's{i}-{k//per}.jpg',quality=80)
    print(i,len(fs),h); print(open(f'g{i}/log.txt').read()[:900])
P
