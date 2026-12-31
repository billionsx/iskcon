#!/bin/bash
# job3.sh движок лента экран кадров ss: снять, свернуть в мастер, оставить только нужные кадры
cd $(dirname "$0"); D=oc/v3-$2-$3
declare -A T=([wave]="волна поднимается" [waveloop]="волна стоит, петля" [tsu]="золотое цунами поднимается и накрывает" [tsuloop]="золотое цунами стоит, петля" [planet]="према заливает планету" [planetloop]="планета в преме, петля")
python3 $1.py kind=$2 scr=$3 n=0-$4 out=$D ss=$5 th=2 || exit 1
[ "$(ls $D | wc -l)" = "$4" ] || { echo "НЕПОЛНО $2 $3"; exit 1; }
[ $3 = d ] && N=Mac || N=iPhone
ffmpeg -v error -y -framerate 30 -i $D/%04d.png -c:v libx264 -preset medium -crf 12 -pix_fmt yuv420p -color_primaries bt709 -color_trc bt709 -colorspace bt709 -vf "scale=out_color_matrix=bt709:out_range=tv" "${SHOTS:?папка с движениями}/Океан премы 3, ${T[$2]}, $N.mp4" || exit 1
mkdir -p oc/first; cp $D/0000.png oc/first/$2-$3.png; for i in $(seq 1 $(($4-1))); do rm -f "oc/v3-$2-$3/$(printf %04d $i).png"; done; echo "ГОТОВО $2 $3"
