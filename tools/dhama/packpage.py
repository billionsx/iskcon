# закрытый просмотр пробной сборки: index.html (по-русски) и en.html. python3 packpage.py <папка pack> <папка итога>
import sys,os,shutil,json,re,hashlib,base64
S,O=sys.argv[1],sys.argv[2]; os.makedirs(O,exist_ok=True)
files=sorted(os.path.relpath(os.path.join(d,f),S) for d,_,L in os.walk(S) for f in L if f not in('x.js','x.css','D.json','index.html','data.json') and not f.endswith('.bin'))
# меньше отдельных файлов: малые копии снимков заменяет большая, а кадры фильма лежат одной лентой
big={os.path.splitext(f)[0] for f in files if f.startswith('media/t1280/')}; files=[f for f in files if not(f.startswith('media/t640/') and os.path.splitext(f)[0].replace('t640','t1280') in big)]
reels={}
for f in [x for x in files if x.startswith('media/film/')]: reels.setdefault(os.path.dirname(f),[]).append(f)
marks={}
for d,L in reels.items():
    n=d.replace('/','-')+'.json'; marks[d]=n
    json.dump({os.path.basename(f):base64.b64encode(open(os.path.join(S,f),'rb').read()).decode() for f in L},open(os.path.join(O,n),'w'))
    files=[f for f in files if f not in L]
# короткий номер по содержимому (номера.json рядом с папкой итога): при новой сборке заново кладутся только изменившиеся файлы
book=O.rstrip('/')+'.json'; seen=json.load(open(book)) if os.path.exists(book) else {}; name={}; new=[]
for f in files:
    h=hashlib.sha1(open(os.path.join(S,f),'rb').read()).hexdigest()
    if h not in seen: seen[h]=str(len(seen)+1)+os.path.splitext(f)[1]; new.append(seen[h])
    name[f]=seen[h]; shutil.copy(os.path.join(S,f),os.path.join(O,name[f]))
json.dump(seen,open(book,'w')); print('новые:',len(new),' '.join(new) if len(new)<80 else '')
css=open(S+'/x.css').read(); css=re.sub(r'url\(["\']?/iskcon\.svg["\']?\)','url(data:image/svg+xml;base64,'+base64.b64encode(open(S+'/iskcon.svg','rb').read()).decode()+')',css); css=re.sub(r'url\((["\']?)/',r'url(\1',css); open(O+'/x.css','w').write(css)
js=open(S+'/x.js').read(); a='location.pathname.replace(/\\/+$/, "")'; print('язык:',js.count(a)); js=js.replace(a,'"/ru"'); open(O+'/x.js','w').write(js); open(O+'/data.json','w').write(open(S+'/D.json').read())
shim='''
(() => {
  // страница живёт в рамке просмотра: её файлы лежат рядом, адрес страницы один
  const SHORT = HAVE, have = new Set(Object.keys(SHORT)), near = (u) => { const p = find(u); return SHORT[p] ?? p; }, find = (u) => { const p = u.split(/[?#]/)[0].slice(1); if (have.has(p)) return p; const small = /^media\\/t640\\/(.+)\\.\\w+$/.exec(p); if (small && have.has(`media/t1280/${small[1]}.webp`)) return `media/t1280/${small[1]}.webp`; const m = /^media\\/((?:guests|chronicle|site|sp|instagram)\\/.+?)\\.\\w+$/.exec(p); if (m) { const tail = m[1]; for (const f of have) if (f.includes(tail)) return f; } return p; };
  const tube = (v) => { const m = typeof v === "string" && /i\\.ytimg\\.com\\/vi\\/([\\w-]+)\\//.exec(v); return m && SHORT[`media/yt/${m[1]}.jpg`]; }, fix = (v) => tube(v) || (typeof v === "string" && /^\\/(?!\\/)/.test(v) ? near(v) : v), many = (v) => (typeof v === "string" ? v.split(/,\\s+/).map((x) => { const [u, ...w] = x.trim().split(/\\s+/); return [fix(u), ...w].join(" "); }).join(", ") : v);
  const set = Element.prototype.setAttribute; Element.prototype.setAttribute = function (n, v) { if (n === "src" || n === "poster" || (n === "href" && this instanceof SVGElement)) v = fix(String(v)); if (n === "srcset" || n === "srcSet") v = many(String(v)); return set.call(this, n, v); };
  for (const [C, n, f] of [[HTMLImageElement, "src", fix], [HTMLImageElement, "srcset", many], [HTMLSourceElement, "srcset", many], [HTMLSourceElement, "src", fix], [HTMLMediaElement, "src", fix], [HTMLVideoElement, "poster", fix]]) { const d = Object.getOwnPropertyDescriptor(C.prototype, n); if (d?.set) Object.defineProperty(C.prototype, n, { ...d, set(v) { d.set.call(this, f(v)); } }); }
  const get = window.fetch, REELS = MARKS, tape = {};
  window.fetch = (u, o) => { const m = typeof u === "string" && /^\\/(media\\/film\\/.+)\\/([^/]+)$/.exec(u.split(/[?#]/)[0]), r = m && REELS[m[1]]; if (r) { tape[m[1]] ??= get(r).then((x) => x.json()); return tape[m[1]].then((all) => new Response(Uint8Array.from(atob(all[m[2]]), (c) => c.charCodeAt(0)), { headers: { "content-type": "image/webp" } })); } return get(typeof u === "string" ? fix(u) : u, o); };
  for (const k of ["replaceState", "pushState"]) { const was = history[k].bind(history); history[k] = (s, t, u) => { try { was(s, t, typeof u === "string" && u.includes("#") ? "#" + u.split("#")[1] : undefined); } catch { /* адрес в рамке не меняется */ } }; }
})();
'''
desc={'ru':'Пробная сборка презентации Махабхава Дхамы целиком: тёмная страница с крупными снимками и живыми сценами, читается прокруткой сверху вниз, есть английская версия по кнопке. Ролики здесь не проигрываются.','en':'Trial build of the whole Mahābhāva Dhāma presentation: a dark page with large photographs and living scenes, read by scrolling, with a Russian version. Videos do not play here.'}
for l,f in (('ru','index.html'),):
    sh=shim.replace('HAVE',json.dumps(name),1).replace('MARKS',json.dumps(marks),1)
    open(O+'/'+f,'w').write(f'''<!DOCTYPE html>
<html lang="{l}" data-theme="dark"><head><meta charset="utf-8"><title>Махабхава Дхама, пробная сборка</title>
<meta name="claude:search" content="{desc[l]}">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><link rel="stylesheet" href="x.css"><style>html,body{{margin:0;background:#000}}</style></head>
<body><div id="root"></div><script>{sh}</script><script>
fetch("data.json").then((r) => r.json()).then((d) => {{ window.D = d; const s = document.createElement("script"); s.src = "x.js"; document.body.append(s); }});
</script></body></html>''')
print(len(set(name.values()))+len(marks)+4)
