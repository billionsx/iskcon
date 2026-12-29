/**
 * Раджастанские лианы вдоль края страницы. Подключение одной строкой: <Liana root={root} page={lang} /> рядом с <main className="mds-main">.
 *
 * Лианы в духе раджастанской миниатюры тихо ползут по краю всей презентации. Рисунок — в lianaDraw.ts, здесь место, рост и бережность.
 *
 * — Лиана живёт в поле страницы (--gutter) и движется вместе со страницей: прокрутка остаётся родной. Растёт только кончик: он ползёт
 *   вниз за взглядом, медленно догоняя его, и засыпает; уснувшая лиана не тратит ни одного кадра.
 * — На словах и снимках не лежит: место меряется, и там, где что-то выходит к краю, лиана заканчивается бутоном и начинается заново
 *   ниже. У крупных закреплённых сцен (.mds-pin) её нет: сцена говорит одна.
 * — iPhone: один тонкий стебель с листьями, то слева, то справа. iPad и MacBook: две лианы, одна отражает другую, как в бордюре миниатюры.
 * — Холсты — короткие куски по TILE точек, их хватает на экран с запасом; кусок, где всё выросло, рисуется один раз.
 * — Под парящей строкой страницы (.ln) лианы не видно: на узком экране строка стоит в 10 точках от края, и лиана выглядывала сбоку от неё.
 *   Поле гаснет под липкой чёрной кромкой; она живёт только в месте самой лианы, снимков и слов не касается.
 * — «Уменьшение движения»: лианы стоят выросшими.
 */
import { useEffect, type RefObject } from "react";
import { bel, drawBel, TAIL, type Bel } from "./lianaDraw";

const TILE = 420, EYE = 0.86, ROOM = 0.4;   // EYE — докуда по экрану доползает кончик; ROOM — запас кусков над экраном и под ним
interface Bed { side: 0 | 1; y: number; end: number; key: string; b: Bel; tip: number }
interface Tile { c: HTMLCanvasElement; g: CanvasRenderingContext2D | null; id: string; done: boolean; at: number }

/** Мера полосы по полю страницы. */
function measure(W: number) {
  const gut = Math.max(W * 0.0625, (W - 1260) / 2), lean = gut < 40;
  const w = lean ? Math.round(gut * 0.62) : Math.round(Math.max(28, Math.min(76, gut * 0.62)));
  return { lean, w, off: lean ? Math.round(gut * 0.14) : Math.round(Math.min(56, (gut - w) * 0.42)), clear: Math.max(5, gut * 0.06), least: lean ? 150 : w * 4 };
}

