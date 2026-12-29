/* Движение и звук страницы личности. Без библиотек. На прокрутке ничего не считается: кто на экране, говорит наблюдатель. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const saves = navigator.connection && navigator.connection.saveData, still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // фильм: слово на экране ставит свой кадр
  $$(".b-film").forEach((f) => {
    const shots = $$(".shot", f), io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) shots.forEach((s, i) => s.classList.toggle("on", i === +e.target.dataset.to)); }), { rootMargin: "-50% 0px -50% 0px" });
    $$(".step", f).forEach((s) => io.observe(s));
    new IntersectionObserver((es, o) => { if (es.some((e) => e.isIntersecting)) { o.disconnect(); $$("img", f).forEach((i) => { i.loading = "eager"; }); } }, { rootMargin: "150% 0px" }).observe(f);
  });

  // слова уходят раньше, чем дойдут до светлой части кадра; где это умеет сама система, программа молчит
  if (!(window.CSS && CSS.supports("animation-timeline: view()"))) $$(".steps").forEach((f) => { f.classList.add("watched"); const io = new IntersectionObserver((es) => es.forEach((e) => e.target.closest(".step-words").classList.toggle("in", e.isIntersecting)), { rootMargin: "-40% 0px -6% 0px" }); $$(".step-words", f).forEach((s) => { const p = $("p", s); if (p) io.observe(p); }); });

  // карта: слово на экране ведёт взгляд к своему месту
  $$(".b-map").forEach((f) => { const st = $(".stage", f), io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) st.dataset.at = e.target.dataset.to; }), { rootMargin: "-50% 0px -50% 0px" }); $$(".step", f).forEach((s) => io.observe(s)); });
  // огонь горит один раз, за ним шила; нет видео или просят меньше движения: шила сразу
  $$(".b-birth").forEach((f) => { const st = $(".stage", f), v = $("video", f), lit = () => st.classList.add("lit"); if (still || saves) { lit(); return; } v.addEventListener("ended", lit); v.addEventListener("error", lit); v.addEventListener("timeupdate", () => { if (v.duration && v.currentTime > v.duration - .7) lit(); });
    new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) setTimeout(() => { if (v.paused) lit(); }, 2500); else if (e.boundingClientRect.top < 0) lit(); }), { threshold: .6 }).observe(st); });

  // съёмка идёт, пока она на экране
  const vids = $$("video[data-src]"), hush = (keep) => vids.forEach((v) => { if (v !== keep && !v.muted) { v.muted = true; label(v); } });
  const label = (v) => { const b = v.parentElement.querySelector(".hear"); if (b) { b.setAttribute("aria-pressed", String(!v.muted)); b.lastElementChild.textContent = v.muted ? document.body.dataset.sound : document.body.dataset.mute; } };
  const arm = (v) => { if (!v.src) { v.preload = "auto"; v.src = v.dataset.src; } };   // быстрая прокрутка: видео на экране раньше, чем успело получить адрес
  const near = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) arm(e.target); }), { rootMargin: "80% 0px" });
  const seen = new IntersectionObserver((es) => es.forEach((e) => { const v = e.target; if (e.isIntersecting) { if (!still && !saves && !v.ended) { arm(v); v.play().catch(() => {}); } } else { v.pause(); if (!v.muted) { v.muted = true; label(v); } } }), { threshold: .35 });
  vids.forEach((v) => { near.observe(v); seen.observe(v); });
  $$(".hear").forEach((b) => b.addEventListener("click", () => { const v = b.parentElement.querySelector("video"); v.muted = !v.muted; if (!v.muted) { hush(v); stopVoice(); v.currentTime = 0; v.play().catch(() => {}); } label(v); }));

  // подлинная запись
  let voice = null, raf = 0; const box = $(".voice"), over = box && $(".over", box);
  const draw = () => { if (!voice) return; over.style.clipPath = `inset(0 ${(100 - 100 * voice.currentTime / (isFinite(voice.duration) && voice.duration || +box.dataset.seconds || 1)).toFixed(2)}% 0 0)`; if (!voice.paused) raf = requestAnimationFrame(draw); };
  const stopVoice = () => { if (voice && !voice.paused) voice.pause(); };
  if (box) $(".voice-play", box).addEventListener("click", () => {
    if (!voice) { voice = new Audio(box.dataset.audio); voice.addEventListener("play", () => { box.classList.add("playing"); cancelAnimationFrame(raf); draw(); }); voice.addEventListener("pause", () => box.classList.remove("playing")); voice.addEventListener("ended", () => { voice.currentTime = 0; over.style.clipPath = "inset(0 100% 0 0)"; }); }
    if (voice.paused) { hush(null); voice.play().catch(() => {}); } else voice.pause();
  });

  // тогда и сегодня: край открывается сам один раз, дальше его ведёт человек
  $$(".then-frame").forEach((f) => { const r = $("input", f); r.addEventListener("input", () => f.style.setProperty("--x", r.value + "%")); });

  // шапка: как на главной. Вниз прячется, вверх возвращается; на телефоне в ней имя главы
  const nav = $(".nav"), now = $(".nav-now span"), marks = $$(".menu a").map((a) => document.getElementById(a.hash.slice(1))), togs = $$(".nav-now, .burger");
  const open = (on) => { nav.classList.toggle("open", on); togs.forEach((b) => b.setAttribute("aria-expanded", String(on))); document.documentElement.style.overflow = on ? "hidden" : ""; };
  togs.forEach((b) => b.addEventListener("click", () => open(!nav.classList.contains("open"))));
  $$(".menu a").forEach((a) => a.addEventListener("click", () => open(false)));
  document.addEventListener("click", (e) => { if (nav.classList.contains("open") && !nav.contains(e.target)) open(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") open(false); });
  matchMedia("(min-width: 1069px)").addEventListener("change", () => open(false));
  let was = scrollY, run = 0, away = false;
  const roll = () => { const y = Math.max(0, scrollY), d = y - was; was = y; run = (run > 0) === (d > 0) ? run + d : d; nav.toggleAttribute("data-lit", y > 24); const want = y > innerHeight * .9 && (away ? run > -14 : run > 46); if (want !== away) { away = want; nav.toggleAttribute("data-away", away); } };
  addEventListener("scroll", roll, { passive: true }); roll();
  let here = ""; const all = $$("main > section");
  const line = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) return; here = e.target.id; const i = all.indexOf(e.target); let k = -1; marks.forEach((m, j) => { if (all.indexOf(m) <= i) k = j; });
    $$(".parts a, .menu a").forEach((a) => { if (k >= 0 && a.hash === "#" + marks[k].id) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); }); now.textContent = k >= 0 ? $$(".menu a")[k].textContent : now.dataset.name; }), { rootMargin: "-45% 0px -55% 0px" });
  all.forEach((s) => line.observe(s));

  // язык: та же страница и то же место
  $$("a.lang").forEach((a) => a.addEventListener("click", () => { try { localStorage.setItem("mds-lang", a.hreflang); } catch (e) { /* память закрыта */ } if (here && scrollY > innerHeight / 2) a.hash = here; }));

  // серия открывается здесь же
  const d = $("dialog"); if (d && d.showModal) {
    const v = $("video", d); const shut = () => { v.pause(); v.removeAttribute("src"); v.load(); };
    $$("a[data-film]").forEach((a) => a.addEventListener("click", (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); hush(null); stopVoice(); v.src = a.dataset.film; d.showModal(); v.play().catch(() => {}); }));
    v.addEventListener("error", () => {}); $("button", d).addEventListener("click", () => d.close()); d.addEventListener("click", (e) => { if (e.target === d) d.close(); }); d.addEventListener("close", shut);
  }
  const s = $(".share"); if (s) s.addEventListener("click", async () => { const url = location.origin + location.pathname; try { if (navigator.share) await navigator.share({ title: document.title, url }); else { await navigator.clipboard.writeText(url); const was = s.textContent; s.textContent = s.dataset.done; setTimeout(() => { s.textContent = was; }, 1800); } } catch (e) { /* человек передумал */ } });
})();

