import cv2,sys
# cover.py NN файл cx cy k : обложка части 16:9, три размера
n,f,cx,cy,k=sys.argv[1],sys.argv[2],*map(float,sys.argv[3:6]);im=cv2.imread(f);H,W=im.shape[:2];w=int(min(W,H*16/9)*k);h=int(w*9/16);x=int((W-w)*cx);y=int((H-h)*cy);c=im[y:y+h,x:x+w]
for q in(1440,960,640): cv2.imwrite(f'/home/user/film/cov/part{n}-{q}.webp',cv2.resize(c,(q,q*9//16),interpolation=cv2.INTER_AREA if w>q else cv2.INTER_CUBIC),[cv2.IMWRITE_WEBP_QUALITY,82])
cv2.imwrite(f'/tmp/cov{n}.jpg',cv2.resize(c,(640,360)))
