#!/bin/bash
# Ленты сцен (apps/web/src/dhama/tape.ts) из снятых движений: H.264 Main без кадров «вперёд», ключевой каждый шестой, без звука.
#   reels.sh <папка с движениями> <папка reels>
S=$1; O=$2; mkdir -p "$O"
e() { [ -f "$O/$2.mp4" ] || ffmpeg -v error -y -i "$S/$1.mp4" -an -vf "$3,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv" -c:v libx264 -preset medium -profile:v "${5:-main}" -pix_fmt yuv420p -crf "$4" -bf 0 -g 6 -keyint_min 6 -sc_threshold 0 -x264-params "ref=3:aq-mode=3:colorprim=bt709:transfer=bt709:colormatrix=bt709" -movflags +faststart "$O/$2.mp4"; }
# Русских надписей в сцене имени нет («Убрать русские надписи здесь», владелец, 31.12.2026): санскрит переходит сразу в латиницу на всех языках. В снятом движении между ними стоит
# кириллица; её кадры вынуты там, где буквы рассыпаны в нити, и четыре кадра нитей сведены друг с другом. Кадр исходника → кадр ленты знает plates.ts (sung и PLATES.name).
SEAM="blend=all_expr='A*(4-N)/5+B*(N+1)/5':shortest=1"; T="setpts=PTS-STARTPTS"
ONE="split=4[a][b][c][d];[a]trim=end_frame=145,$T[a1];[b]trim=start_frame=145:end_frame=149,$T[b1];[c]trim=start_frame=233:end_frame=237,$T[c1];[d]trim=start_frame=237,$T[d1];[b1][c1]$SEAM[s1];[a1][s1][d1]concat=n=3"   # Харе Кришна: 522 → 434 кадра
TWO="split=7[a][b][c][d][e][f][g];[a]trim=end_frame=135,$T[a1];[b]trim=start_frame=135:end_frame=139,$T[b1];[c]trim=start_frame=223:end_frame=227,$T[c1];[d]trim=start_frame=227:end_frame=424,$T[d1];[e]trim=start_frame=424:end_frame=428,$T[e1];[f]trim=start_frame=511:end_frame=515,$T[f1];[g]trim=start_frame=515,$T[g1];[b1][c1]$SEAM[s1];[e1][f1]$SEAM[s2];[a1][s1][d1][s2][g1]concat=n=5"   # и Гауранга, здесь имена приходят на десять кадров раньше: 588 → 413 кадров
# профиль Main и стороны кратны 16: на High Safari на раннере отвечает «Decoder failure» (проверка: gauge.sh … shots … tapes). Пропорцию возвращает шейдер
P=scale=864:1872:flags=lanczos; D=scale=1440:816:flags=lanczos
e "Врадж, лотос раскрывается, Mac" vraja-d "scale=1440:800:flags=lanczos" 24 &
e "../движение/ГАУРАНГА из звука, три письма, iPhone" gauranga-m "$TWO,scale=960:-2:flags=lanczos,crop=960:1376:0:0" 30 &   # верх кадра: имена над словами
e "../движение/ГАУРАНГА из звука, три письма, Mac" gauranga-d "$TWO,select=not(mod(n\,2)),setpts=N/(FRAME_RATE*TB),scale=1440:800:flags=lanczos" 26 &   # каждый второй кадр
e "../движение/Святое имя из звука, iPhone" holy-m "$ONE,scale=960:-2:flags=lanczos,crop=960:1376:0:0" 30 &
e "../движение/Святое имя из звука, Mac" holy-d "$ONE,select=not(mod(n\,2)),setpts=N/(FRAME_RATE*TB),scale=1440:800:flags=lanczos" 25 &   # последние кадры стоят картинами worlds/holy-*.webp
O2=scale=1600:912:flags=lanczos
e "Океан премы 2, спокойная вода, петля, iPhone" calm-m "$P" 28 & e "Океан премы 2, спокойная вода, петля, Mac" calm-d "$O2" 28 & wait
e "Океан премы 2, вода под двумя светами, петля, iPhone" twin-m "$P" 28 & e "Океан премы 2, вода под двумя светами, петля, Mac" twin-d "$O2" 28 & wait
e "Океан премы 3, волна поднимается, iPhone" wave-m "$P" 29 & e "Океан премы 3, волна поднимается, Mac" wave-d "$O2" 29 & wait
e "Океан премы 3, волна стоит, петля, iPhone" waveloop-m "$P" 29 & e "Океан премы 3, волна стоит, петля, Mac" waveloop-d "$O2" 29 & wait
e "Океан премы 3, золотое цунами поднимается и накрывает, iPhone" tsu-m "$P" 29 & e "Океан премы 3, золотое цунами поднимается и накрывает, Mac" tsu-d "$O2" 29 & wait
e "Океан премы 3, золотое цунами стоит, петля, iPhone" tsuloop-m "$P" 29 & e "Океан премы 3, золотое цунами стоит, петля, Mac" tsuloop-d "$O2" 29 & wait
e "Океан премы 3, према заливает планету, iPhone" planet-m "$P" 29 & e "Океан премы 3, према заливает планету, Mac" planet-d "$O2" 29 & wait
e "Океан премы 3, планета в преме, петля, iPhone" planetloop-m "$P" 29 & e "Океан премы 3, планета в преме, петля, Mac" planetloop-d "$O2" 29 & wait
e "Древо Гауранги Махапрабху, петля, Mac" tree-d "scale=1728:960:flags=lanczos" 24 & e "Древо Гауранги Махапрабху, петля, iPhone" tree-m "crop=1158:1438:48:444,scale=896:1120:flags=lanczos" 27 & wait
e "../движение/Лиана бхакти, движение" creeper "scale=896:1056:flags=lanczos" 30   # один ролик на три экрана, 24 кадра на ступень
ls -la "$O"
