#!/bin/bash
# Ленты сцен (apps/web/src/dhama/tape.ts) из снятых движений: H.264 Main без кадров «вперёд», ключевой каждый шестой, без звука.
#   reels.sh <папка с движениями> <папка reels>
S=$1; O=$2; mkdir -p "$O"
e() { [ -f "$O/$2.mp4" ] || ffmpeg -v error -y -i "$S/$1.mp4" -an -vf "$3,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv" -c:v libx264 -preset medium -profile:v "${5:-main}" -pix_fmt yuv420p -crf "$4" -bf 0 -g 6 -keyint_min 6 -sc_threshold 0 -x264-params "ref=3:aq-mode=3:colorprim=bt709:transfer=bt709:colormatrix=bt709" -movflags +faststart "$O/$2.mp4"; }
# профиль Main и стороны кратны 16: на High Safari на раннере отвечает «Decoder failure» (проверка: gauge.sh … shots … tapes). Пропорцию возвращает шейдер
P=scale=864:1872:flags=lanczos; D=scale=1440:816:flags=lanczos
e "Врадж, лотос раскрывается, Mac" vraja-d "scale=1440:800:flags=lanczos" 24 &
e "../движение/ГАУРАНГА из звука, три письма, iPhone" gauranga-m "scale=960:-2:flags=lanczos,crop=960:1376:0:0" 30 &   # верх кадра: имена над словами
e "../движение/ГАУРАНГА из звука, три письма, Mac" gauranga-d "select=not(mod(n\,2)),setpts=N/(FRAME_RATE*TB),scale=1440:800:flags=lanczos" 26 &   # каждый второй кадр
e "../движение/Святое имя из звука, iPhone" holy-m "scale=960:-2:flags=lanczos,crop=960:1376:0:0" 30 &
e "../движение/Святое имя из звука, Mac" holy-d "select=not(mod(n\,2)),setpts=N/(FRAME_RATE*TB),scale=1440:800:flags=lanczos" 25 &   # последние кадры стоят картинами worlds/holy-*.webp
e "Океан премы, спокойная вода, петля, iPhone" calm-m "$P" 27 & e "Океан премы, спокойная вода, петля, Mac" calm-d "$D" 26 & wait
e "Океан премы, первая волна поднимается, iPhone" wave1-m "$P" 27 & e "Океан премы, вторая волна поднимается, iPhone" wave2-m "$P" 27 & e "Океан премы, третья волна поднимается, iPhone" wave3-m "$P" 27 & e "Океан премы, волна поднимается, Mac" wave-d "$D" 26 & wait
e "Океан премы, беспрецедентная волна поднимается, iPhone" great-m "$P" 27 & e "Океан премы, беспрецедентная волна, петля, iPhone" greatloop-m "$P" 27 & e "Океан премы, беспрецедентная волна поднимается, Mac" great-d "$D" 26 & e "Океан премы, беспрецедентная волна, петля, Mac" greatloop-d "$D" 26 & wait
e "Древо Гауранги Махапрабху, петля, Mac" tree-d "scale=1728:960:flags=lanczos" 24 & e "Древо Гауранги Махапрабху, петля, iPhone" tree-m "crop=1158:1438:48:444,scale=896:1120:flags=lanczos" 27 & wait
e "../движение/Лиана бхакти, движение" creeper "scale=896:1056:flags=lanczos" 25   # один ролик на три экрана, 24 кадра на ступень
ls -la "$O"
