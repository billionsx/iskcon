#!/bin/bash
# выкладывает ветку страницы и зовёт снимки
set -e; cd /home/claude/iskcon; git add -A; git commit -qm "${1:-Раздел о Храме Ведического Планетария: правка} [skip pdf]" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>" || true; git push -qf origin claude/tovp 2>/dev/null
cd /home/claude/look; date > stamp; git add -A; git -c user.name=bot -c user.email=bot@users.noreply.github.com commit -qm "look"; git push -qf https://github.com/billionsx/iskcon.git claude/tovp-look; git rev-parse HEAD
