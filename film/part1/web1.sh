#!/bin/bash
# первая часть для сайта: HEVC 10 бит, два прохода, меньше 88 МБ
l=$1;cd /home/user/film/out;D=392;B=$(python3 -c "print(int(min(2600,84e6*8/$D/1000-170)))")
X="stats=/tmp/x265_v2$l.log:vbv-maxrate=6000:vbv-bufsize=12000:keyint=96:aq-mode=3:colorprim=bt709:transfer=bt709:colormatrix=bt709:log-level=error"
ffmpeg -y -loglevel error -i final2_$l.mov -map 0:v -c:v libx265 -preset fast -pix_fmt yuv420p10le -b:v ${B}k -x265-params "pass=1:$X" -an -f null /dev/null && ffmpeg -y -loglevel error -i final2_$l.mov -map 0:v -map 0:a -c:v libx265 -preset fast -pix_fmt yuv420p10le -b:v ${B}k -x265-params "pass=2:$X" -c:a aac -b:a 160k -tag:v hvc1 -movflags +faststart ../web/voda2-$l-1080.mp4 && echo ГОТОВО $l
