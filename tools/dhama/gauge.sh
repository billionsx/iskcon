#!/bin/bash
# Мерка вёрстки на настоящем macOS из рабочей папки, без коммита в main и без выкладки.
#   gauge.sh start <имя> gauge '["402 714 ru","402 714 en"]' ['[0,1,2,3]']        — мерка страницы; части идут рядом
#   gauge.sh start <имя> layout '["402 714 ru"]' '[0]'                              — только разметка, без листания: минуты две
#   gauge.sh start <имя> shots '["402 714 ru"]' '[0]' "mds-heard,is-name"          — снимки сцен; all — вся страница, экран за экраном
#   gauge.sh get   <имя> [строк в категории] [категория]                           — ждёт до 100 секунд; готово — сводка, снимки в /tmp/gauge-out/<имя>
# REPO — другая рабочая папка. Пока dhama-gauge.yml не лежит в main, GitHub его не запускает: тогда он едет под именем dhama-mac.yml на пробной ветке.
set -e; cd "${REPO:-$(git rev-parse --show-toplevel)}"; G=repos/billionsx/iskcon/actions; NAME=$2; case "$NAME" in ""|*[!a-z0-9-]*) echo "имя: маленькие латинские буквы и цифры"; exit 1;; esac
IN=dhama-gauge-in-$NAME; OUT=dhama-gauge-$NAME; DIR=/tmp/gauge-out/$NAME; mkdir -p "$DIR"
if [ "$1" = start ]; then   # cp -p: без времени индекса git не замечает правку той же длины, сделанную в ту же секунду
  T=$(mktemp); cp -p "$(git rev-parse --git-path index)" "$T"; export GIT_INDEX_FILE=$T; git add -A apps tools .github docs/data/dhama; WF=dhama-gauge.yml
  if ! gh api "$G/workflows/$WF" >/dev/null 2>&1; then WF=dhama-mac.yml; O=$(sed 's/^name: dhama-gauge/name: dhama-mac/' .github/workflows/dhama-gauge.yml | git hash-object -w --stdin); git update-index --cacheinfo "100644,$O,.github/workflows/dhama-mac.yml"; fi
  C=$(git commit-tree "$(git write-tree)" -p HEAD -m "Мерка страницы [skip pdf]"); unset GIT_INDEX_FILE; rm -f "$T"; git push -q -f origin "$C:refs/heads/$IN" 2>/dev/null
  gh api -X POST "$G/workflows/$WF/dispatches" -f ref="$IN" -f "inputs[mode]=${3:-gauge}" -f "inputs[runs]=${4:-[\"402 714 ru\"]}" -f "inputs[parts]=${5:-[0,1,2,3]}" -f "inputs[scenes]=${6:-all}" -f "inputs[out]=$OUT"; echo "$C" > "$DIR/.commit"; echo "$WF" > "$DIR/.wf"; echo "отправлено: $OUT"; exit 0
fi
for i in $(seq 1 10); do
  R=$(gh api "$G/workflows/$(cat "$DIR/.wf")/runs?branch=$IN&per_page=5" --jq ".workflow_runs[]|select(.head_sha==\"$(cat "$DIR/.commit")\")|\"\(.id) \(.status) \(.conclusion)\"" | head -1); case "$R" in *completed*) break;; esac; sleep 9
done
echo "$R"; gh api "$G/runs/${R%% *}/jobs?per_page=60" --jq '.jobs[]|select(.name|startswith("gauge"))|"  \(.name) \(.status) \(.conclusion)"'; case "$R" in *completed*) ;; *) echo "ещё идёт, спросите снова"; exit 2;; esac
git fetch -q origin "$OUT"; find "$DIR" -mindepth 1 -maxdepth 1 ! -name '.*' -exec rm -r {} +; git archive FETCH_HEAD | tar x -C "$DIR"; if ls "$DIR"/*.jsonl >/dev/null 2>&1; then node tools/dhama/gauge.mjs report "$DIR" "${3:-40}" "${4:-}"; else ls "$DIR"/sheets | sed "s|^|$DIR/sheets/|"; fi
