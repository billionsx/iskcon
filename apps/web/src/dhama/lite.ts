/**
 * Кадры и ролики презентации в нужном размере.
 *
 * t640/…jpg — для мелких плиток, t1280/…webp — для экранов с тройной плотностью (на телефоне кадр во всю
 * ширину — это 1100–1200 точек, копия в 640 на нём мылила), v720/ и a96/ — видео и звук, которые открываются
 * сразу. Копии делают tools/dhama/media_thumbs.py и media_fast.py; копии нет — берётся оригинал.
 */
import type { SyntheticEvent } from "react";

/** У части снимков чёрные поля вшиты в саму картинку: для них есть чистая копия (media_trim.py), в dims третьим числом стоит 1. */
let dims: Record<string, number[]> = {};
const clean = (key: string, ext: string) => (dims[`${key}.${ext}`]?.[2] ? "clean/" : "");
const OWN = /^\/media\/((?:site|guests|chronicle)\/.+)\.(jpe?g|png|webp)$/i;
export function lite(src: string | null | undefined): string {
  if (!src) return "";
  const m = OWN.exec(src);
  return m && !m[1].startsWith("site/acharya/") ? `/media/t640/${clean(m[1], m[2])}${m[1]}.jpg` : src;
}
/** Чёткая копия: до 1280 точек у вертикального кадра, до 1920 у широкого. */
export function sharp(src: string | null | undefined): string {
  if (!src) return "";
  const m = OWN.exec(src);
  return m && !m[1].startsWith("site/acharya/") ? `/media/t1280/${clean(m[1], m[2])}${m[1]}.webp` : src;
}
/** Почти исходник, до 2560 точек: только для снимка во всю колонку на Маке. */
export const huge = (src: string): string | null => { const m = /^\/media\/((?:site|chronicle)\/.+)\.(jpe?g|png|webp)$/i.exec(src); return m && !m[1].startsWith("site/acharya/") && !m[1].endsWith("-poster") ? `/media/t2560/${m[1]}.webp` : null; };
/** Быстрая копия ролика или записи: указатель в начале файла, поток под мобильную сеть. */
export const fast = (src: string): string => src.replace(/^\/media\/((?:guests|chronicle)\/.+\.mp4)$/, "/media/v720/$1").replace(/^\/media\/((?:guests|chronicle)\/.+\.mp3)$/, "/media/a96/$1");

/** Размеры снимков страницы: место под кадр известно до загрузки — ничего не режется и не прыгает. */
export const setDims = (d?: Record<string, number[]>) => { if (d) dims = d; };
export const sizeOf = (src: string | null | undefined): number[] | null => (src ? dims[src.replace(/^\/media\//, "")] ?? null : null);
export const ratioOf = (src: string | null | undefined, other = 0.75): number => { const d = sizeOf(src); return d ? d[0] / d[1] : other; };

/** Снимок первого экрана на широком экране стоит справа в 52 % ширины окна (show.css → .mds-hero-side): браузер сам берёт копию под своё окно и плотность,
 *  самая крупная копия достаётся только экрану, которому она нужна (Мак с Retina). Один и тот же набор стоит в странице до скриптов (tools/seo/text.cjs) и в живой. */
export const HERO_SIZES = "(max-aspect-ratio: 1/1) 66vw, 52vw";
/** Самая крупная ступень — не исходный JPEG (у первого снимка 510 КБ), а его WebP той же ширины (t2560/, media_fast.py → full): Мак с Retina берёт его.
 *  Пока копии в хранилище нет, по её адресу воркер отдаёт исходник (worker.ts → /media). */
export const heroSet = (src: string): string | undefined => { const d = sizeOf(src), a = lite(src), b = sharp(src); return d && d[0] > 1280 && a !== src && b !== src ? `${a} 640w, ${b} 1280w, ${huge(src) ?? src} ${d[0]}w` : undefined; };

export function liteFallback(full: string | null | undefined) {
  return (e: SyntheticEvent<HTMLImageElement>) => {
    const el = e.currentTarget;
    if (full && el.dataset.full !== "1") { el.dataset.full = "1"; el.removeAttribute("srcset"); el.src = full; }
  };
}

/** Длительность: 3:07, а у долгих киртанов — 1:55:25. */
export function clock(sec?: number | null): string | null {
  if (!sec || sec <= 0) return null;
  const t = Math.floor(sec), h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
  const two = (n: number) => (n < 10 ? "0" : "") + n;
  return h ? `${h}:${two(m)}:${two(s)}` : `${m}:${two(s)}`;
}

/** Снимок, который не дошёл по мобильной сети, просится ещё дважды; не дошёл совсем — его рамка уходит со страницы вместе с подписью.
 *  Слово владельца 28.12.2026: на iPhone вместо фото Шрилы Прабхупады стояла пустая рамка со знаком вопроса. */
export function guardShots(root: HTMLElement): () => void {
  const wait = new Set<number>();
  const hide = (el: HTMLImageElement) => {
    el.dataset.broken = "1"; const box = el.closest<HTMLElement>("[data-shot]"); if (box && ![...box.querySelectorAll("img")].some((x) => x.dataset.broken !== "1")) box.hidden = true;
  };
  const fail = (e: Event) => {
    const el = e.target; if (!(el instanceof HTMLImageElement)) return; const was = el.getAttribute("src") ?? ""; el.dataset.lost = "1";
    const id = window.setTimeout(() => {   // сначала отвечает сам снимок: у многих есть запасная копия (liteFallback)
      wait.delete(id); if (!el.isConnected || (el.getAttribute("src") ?? "") !== was) return;
      const n = Number(el.dataset.again ?? 0); if (n >= 2 || !/^\/media\//.test(was)) { hide(el); return; }
      el.dataset.again = String(n + 1); el.removeAttribute("srcset"); el.src = `${was.split("?")[0]}?again=${n + 1}`;
    }, Number(el.dataset.again ?? 0) ? 2600 : 700); wait.add(id);
  };
  const come = (e: Event) => { const el = e.target; if (el instanceof HTMLImageElement && el.dataset.lost) { delete el.dataset.lost; delete el.dataset.broken; const box = el.closest<HTMLElement>("[data-shot]"); if (box) box.hidden = false; } };
  root.addEventListener("error", fail, true); root.addEventListener("load", come, true);
  return () => { wait.forEach((x) => clearTimeout(x)); root.removeEventListener("error", fail, true); root.removeEventListener("load", come, true); };
}
