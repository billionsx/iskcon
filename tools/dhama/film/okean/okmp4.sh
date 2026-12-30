# кадры → мастера → ленты → картины; okmp4.sh kind...
S=${SHOTS:?папка с движениями}; cd oc
declare -A T=([calm]="спокойная вода, петля" [wave]="волна поднимается" [waveloop]="волна стоит, петля" [great]="беспрецедентная волна поднимается" [greatloop]="беспрецедентная волна, петля" [twin]="вода под двумя светами, петля")
for k in "$@"; do for s in d m; do [ $s = d ] && n=Mac || n=iPhone; ffmpeg -v error -y -framerate 30 -i $k-$s/%04d.png -c:v libx264 -preset medium -crf 12 -pix_fmt yuv420p -color_primaries bt709 -color_trc bt709 -colorspace bt709 -vf "scale=out_color_matrix=bt709:out_range=tv" "$S/Океан премы 2, ${T[$k]}, $n.mp4"; rm -f apps/web/src/dhama/reels/$k-$s.mp4; done; done