export function Liana({ root, page }: { root: RefObject<HTMLElement | null>; page?: string }) {
  useEffect(() => {
    const el = root.current, main = el?.querySelector<HTMLElement>(".mds-main"); if (!el || !main || page === "wait") return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches, dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth < 735 ? 3 : 2);
    const hull = document.createElement("div"); hull.setAttribute("aria-hidden", "true"); hull.className = "mds-liana";
    hull.style.cssText = "position:absolute;left:0;right:0;top:0;height:0;z-index:2;pointer-events:none;contain:layout style"; el.appendChild(hull);

    let M = measure(el.clientWidth), beds: Bed[] = [], tiles: Tile[] = [], base = 0, tall = 0, top = el.scrollTop, vh = el.clientHeight, raf = 0, last = 0, dead = false, moved = 0, shape = "";

    /* ── место: что у края занято ── */
    type Taken = { a: number; z: number; l: boolean; r: boolean }; type Scene = { n: HTMLElement; h: number; w: number; took: Taken[] }; const known = new Map<Element, Scene>();
    const SOLID = ".mds-river, img, video, canvas, iframe, button, li, blockquote, p, h2, h3, small, figcaption, svg";
    const look = (n: HTMLElement, q: DOMRect, W: number): Taken[] => {
      if (n.matches(".mds-pin, .mds-look") || n.querySelector(".mds-pin")) return [{ a: 0, z: q.height, l: true, r: true }];
      const L = M.off + M.w + M.clear, R = W - L, out: Taken[] = [], range = document.createRange();
      for (const x of n.querySelectorAll<HTMLElement>(SOLID)) {
        let r = x.getBoundingClientRect(); if (r.height < 2 || r.width < 2 || r.right <= 0 || r.left >= W || (r.left >= L && r.right <= R && x.scrollWidth <= x.clientWidth + 1)) continue;   // слово шире своей колонки тоже занимает край
        if (!x.matches(".mds-river, img, video, canvas, iframe, button, svg")) { range.selectNodeContents(x); r = range.getBoundingClientRect(); if (r.height < 2 || (r.left >= L && r.right <= R)) continue; }
        out.push({ a: r.top - q.top, z: r.bottom - q.top, l: r.left < L && r.right > 0, r: r.right > R && r.left < W });
      }
      return out;
    };
    /* Мерить блок, который браузер ещё не раскладывал, дорого: такие ждут, пока прокрутка стоит, и мерятся по одному за кадр. До тех пор лиана к ним не подходит. */
    const asleepRoom = (n: HTMLElement) => n.style.contentVisibility === "auto";
    const lay = () => {
      if (dead) return; const rest = performance.now() - moved > 260; let waits = 0, spent = 0; const W = el.clientWidth, m0 = main.getBoundingClientRect(), air = M.lean ? 26 : M.w * 0.75; base = m0.top + el.scrollTop; tall = m0.height; hull.style.top = `${base}px`;
      const took: Taken[] = [];
      for (const n of main.children) {
        if (!(n instanceof HTMLElement)) continue; const q = n.getBoundingClientRect(); if (q.height < 1) continue;
        let k = known.get(n);
        if (!k || Math.abs(k.h - q.height) > 1 || k.w !== W) {
          if (asleepRoom(n) && (!rest || spent > 5)) { waits++; took.push({ a: q.top - m0.top, z: q.bottom - m0.top, l: true, r: true }); continue; }
          const t0 = performance.now(); known.set(n, (k = { n, h: q.height, w: W, took: look(n, q, W) })); spent += performance.now() - t0;
        }
        for (const t of k.took) took.push({ ...t, a: t.a + q.top - m0.top, z: t.z + q.top - m0.top });
      }
      const old = new Map(beds.map((x) => [x.key, x])), next: Bed[] = [], free: { side: 0 | 1; y: number; end: number }[] = [];
      for (const side of [0, 1] as const) {
        const busy = took.filter((t) => (side ? t.r : t.l)).sort((a, z) => a.a - z.a); let y = M.lean ? 40 : M.w; const put = (end: number) => { if (end - y >= M.least + air * 2) free.push({ side, y: y + air, end: end - air }); };
        for (const t of busy) { if (t.a > y) put(t.a); y = Math.max(y, t.z); } put(tall - M.w);
      }
      let turn = 0; const add = (side: 0 | 1, y: number, end: number) => { const b = bel(M.w, end - y - M.w * TAIL, M.lean, Math.round(y / 640) * 2), key = `${side}|${Math.round(y / 40)}|${Math.round(b.len / 12)}`, was = old.get(key) ?? beds.find((x) => x.side === side && Math.abs(x.y - y) < 24); next.push({ side, y, end, key, b, tip: was ? (was.tip >= was.b.len + was.b.wake && b.len > was.b.len ? was.b.len : was.tip) : 0 }); };
      if (M.lean) {   // iPhone: одна лиана за раз, длинное место делится: экран с небольшим слева, потом справа
        const step = Math.max(620, vh * 1.25), spots = free.filter((f) => f.side === 0).map((f) => [f.y, f.end]), other = free.filter((f) => f.side === 1);
        const fits = (y: number, z: number) => other.some((f) => f.y <= y + 1 && f.end >= z - 1);
        for (const [a, z] of spots) { const n = Math.max(1, Math.round((z - a) / step)), h = (z - a) / n; for (let i = 0; i < n; i++) { const y = a + h * i, e = y + h - (i < n - 1 ? 30 : 0); add(turn % 2 && fits(y, e) ? 1 : 0, y, e); turn++; } }
        for (const f of other) if (!spots.some(([a, z]) => a < f.end && z > f.y)) { add(1, f.y, f.end); turn++; }
      } else for (const f of free) add(f.side, f.y, f.end);
      beds = next.sort((a, z) => a.y - z.y); const now = next.map((x) => `${x.side}|${Math.round(x.y)}|${Math.round(x.end)}`).join(); if (now !== shape) { shape = now; for (const t of tiles) t.id = ""; calm = ""; wake(); } if (waits) later(rest ? 40 : 280);
    };

    /* ── холсты ── */
    const pool = () => {
      const need = (Math.ceil((vh * (1 + ROOM * 2)) / TILE) + 1) * 2, wide = M.w + 12;
      while (tiles.length < need) { const c = document.createElement("canvas"); c.style.cssText = "position:absolute;top:0;left:0;display:none"; hull.appendChild(c); tiles.push({ c, g: c.getContext("2d"), id: "", done: false, at: 0 }); }
      while (tiles.length > need) { const t = tiles.pop()!; t.c.width = t.c.height = 0; t.c.remove(); }
      for (const t of tiles) { t.c.width = Math.round(wide * dpr); t.c.height = Math.round(TILE * dpr); t.c.style.width = `${wide}px`; t.c.style.height = `${TILE}px`; t.id = ""; t.c.style.display = "none"; }
    };
    const seat = (i: number) => Math.min(i * TILE, Math.max(0, Math.floor(tall) - TILE));   // последний кусок поднят: он не удлиняет страницу
    const paint = (t: Tile, side: number, i: number) => { const y = seat(i), skip = i * TILE - y;
      const g = t.g; if (!g) return; g.save(); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, M.w + 12, TILE); let done = true;
      if (skip) { g.beginPath(); g.rect(0, skip, M.w + 12, TILE); g.clip(); } if (side) { g.translate(M.w + 12, 0); g.scale(-1, 1); }
      for (const d of beds) {
        if (d.side !== side || d.y > y + TILE || d.end < y) continue; g.save(); g.translate(6, d.y - y); drawBel(g, d.b, d.tip, y - d.y, y + TILE - d.y); g.restore();
        if (d.tip < Math.min(d.b.len, y + TILE - d.y) + d.b.wake) done = false;
      }
      g.restore(); t.done = done; t.at = grown(`${side}|${i}`);
    };
    /** Разложить куски вокруг экрана; перерисовать только новые и те, где ещё растёт. За кадр не больше двух кусков, на ходу один: прокрутка важнее. Вернёт true, если что-то осталось. */
    let turnOf = 0, calm = "", asleep = false;
    const grown = (id: string) => { const s = +id[0], y = seat(+id.slice(2)); let sum = 0; for (const d of beds) if (d.side === s && d.y <= y + TILE && d.end >= y) sum += Math.max(0, Math.min(d.tip, y + TILE - d.y + d.b.wake)); return sum; };   // сколько выросло в этом куске: не изменилось — не рисуем
    const spread = () => { let left = performance.now() - moved < 90 ? 1 : 2, more = false;
      const from = Math.max(0, Math.floor((top - base - vh * ROOM) / TILE)), to = Math.min(Math.ceil(tall / TILE) - 1, Math.floor((top - base + vh * (1 + ROOM)) / TILE)), want = new Set<string>(), strip = `${from}|${to}|${beds.length}`; if (strip === calm) return false; shelter();
      for (let i = from; i <= to; i++) for (const s of [0, 1]) if (beds.some((d) => d.side === s && d.y < (i + 1) * TILE && d.end > i * TILE)) want.add(`${s}|${i}`);
      const spare: Tile[] = [], young: Tile[] = []; for (const t of tiles) { if (t.id && want.has(t.id)) { want.delete(t.id); if (!t.done && grown(t.id) !== t.at) young.push(t); } else spare.push(t); }
      const near = [...want].sort((a, z) => Math.abs(+a.slice(2) * TILE + TILE / 2 - top + base - vh / 2) - Math.abs(+z.slice(2) * TILE + TILE / 2 - top + base - vh / 2));
      for (const id of near) { if (!left) { more = true; break; } const t = spare.pop(); if (!t) break; left--; const [s, i] = id.split("|").map(Number); t.id = id; paint(t, s, i); t.c.style.transform = `translate3d(${s ? el.clientWidth - M.off - M.w - 6 : M.off - 6}px, ${seat(i)}px, 0)`; t.c.style.display = "block"; }
      for (let k = Math.min(left, young.length); k > 0; k--) { const t = young[turnOf++ % young.length], [s, i] = t.id.split("|").map(Number); paint(t, s, i); }
      for (const t of spare) if (t.id || t.c.style.display !== "none") { t.id = ""; t.c.style.display = "none"; }
      const rest = more || young.some((t) => grown(t.id) !== t.at); calm = asleep && !rest ? strip : ""; return rest;
    };

    /* ── кромка под парящей строкой: липкая, поэтому идёт вровень с прокруткой без скрипта ── */
    const eaves: { box: HTMLElement; id: string }[] = [];
    const shelter = () => {
      const W = el.clientWidth, under = Math.max(10, (W - 1026) / 2) < M.off + M.w + 12, list = under ? beds.filter((d) => d.end > top - base - vh * 0.6 && d.y < top - base + vh * 1.6) : [], want = new Map(list.map((d) => [`${d.side}|${Math.round(d.y)}|${Math.round(d.end)}`, d]));
      const free = eaves.filter((x) => !want.has(x.id)); for (const x of eaves) want.delete(x.id);
      for (const [id, d] of want) {
        let x = free.pop(); if (!x) { const box = document.createElement("div"), i = document.createElement("i"); box.style.cssText = "position:absolute;z-index:1"; i.style.cssText = "position:sticky;display:block;top:0;height:calc(env(safe-area-inset-top, 0px) + 92px);background:linear-gradient(to bottom, rgb(0, 0, 0) calc(100% - 26px), rgba(0, 0, 0, 0))"; box.appendChild(i); hull.appendChild(box); x = { box, id }; eaves.push(x); }
        const wide = M.off + M.w + 8; x.id = id; x.box.style.cssText = `position:absolute;z-index:1;top:${d.y - 8}px;height:${d.end - d.y + 16}px;width:${wide}px;${d.side ? "right" : "left"}:0`;
      }
      for (const x of free) if (x.id) { x.id = ""; x.box.style.display = "none"; }
    };

    /* ── рост: кончик ползёт за взглядом и мягко замирает ── */
    const grow = (dt: number) => {
      let live = false; const eye = top - base + vh * EYE, k = 1 - Math.exp(-dt * 1.7), most = vh * 0.95 * dt;
      for (const d of beds) {
        const full = d.b.len + d.b.wake; if (d.tip >= full) continue; if (d.y > eye) break;
        if (still || d.end < top - base - vh * 0.2) { d.tip = full; continue; }
        const aim = eye - d.y >= d.b.len ? full : eye - d.y; if (d.tip < top - base - d.y - vh * 0.12) d.tip = Math.min(aim, top - base - d.y - vh * 0.12);   // пролистали быстро: растёт от верха экрана, на глазах
        const left = aim - d.tip; if (left > 0.6) { d.tip += Math.min(most, Math.max(left * k, 14 * dt), left); live = true; }
      }
      return live;
    };
    const tick = (t: number) => { raf = 0; if (dead) return; const dt = Math.min(0.05, last ? (t - last) / 1000 : 1 / 60); last = t; const live = grow(dt); if (live) calm = ""; asleep = !live; const more = spread(); if (live || more) raf = requestAnimationFrame(tick); else last = 0; };
    const wake = () => { if (!raf && !dead) raf = requestAnimationFrame(tick); };
    const onScroll = () => { top = el.scrollTop; moved = performance.now(); wake(); };

    /* ── жизнь ── */
    let soon = 0; const later = (ms: number) => { clearTimeout(soon); soon = window.setTimeout(lay, ms); };
    const size = () => { vh = el.clientHeight; const m = measure(el.clientWidth); if (m.w !== M.w || m.off !== M.off || m.lean !== M.lean) known.clear(); M = m; top = el.scrollTop; pool(); later(180); };
    let W0 = el.clientWidth, H0 = el.clientHeight; const onSize = () => { const w = el.clientWidth, h = el.clientHeight; if (w === W0 && Math.abs(h - H0) < 140) { vh = h; wake(); return; } W0 = w; H0 = h; size(); };   // адресная строка iPhone не пересобирает
    const ro = new ResizeObserver(() => { if (Math.abs(main.getBoundingClientRect().height - tall) > 2) later(260); });
    pool(); el.addEventListener("scroll", onScroll, { passive: true }); window.addEventListener("resize", onSize); ro.observe(main); void document.fonts?.ready.then(() => later(60)); later(400);
    return () => { dead = true; cancelAnimationFrame(raf); clearTimeout(soon); ro.disconnect(); el.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onSize); for (const t of tiles) t.c.width = t.c.height = 0; tiles = []; hull.remove(); };
  }, [root, page]);
  return null;
}
