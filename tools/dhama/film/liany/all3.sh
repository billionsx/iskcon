cd /home/user/w/L; k() { python3 -c "print(','.join(str(i) for i in range($1,$2+1,3)))"; }
run() { for t in 1 2 3; do python3 film.py -- vid=jati sh=$1 keys=$(k $2 $3) dir=/home/user/w/L/f2 w=896 h=1056 spp=14 th=4 > film3_$1.log 2>&1 && break; done; touch film3_$1.ok; }
run BC 186 270; run D 261 366
