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
  const image = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  // снимок разбирается в стороне от страницы: разобранный на ходу, он держал прокрутку на MacBook Air до 0,4 с (замер 31.12.2026)
  const load = (src) => (typeof createImageBitmap === "function" ? fetch(src).then((r) => (r.ok ? r.blob() : Promise.reject(new Error(src)))).then((b) => createImageBitmap(b, { premultiplyAlpha: "none" })).catch(() => image(src)) : image(src));
  const rest = (ms) => new Promise((ok) => { setTimeout(ok, ms); });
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
      const side = gl.getExtension("KHR_parallel_shader_compile"), pr = gl.createProgram(); for (const [k, x] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const o = gl.createShader(k); gl.shaderSource(o, x); gl.compileShader(o); gl.attachShader(pr, o); }
      gl.linkProgram(pr); gl.flush(); await rest(300); if (side) for (let n = 0; n < 60 && !gl.getProgramParameter(pr, side.COMPLETION_STATUS_KHR); n++) await rest(80);   // сборка идёт в стороне, ответа никто не ждёт стоя
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(pr)); return; } gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const l = gl.getAttribLocation(pr, "a"); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
      for (const k of ["A", "B", "C", "M", "res", "org", "size", "loc", "fw", "rt", "up", "fo", "t", "s"]) U[k] = gl.getUniformLocation(pr, k); cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); on = false; cv.remove(); }); }
    for (const [k, i] of ps.entries()) { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i); for (const [p, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, p, v); gl.uniform1i(U["ABCM"[k]], k); if (i.close) i.close(); await rest(80); }   // по одному за передышку
    gl.uniform3f(U.loc, ...c.loc); gl.uniform3f(U.fw, ...c.fw); gl.uniform3f(U.rt, ...c.rt); gl.uniform3f(U.up, ...c.up); gl.uniform2f(U.fo, ...c.fo);
    place(); s = want(); stage.append(cv); f.dataset.key = key; new IntersectionObserver((es) => { on = es[es.length - 1].isIntersecting; if (on && !raf) { last = performance.now(); raf = requestAnimationFrame(draw); } }).observe(stage); requestAnimationFrame(() => cv.classList.add("on"));
    let w = innerWidth; addEventListener("resize", () => { if (innerWidth === w && !matchMedia("(hover: hover)").matches) return; w = innerWidth; if ((wide() ? "wide" : "tall") !== f.dataset.key) { on = false; cv.remove(); return; } place(); });
    new ResizeObserver(() => place()).observe(document.body);
  };
  const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); Promise.all(imgs.map((i) => { i.loading = "eager"; return i.decode().catch(() => 0); })).then(begin); } }, { rootMargin: "120% 0px" }); io.observe(f);
})();
