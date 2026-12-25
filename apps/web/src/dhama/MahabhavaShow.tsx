/**
 * MahabhavaShow — презентация Mahābhāva Dhāma.
 *
 * Та же страница, те же блоки из базы — но собранные как фильм: герой во весь экран,
 * путь бхакти, который загорается ступень за ступенью, главы с одной мыслью на экран,
 * ленты снимков, вехи истории, слово писаний, эссе гостя, гости Дхамы.
 * Правки текста в базе приходят сюда сами: сцены строятся из блоков, а не вписаны руками.
 *
 * Движение привязано к прокрутке одним слушателем: он пишет в элементы CSS-переменную
 * --p (0…1), всё остальное считает CSS (show.css). Перерисовок React на прокрутке нет.
 */
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import "./show.css";
import { DhamaGuests, type Guest } from "./DhamaGuests";
import { Lightbox } from "../ui/Gallery";

interface Block { kind: string; text: string | null; image: string | null }

type Scene =
  | { t: "path"; steps: string[] }
  | { t: "chapter"; title: string; lead: string | null }
  | { t: "statement"; text: string }
  | { t: "rail"; images: string[] }
  | { t: "figure"; src: string }
  | { t: "text"; paras: string[] }
  | { t: "mile"; year: string; text: string }
  | { t: "quote"; text: string; sign: string | null }
  | { t: "essay"; title: string | null; byline: string | null; paras: string[] }
  | { t: "guests"; guests: Guest[] };

const isPath = (s: string | null) => !!s && (s.match(/→/g) || []).length >= 4 && s.length < 160;
const clean = (s: string | null) => (s || "").replace(/\u00a0/g, " ").trim();

/** Блоки страницы → сцены. Первый кадр и вводка уходят в героя. */
function build(blocks: Block[]) {
  const scenes: Scene[] = [];
  let hero: string | null = null; let lead: string | null = null; let stat = 0;
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i]; const next = blocks[i + 1]; const txt = clean(b.text);
    if ((b.kind === "heading" || b.kind === "para") && isPath(txt)) {
      const steps = txt.split("→").map((x) => x.trim()).filter(Boolean);
      const head = steps[0].split(/\s+/); steps[0] = head[head.length - 1];
      scenes.push({ t: "path", steps }); continue;
    }
    if (b.kind === "heading") {
      let l: string | null = null;
      if (next && ((next.kind === "heading" && clean(next.text).length > 90) || next.kind === "accent")) { l = clean(next.text); i++; }
      scenes.push({ t: "chapter", title: txt, lead: l }); continue;
    }
    if (b.kind === "accent") { if (lead === null) lead = txt; else scenes.push({ t: "statement", text: txt }); continue; }
    if (b.kind === "image") {
      const imgs: string[] = []; let j = i;
      while (j < blocks.length && blocks[j].kind === "image") { if (blocks[j].image) imgs.push(blocks[j].image as string); j++; }
      i = j - 1;
      if (!hero && imgs.length) hero = imgs.shift() as string;
      if (imgs.length > 1) scenes.push({ t: "rail", images: imgs }); else if (imgs.length === 1) scenes.push({ t: "figure", src: imgs[0] });
      continue;
    }
    if (b.kind === "para") {
      let j = i; const ps: string[] = [];
      while (j < blocks.length && blocks[j].kind === "para" && !isPath(clean(blocks[j].text))) { const c = clean(blocks[j].text); if (c) ps.push(c); j++; }
      i = j - 1;
      if (ps.length >= 8) {
        const title = ps[0].length <= 48 ? (ps.shift() as string) : null;
        const byline = ps[0] && ps[0].length <= 60 ? (ps.shift() as string) : null;
        scenes.push({ t: "essay", title, byline, paras: ps });
      } else if (ps.length) scenes.push({ t: "text", paras: ps });
      continue;
    }
    if (b.kind === "quote") {
      const signed = next && next.kind === "sign";
      const ym = !signed ? txt.match(/^В (?:том же )?((?:19|20)\d\d) году,?\s+([\s\S]+)$/) : null;
      if (ym) scenes.push({ t: "mile", year: ym[1], text: ym[2].slice(0, 1).toLocaleUpperCase("ru") + ym[2].slice(1) });
      else if (!signed && txt.length > 280) scenes.push({ t: "text", paras: [txt] });
      else scenes.push({ t: "quote", text: txt, sign: signed ? clean(next.text) : null });
      if (signed) i++;
      continue;
    }
    if (b.kind === "guests") {
      try { const g = JSON.parse(b.text || "[]") as Guest[]; if (g.length) { scenes.push({ t: "guests", guests: g }); stat = g.length; } } catch { /* блок не разобран — сцены нет */ }
    }
  }
  return { scenes, hero, lead, guests: stat };
}

