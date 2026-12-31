# sheet.sh папка кадры ширина высота выход
cd /home/user/w/L; for i in $(echo $2 | tr , ' '); do rm -f /home/user/w/L/$1/png/$(printf %04d $i).png; done
python3 film_post.py -- in=/home/user/w/L/$1 out=/home/user/w/L/$1/png n=$2, st=3 w=$3 h=$4 2>&1 | grep -i error
python3 -c "
import cv2,numpy as np,sys
n=[int(x) for x in '$2'.split(',')]; i=[cv2.imread(f'$1/png/{k:04d}.png') for k in n]; c=min(len(i),${6:-4}); 
while len(i)%c: i.append(i[0]*0)
cv2.imwrite('$5',np.vstack([np.hstack(i[a:a+c]) for a in range(0,len(i),c)]),[1,90])"
