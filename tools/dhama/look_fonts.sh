#!/bin/bash
# Снимки в облаке: шрифта Apple там нет, самый близкий — Inter. Без него буквы ṅ ḍ ś берутся из чужого жирного шрифта и вид обманывает.
(apt-get update && apt-get install -y fonts-inter) >/dev/null 2>&1 || exit 0
cat > /etc/fonts/local.conf <<'X'
<?xml version="1.0"?><!DOCTYPE fontconfig SYSTEM "fonts.dtd">
<fontconfig>
<match target="pattern"><test name="family"><string>system-ui</string></test><edit name="family" mode="prepend" binding="strong"><string>Inter</string></edit></match>
<match target="pattern"><test name="family"><string>sans-serif</string></test><edit name="family" mode="prepend" binding="strong"><string>Inter</string></edit></match>
</fontconfig>
X
fc-cache -f >/dev/null 2>&1; fc-match system-ui