/* Живая вода сцены потопа. Картины те же, что стоят в разметке; карта высот говорит, что над водой и что под ней:
   Ганга поднимается вслед за прокруткой, заходит на берег, а не проступает поверх кадра. Рябь считается в координатах земли, поэтому вдали мельче.
   Нет WebGL, просят меньше движения или бережётся трафик: остаются сами картины, они сменяются мягко. */
(() => {
  const f = document.querySelector(".b-film[data-water]"); if (!f) return;
  const net = navigator.connection; if (matchMedia("(prefers-reduced-motion: reduce)").matches || (net && net.saveData)) return;
  const stage = f.querySelector(".stage"), imgs = [...f.querySelectorAll(".shot img")], steps = [...f.querySelectorAll(".step")], cams = JSON.parse(f.dataset.water);
  const VS = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
  const FS = `precision highp float;uniform sampler2D A,B,C,M;uniform vec2 res,org,size;uniform vec3 loc,fw,rt,up;uniform vec2 fo;uniform float t,s;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);return mix(mix(h(i),h(i+vec2(1,0)),q.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),q.x),q.y);}
mat2 r2=mat2(.8,.6,-.6,.8);
float w(vec2 p,float k){float a=n(p*5.+vec2(-.30,.18)*t)*.60;p=r2*p;a+=n(p*vec2(13.,9.)+vec2(.42,-.36)*t)*.26*k;p=r2*p;return a+n(p*vec2(27.,19.)+vec2(-.7,.6)*t)*.12*k*k;}
void main(){vec2 px=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y),u=(px-org)/size;vec3 m=texture2D(M,u).rgb;
float up1=clamp(s,0.,1.),dn=clamp(s-1.,0.,1.),L=.567*(s<1.?up1:1.-dn);
vec3 d=fw+rt*(u.x-.5)*fo.x+up*(.5-u.y)*fo.y;float k=(L*.30-loc.z)/min(d.z,-.02);vec2 g=(loc+d*k).xy;float far=length(d)*k;
float hh=s<1.?m.r:m.g,wet=s<1.?max(1.-smoothstep(.0,.05,hh),step(.001,L)*(1.-smoothstep(L-.035,L,hh))):max(m.b*step(dn,.001),max(1.-smoothstep(0.,.05,hh),step(.001,L)*(1.-smoothstep(L-.035,L,hh))));
float calm=smoothstep(13.,5.,far),e=.02;float a0=w(g,calm),ax=w(g+vec2(e,0.),calm)-a0,ay=w(g+vec2(0.,e),calm)-a0;vec2 gr=vec2(ax,ay)/e;
vec2 off=gr*wet*(.0008+.0016*calm)*vec2(.5,1.);vec2 q=u+off;vec3 mq=texture2D(M,q).rgb;float hq=s<1.?mq.r:mq.g;float ok=1.-smoothstep(L+.02,L+.08,hq);q=mix(u,q,ok);
vec3 a=texture2D(A,q).rgb,b=texture2D(B,q).rgb,c=texture2D(C,q).rgb;
float drown=step(.045,m.r)*(1.-smoothstep(.567*up1-.03,.567*up1+.004,m.r)),bare=step(.045,m.g)*(1.-smoothstep(L-.03,L+.004,m.g));
vec3 o=s<1.?mix(a,b,max(smoothstep(0.,1.,up1),drown)):mix(b,c,smoothstep(.3,.95,dn)*(1.-bare*(1.-dn)));
float sl=dot(gr,normalize(vec2(.96,.20)));o*=1.+wet*clamp(sl*(.012+.030*calm),-.10,.16);
float edge=(s<1.?up1*(1.-up1):dn*(1.-dn))*4.*smoothstep(.045,.0,abs(hh-L))*step(.045,hh);o+=edge*vec3(.055,.047,.04);
gl_FragColor=vec4(o,1.);}`;
  let gl, cv, U = {}, on = false, raf = 0, s = 0, last = 0, t = 0, box = null, tops = [];
  const wide = () => !matchMedia("(max-aspect-ratio: 4/5)").matches;
  const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  const place = () => { // где лежит картина: то же, что object-fit: cover у самого снимка
    const r = stage.getBoundingClientRect(), i = imgs[0].getBoundingClientRect(), nw = imgs[0].naturalWidth || 16, nh = imgs[0].naturalHeight || 10, k = Math.max(i.width / nw, i.height / nh), d = Math.min(devicePixelRatio || 1, 1.5, 2048 / Math.max(r.width, r.height));
    cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); box = [(i.left - r.left + (i.width - nw * k) / 2) * d, (i.top - r.top + (i.height - nh * k) / 2) * d, nw * k * d, nh * k * d];
    const y = f.getBoundingClientRect().top + scrollY; tops = steps.map((e) => y + e.offsetTop + e.offsetHeight); gl.viewport(0, 0, cv.width, cv.height);
  };
  const want = () => { // между двумя словами картина переходит из своего состояния в следующее
    const y = scrollY + innerHeight; let v = +steps[0].dataset.level; for (let i = 1; i < steps.length; i++) { const a = tops[i - 1], b = tops[i] - innerHeight * .35, k = Math.min(1, Math.max(0, (y - a) / (b - a))); v += (+steps[i].dataset.level - +steps[i - 1].dataset.level) * k; } return v; };
  const draw = (now) => { raf = 0; if (!on) return; const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; t += dt; s += (want() - s) * (1 - Math.exp(-dt * 7));
    gl.uniform2f(U.res, cv.width, cv.height); gl.uniform2f(U.org, box[0], box[1]); gl.uniform2f(U.size, box[2], box[3]); gl.uniform1f(U.t, t); gl.uniform1f(U.s, Math.min(1.9999, Math.max(0, s))); gl.drawArrays(gl.TRIANGLES, 0, 3); raf = requestAnimationFrame(draw); };
  const begin = async () => {
    const key = wide() ? "wide" : "tall", c = cams[key]; let ps;
    try { ps = await Promise.all([...imgs.map((i) => load(i.currentSrc || i.src)), load(c.map)]); } catch (e) { return; }
    if (!cv) { cv = document.createElement("canvas"); cv.className = "water"; cv.setAttribute("aria-hidden", "true"); gl = cv.getContext("webgl", { alpha: false, antialias: false, powerPreference: "high-performance" }); if (!gl) return;
      const pr = gl.createProgram(); for (const [k, x] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const o = gl.createShader(k); gl.shaderSource(o, x); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(o)); return; } gl.attachShader(pr, o); }
      gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return; gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const l = gl.getAttribLocation(pr, "a"); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
      for (const k of ["A", "B", "C", "M", "res", "org", "size", "loc", "fw", "rt", "up", "fo", "t", "s"]) U[k] = gl.getUniformLocation(pr, k); cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); on = false; cv.remove(); }); }
    ps.forEach((i, k) => { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, i); for (const [p, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, p, v); gl.uniform1i(U["ABCM"[k]], k); });
    gl.uniform3f(U.loc, ...c.loc); gl.uniform3f(U.fw, ...c.fw); gl.uniform3f(U.rt, ...c.rt); gl.uniform3f(U.up, ...c.up); gl.uniform2f(U.fo, ...c.fo);
    place(); s = want(); stage.append(cv); f.dataset.key = key; new IntersectionObserver((es) => { on = es[es.length - 1].isIntersecting; if (on && !raf) { last = performance.now(); raf = requestAnimationFrame(draw); } }).observe(stage); requestAnimationFrame(() => cv.classList.add("on"));
    let w = innerWidth; addEventListener("resize", () => { if (innerWidth === w && !matchMedia("(hover: hover)").matches) return; w = innerWidth; if ((wide() ? "wide" : "tall") !== f.dataset.key) { on = false; cv.remove(); return; } place(); });
    new ResizeObserver(() => place()).observe(document.body);
  };
  const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); Promise.all(imgs.map((i) => { i.loading = "eager"; return i.decode().catch(() => 0); })).then(begin); } }, { rootMargin: "120% 0px" }); io.observe(f);
})();
