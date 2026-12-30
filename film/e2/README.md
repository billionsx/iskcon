# Движок частей 2–10 (e2)
Работать из /home/user/film/e2. Часть: parts/partNN.py. Готовое: /home/user/film/out2/NN/.

    python3 pf.py still 02 [кадр …] [-t=2,7] [-l=ru|en] [-o=файл]   кадры с надписями, лист /tmp/s.jpg (без -t: 6 %, 50 %, 95 %)
    python3 pf.py time 02 [кадр …]        секунд одного ядра на кадр
    python3 pf.py render 02 [кадр …]      4 рабочих, куски по 96 кадров; повторный запуск продолжает с места. Правка кадра: сначала удалить out2/02/ID.mp4 и ID_*.mp4
    python3 pf.py compose 02 [кадр …]     надписи, переход 1 с, сразу конечный 1080p и 720p, ru и en (без имён готовые пропускает, с именами переделывает)
    python3 pf.py frames 02               число кадров и начала кадров
    python3 pf.py sound 02 / final 02 [-nosound=1]   звук −18 LUFS и склейка final_{ru,en}.mp4, final_{ru,en}_720.mp4
Долгое запускать через run_in_background. После смены кадра переделать compose и для следующего (переход берёт хвост предыдущего).

Файл части: from kinds import K,tally; SH, T, CR, LAB, TITLE=dict(ru,en), MOOD. Примеры каждого вида: parts/partdemo.py и parts/parttest.py.
K(a,b) мягкий ход от начала к концу; K(a,b,'ez'|'lin'); K([(сек,знач),…]) по ключам. Ходом может быть любой числовой параметр.
Общее у кадра: id, dur, kind, n (подкадры), bloom, expo, vig, t0, credits=True|шаг, counter=…, lab={ключ:(t0,t1)}, labdy={ключ:сдвиг}, snd={…}, phrase=[(сек,[(ступень,длит)],громк)], bells=[сек], horn=[сек], mrid=0..1.
T: (кадр,t0,t1,x,y,'l'|'d'|'p'|'t',ширина,dict(ru=(дата,слова[,чьи]),en=(…))).

Снимок в глубину: python3 autolayers.py ИМЯ (сетка), затем street|plain|far|flat с рамками obj=/poly=/tree= (справка: без аргументов). Печатает готовую строку кадра. Ручная правка spec/ИМЯ.json, пересборка: python3 layers.py ИМЯ.
Звук: snd-ключи sea engine rain wind plane night press reel music; MOOD: sa, scale(bhupali yaman bhairavi shivranjani desh), tanpura, pad, phr(0..1), mrid(0..1), bpm, seed.
