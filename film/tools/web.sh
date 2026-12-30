#!/bin/bash
# web.sh NN: из out2/NN/final_{ru,en}.mp4 делает файлы сайта part{NN}-{ru,en}-1080.mp4 (HEVC 10 бит, меньше 88 МБ)
N=$1; O=/home/user/film/web; mkdir -p $O; cd /home/user/film/out2/$N || exit 1
for l in ru en; do
 f=final_$l.mp4; D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 $f); B=$(python3 -c "print(int(min(2600,84e6*8/$D/1000-160)))")
 for p in 1 2; do
  if [ $p = 1 ]; then E="-an -f null /dev/null"; else E="-c:a aac -b:a 160k -tag:v hvc1 -movflags +faststart $O/part$N-$l-1080.mp4"; fi
  nice -n 8 ffmpeg -y -loglevel error -i $f -map 0:v -map 0:a -c:v libx265 -preset fast -pix_fmt yuv420p10le -b:v ${B}k -x265-params "pass=$p:stats=/tmp/x265_$N$l.log:vbv-maxrate=6000:vbv-bufsize=12000:keyint=96:aq-mode=3:colorprim=bt709:transfer=bt709:colormatrix=bt709:log-level=error" $E || exit 1
 done
 ls -la $O/part$N-$l-1080.mp4
done; echo ГОТОВО
