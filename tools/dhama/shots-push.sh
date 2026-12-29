#!/bin/sh
# Снимки проверки в отдельную ветку: shots-push.sh <папка> <ветка>. Нужны TOKEN и GITHUB_REPOSITORY. Файлов сайта не касается.
set -e
cd "$1"; git init -q; git add -A
git -c user.name=bot -c user.email=bot@users.noreply.github.com commit -qm "Снимки книги [skip pdf]"
git push -qf "https://x-access-token:$TOKEN@github.com/$GITHUB_REPOSITORY" "HEAD:refs/heads/$2"