function Chevron({ dir }: { dir: "left" | "right" | "down" }) {
  const d = dir === "left" ? "M14.5 5.5L8 12l6.5 6.5" : dir === "right" ? "M9.5 5.5L16 12l-6.5 6.5" : "M5.5 9.5L12 16l6.5-6.5";
  return <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden><path d={d} fill="none" stroke="currentColor" strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

const vars = (o: Record<string, string | number>) => o as unknown as CSSProperties;

/** Текст, проявляющийся слово за словом вслед за прокруткой. */
function Words({ text }: { text: string }) {
  const w = text.split(/\s+/);
  return <p className="mds-words" data-p style={vars({ "--n": w.length })}>{w.map((x, i) => <span key={i} style={vars({ "--i": i })}>{x}{" "}</span>)}</p>;
}

function Rail({ images }: { images: string[] }) {
  const track = useRef<HTMLDivElement>(null);
  const [idx, setIdx] = useState(0);
  const [open, setOpen] = useState<number | null>(null);
  const n = images.length;
  const step = () => { const el = track.current; const first = el?.firstElementChild as HTMLElement | null; return first ? first.offsetWidth + parseFloat(getComputedStyle(el as HTMLElement).columnGap || "12") : 300; };
  const go = (dir: number) => track.current?.scrollBy({ left: dir * step(), behavior: "smooth" });
  return (
    <div className="mds-rail mds-reveal">
      <div ref={track} className="mds-rail-track" onScroll={(e) => setIdx(Math.max(0, Math.min(n - 1, Math.round(e.currentTarget.scrollLeft / Math.max(1, step())))))}>
        {images.map((src, i) => (
          <button key={i} type="button" className="mds-shot" aria-label={`Фотография ${i + 1} из ${n}`} onClick={() => setOpen(i)}>
            <img src={src} alt="" loading="lazy" decoding="async" />
          </button>
        ))}
      </div>
      <div className="mds-rail-foot">
        <div className="mds-rail-bar" style={vars({ "--f": (idx + 1) / n })}><i /></div>
        <div className="mds-rail-count">{idx + 1} / {n}</div>
        <div className="mds-arrows" style={{ marginLeft: 18 }}>
          <button type="button" className="mds-arrow" aria-label="Назад" disabled={idx === 0} onClick={() => go(-1)}><Chevron dir="left" /></button>
          <button type="button" className="mds-arrow" aria-label="Вперёд" disabled={idx >= n - 1} onClick={() => go(1)}><Chevron dir="right" /></button>
        </div>
      </div>
      {open !== null && <Lightbox images={images} start={open} onClose={() => setOpen(null)} />}
    </div>
  );
}

/** Число, которое досчитывается, когда сцена вошла в кадр. */
function Count({ to, suffix = "" }: { to: number; suffix?: string }) {
  const ref = useRef<HTMLElement>(null);
  const [v, setV] = useState(to > 1900 ? to : 0);
  useEffect(() => {
    const el = ref.current; if (!el || to > 1900) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setV(to); return; }
    let raf = 0; let done = false;
    const io = new IntersectionObserver((es) => {
      if (done || !es.some((e) => e.isIntersecting)) return;
      done = true; const t0 = performance.now(); const dur = 1400;
      const tick = (t: number) => { const k = Math.min(1, (t - t0) / dur); setV(Math.round(to * (1 - Math.pow(1 - k, 4)))); if (k < 1) raf = requestAnimationFrame(tick); };
      raf = requestAnimationFrame(tick);
    }, { threshold: 0.6 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [to]);
  return <b ref={ref} className="mds-gold">{v}{suffix}</b>;
}

function Essay({ title, byline, paras }: { title: string | null; byline: string | null; paras: string[] }) {
  const [open, setOpen] = useState(false);
  return (
    <article className="mds-essay mds-reveal">
      {byline && <div className="mds-eyebrow">{byline}</div>}
      {title && <h3>{title}</h3>}
      <div style={{ marginTop: "1.4em" }}>{(open ? paras : paras.slice(0, 2)).map((p, i) => <p key={i} className="mds-text">{p}</p>)}</div>
      {paras.length > 2 && <button type="button" className="mds-more" onClick={() => setOpen(!open)}>{open ? "Свернуть" : "Читать полностью"}</button>}
    </article>
  );
}

export function MahabhavaShow({ name, blocks, onBack, cover }: { name: string; blocks: Block[]; onBack: () => void; cover?: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const { scenes, hero, lead } = useMemo(() => build(blocks), [blocks]);

  useEffect(() => {
    const el = root.current; if (!el) return;
    // появления
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { root: el, threshold: 0, rootMargin: "0px 0px -10% 0px" }   /* порог 0: высокая сцена (гости) никогда не наберёт долю видимости */);
    el.querySelectorAll(".mds-reveal").forEach((n) => io.observe(n));
    // прокрутка → --p
    let raf = 0;
    const paint = () => {
      raf = 0; const vh = el.clientHeight; const top = el.scrollTop;
      el.style.setProperty("--nav", String(Math.max(0, Math.min(1, (top - vh * 0.72) / (vh * 0.2)))));
      el.style.setProperty("--hero-vis", top > vh * 1.3 ? "hidden" : "visible");
      el.style.setProperty("--read", String(Math.max(0, Math.min(1, top / Math.max(1, el.scrollHeight - vh)))));
      el.querySelectorAll<HTMLElement>("[data-p]").forEach((n) => {
        const r = n.getBoundingClientRect();
        if (r.bottom < -vh || r.top > vh * 2) return;
        const p = n.dataset.p === "hero" ? top / Math.max(1, vh) : (vh * 0.9 - r.top) / (r.height + vh * 0.42);
        n.style.setProperty("--p", String(Math.max(0, Math.min(1, p)).toFixed(4)));
      });
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(paint); };
    el.addEventListener("scroll", onScroll, { passive: true }); window.addEventListener("resize", onScroll);
    paint();
    return () => { io.disconnect(); el.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); cancelAnimationFrame(raf); };
  }, [scenes]);

  let afterChapter = false; let numsShown = false;
  const out: ReactNode[] = [];
  scenes.forEach((s, i) => {
    const tight = afterChapter && (s.t === "rail" || s.t === "figure" || s.t === "text" || s.t === "mile" || s.t === "statement");
    const cls = "mds-scene" + (tight ? " mds-tight" : "");
    afterChapter = s.t !== "essay" && s.t !== "guests" && s.t !== "path";
    switch (s.t) {
      case "path":
        out.push(
          <section key={i} className="mds-scene"><div className="mds-col" style={{ maxWidth: 1024 }}>
            <div className="mds-eyebrow mds-reveal">Путь</div>
            <ol className="mds-path" data-p style={vars({ "--n": s.steps.length })}>
              {s.steps.map((x, k) => <li key={k} className={k === s.steps.length - 1 ? "fin mds-gold" : undefined} style={vars({ "--i": k })}>{x}</li>)}
            </ol>
          </div></section>,
        );
        if (!numsShown) { numsShown = true; out.push(
          <section key={`${i}n`} className="mds-scene"><div className="mds-nums">
            <div className="mds-num mds-reveal"><Count to={150} suffix="+" /><span>Личностей на алтаре</span></div>
            <div className="mds-num mds-reveal" style={vars({ "--d": "120ms" })}><Count to={2010} /><span>Год, когда всё началось</span></div>
            {/* слово основателя 26.12.2026: встречи не считаются — их знак «бесконечность» */}
            <div className="mds-num mds-reveal" style={vars({ "--d": "240ms" })}><b className="mds-gold">∞</b><span>Встреч с гостями Дхамы</span></div>
          </div></section>,
        ); }
        break;
      case "chapter":
        out.push(<section key={i} className="mds-scene"><div className="mds-col" style={{ maxWidth: 1024 }}>
          <h2 className="mds-headline mds-reveal">{s.title}</h2>
          {s.lead && (s.lead.length <= 420 ? <Words text={s.lead} /> : <p className="mds-lead mds-reveal">{s.lead}</p>)}
        </div></section>);
        break;
      case "statement":
        out.push(<section key={i} className={cls}><div className="mds-col" style={{ maxWidth: 1024 }}>{s.text.length <= 420 ? <Words text={s.text} /> : <p className="mds-lead mds-reveal">{s.text}</p>}</div></section>);
        break;
      case "rail": out.push(<section key={i} className={cls} style={tight ? { paddingTop: 0 } : undefined}><Rail images={s.images} /></section>); break;
      case "figure": out.push(<section key={i} className={cls} style={tight ? { paddingTop: 0 } : undefined}><figure className="mds-figure mds-reveal"><img src={s.src} alt="" loading="lazy" decoding="async" /></figure></section>); break;
      case "text": out.push(<section key={i} className={cls}><div className="mds-col mds-reveal">{s.paras.map((p, k) => <p key={k} className="mds-text">{p}</p>)}</div></section>); break;
      case "mile": out.push(<section key={i} className={cls}><div className="mds-col mds-mile mds-reveal" style={{ maxWidth: 1024 }}><b className="mds-gold">{s.year}</b>{(() => {
        const m = s.text.match(/^([\s\S]{20,220}?[.!?])\s+([\s\S]+)$/);
        return m ? <div><p>{m[1]}</p><p className="mds-text">{m[2]}</p></div> : <p>{s.text}</p>;
      })()}</div></section>); break;
      case "quote":
        out.push(<section key={i} className="mds-scene"><figure className="mds-quote mds-reveal">
          <blockquote className={s.text.length > 260 ? "long" : undefined}>{s.text}</blockquote>
          {s.sign && <figcaption>{s.sign}</figcaption>}
        </figure></section>);
        break;
      case "essay": out.push(<section key={i} className="mds-scene"><Essay title={s.title} byline={s.byline} paras={s.paras} /></section>); break;
      case "guests": out.push(<section key={i} className="mds-scene"><div className="mds-guests">
        <h2 className="mds-headline mds-reveal">Гости Дхамы</h2>
        <div className="mds-reveal" style={{ marginTop: "clamp(8px, 2vw, 24px)" }}><DhamaGuests guests={s.guests} title={null} /></div>
      </div></section>); break;
    }
  });

  return (
    <div ref={root} className="mds">
      <div className="mds-progress" aria-hidden />
      <header className="mds-nav">
        {cover ? <span style={{ width: 36 }} /> : <button type="button" className="mds-nav-btn" aria-label="Назад" onClick={onBack}><Chevron dir="left" /></button>}
        <div className="mds-nav-title">{name}</div>
        {cover ? <button type="button" className="mds-pill" onClick={onBack}>Приложение</button> : <span style={{ width: 36 }} />}
      </header>
      <section className="mds-hero" data-p="hero">
        <div className="mds-hero-pin">
          {hero && <img className="mds-hero-img" src={hero} alt="" fetchPriority="high" />}
          <div className="mds-hero-veil" aria-hidden />
          <div className="mds-hero-copy">
            <div className="mds-eyebrow">Алтарь двух океанов любви</div>
            <h1>{name}</h1>
            {lead && <p className="mds-hero-lead">{lead}</p>}
          </div>
          <div className="mds-cue" aria-hidden><Chevron dir="down" /></div>
        </div>
      </section>
      <main className="mds-main">
        {out}
        {cover && (
          <section className="mds-scene mds-outro">
            <div className="mds-eyebrow mds-reveal">ISKCON ONE LOVE</div>
            <h2 className="mds-headline mds-reveal">Даршаны, книги, катха, киртаны и личности — в одном приложении.</h2>
            <button type="button" className="mds-cta mds-reveal" onClick={onBack}>Открыть приложение</button>
          </section>
        )}
      </main>
    </div>
  );
}
