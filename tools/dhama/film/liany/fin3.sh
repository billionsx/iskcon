cd /home/user/w/L; while [ ! -f film3_D.ok ]; do sleep 5; done
[ -f f2/D/pts.npz ] || cp t4/D/pts.npz f2/D/; mkdir -p f2/png
for r in 184-245 245-306 306-367; do python3 film_post.py -- in=/home/user/w/L/f2 out=/home/user/w/L/f2/png n=$r st=3 w=896 h=1056 > post3_$r.log 2>&1 & done; wait
python3 mango_post.py f2/png 184 367
ffmpeg -y -framerate 24 -i f2/png/%04d.png -frames:v 366 -vf "scale=896:1056:flags=lanczos,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv" -c:v libx264 -preset medium -profile:v main -pix_fmt yuv420p -crf 31.5 -bf 0 -g 6 -keyint_min 6 -sc_threshold 0 -x264-params "ref=3:aq-mode=3:colorprim=bt709:transfer=bt709:colormatrix=bt709" -movflags +faststart c33.mp4 > ff3.log 2>&1
ffmpeg -y -framerate 24 -i f2/png/%04d.png -c:v libx264 -preset slow -pix_fmt yuv420p -crf 14 master3.mp4 >> ff3.log 2>&1
python3 - <<'P'
import cv2,numpy as np
from PIL import Image
o=np.zeros((2416,2048,3),'u1')
for i in range(16): a=cv2.resize(cv2.imread(f'f2/png/{min(366,round((i+.55)*24)):04d}.png')[...,:3],(512,604),interpolation=cv2.INTER_AREA); o[i//4*604:i//4*604+604,i%4*512:i%4*512+512]=a
Image.fromarray(o[...,::-1]).save('sheet3.webp',quality=80,method=6); cv2.imwrite('st5.jpg',cv2.resize(o,(1400,1652),interpolation=cv2.INTER_AREA),[1,86])
P
touch fin3.ok
