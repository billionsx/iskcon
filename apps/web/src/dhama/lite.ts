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
