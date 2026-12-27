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
/** Быстрая копия ролика или записи: указатель в начале файла, поток под мобильную сеть. */
export const fast = (src: string): string => src.replace(/^\/media\/((?:guests|chronicle)\/.+\.mp4)$/, "/media/v720/$1").replace(/^\/media\/((?:guests|chronicle)\/.+\.mp3)$/, "/media/a96/$1");

/** Размеры снимков страницы: место под кадр известно до загрузки — ничего не режется и не прыгает. */
export const setDims = (d?: Record<string, number[]>) => { if (d) dims = d; };
export const sizeOf = (src: string | null | undefined): number[] | null => (src ? dims[src.replace(/^\/media\//, "")] ?? null : null);
export const ratioOf = (src: string | null | undefined, other = 0.75): number => { const d = sizeOf(src); return d ? d[0] / d[1] : other; };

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
