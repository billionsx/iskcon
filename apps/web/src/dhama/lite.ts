/**
 * Лёгкая копия кадра для плиток и лент презентации: /media/t640/<ключ>.jpg (ширина 640 px).
 * Делается для site/, guests/, chronicle/ (tools/dhama/media_thumbs.py). Просмотр во весь экран
 * берёт оригинал. Копии нет — плитка сама возвращается к оригиналу (liteFallback).
 */
import type { SyntheticEvent } from "react";

export function lite(src: string | null | undefined): string {
  if (!src) return "";
  const m = /^\/media\/(site|guests|chronicle)\/(.+)\.(?:jpe?g|png|webp)$/i.exec(src);
  return m ? `/media/t640/${m[1]}/${m[2]}.jpg` : src;
}

export function liteFallback(full: string | null | undefined) {
  return (e: SyntheticEvent<HTMLImageElement>) => {
    const el = e.currentTarget;
    if (full && el.dataset.full !== "1") { el.dataset.full = "1"; el.src = full; }
  };
}

/* Кадр из видео бывает сохранён с чёрными полями: по бокам (вертикальный в широком) или сверху и снизу
 * (широкий в вертикальном). В плитке это полоса снимка на чёрном. Меряем поля и приближаем кадр ровно
 * настолько, чтобы они ушли за край. */
export function unbox(e: SyntheticEvent<HTMLImageElement>) {
  const img = e.currentTarget;
  if (img.dataset.unboxed === img.currentSrc) return;
  img.dataset.unboxed = img.currentSrc;
  img.style.transform = "";
  try {
    const N = 80;
    const c = document.createElement("canvas"); c.width = N; c.height = N;
    const g = c.getContext("2d", { willReadFrequently: true }); if (!g) return;
    g.drawImage(img, 0, 0, N, N);
    const d = g.getImageData(0, 0, N, N).data;
    const lit = (x: number, y: number) => { const k = (y * N + x) * 4; return d[k] + d[k + 1] + d[k + 2] >= 36; };
    const bar = (at: (i: number, j: number) => boolean) => { let i = 0; while (i < N * 0.42) { let on = 0; for (let j = 0; j < N; j++) if (at(i, j)) on++; if (on > N * 0.04) return i / N; i++; } return 0; };   // темно до середины — это ночной кадр, а не поле
    const sides = [bar((i, j) => lit(i, j)), bar((i, j) => lit(N - 1 - i, j))];
    const ends = [bar((i, j) => lit(j, i)), bar((i, j) => lit(j, N - 1 - i))];
    const pair = ([a, b]: number[]) => (Math.min(a, b) >= 0.012 && Math.abs(a - b) <= 0.05 ? Math.max(a, b) : 0);
    // На одном поле бывает надпись («24 HOUR KIRTAN»): второе поле чистое, а напротив почти всё темно — это тоже поля.
    const dim = (n: number, at: (i: number, j: number) => boolean) => { let on = 0, all = 0; for (let i = 0; i < n * N; i++) for (let j = 0; j < N; j++) { all++; if (at(i, j)) on++; } return all > 0 && on / all < 0.14; };
    const top = pair(ends) || (ends[1] >= 0.1 && dim(ends[1] - 0.03, (i, j) => lit(j, i)) ? ends[1] : 0);
    const mx = pair(sides), my = top;
    if (!mx && !my) return;
    const tw = img.clientWidth, th = img.clientHeight, nw = img.naturalWidth, nh = img.naturalHeight;
    if (!tw || !th || !nw || !nh) return;
    const cover = Math.max(tw / nw, th / nh);
    const need = Math.max(tw / (nw * (1 - 2 * mx)), th / (nh * (1 - 2 * my)));
    const z = Math.min(3, need / cover + 0.02);
    if (z < 1.03) return;
    img.style.transition = "none";
    img.style.transformOrigin = my ? "50% 50%" : "50% 0%";
    img.style.transform = `scale(${z.toFixed(3)})`;
  } catch { /* кадр остаётся как есть */ }
}

/** Длительность: 3:07, а у долгих киртанов — 1:55:25. */
export function clock(sec?: number | null): string | null {
  if (!sec || sec <= 0) return null;
  const t = Math.floor(sec), h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
  const two = (n: number) => (n < 10 ? "0" : "") + n;
  return h ? `${h}:${two(m)}:${two(s)}` : `${m}:${two(s)}`;
}
