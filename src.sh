R=53274574803; N=$(gh api repos/billionsx/iskcon/actions/runs/$R/jobs --jq '[.jobs[]|select(.status=="completed")]|length'); echo готово $N; [ "$N" -ge ${1:-3} ] || exit 0
/home/claude/look/get.sh 2>&1 | grep -E "^[0-3] "; cd /home/claude/media/res/look; grep -h НАЖ g*/log.txt; python3 - <<'P'
from PIL import Image
import glob
fs=[f for i in range(4) for f in sorted(glob.glob(f'g{i}/*src*'))]
H=430;rows=[[]];x=0
for f in fs:
    a=Image.open(f).convert('RGB'); a=a.resize((int(a.width*H/a.height),H))
    if x+a.width>2000: rows.append([]);x=0
    rows[-1].append(a);x+=a.width+6
o=Image.new('RGB',(2000,len(rows)*(H+6)),(60,0,60))
for j,r in enumerate(rows):
    x=0
    for a in r: o.paste(a,(x,j*(H+6)));x+=a.width+6
o.save('src.jpg',quality=85);print(len(fs))
P
