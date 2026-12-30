/// <reference lib="es2021.weakref" />
/**
 * Учёт холстов презентации. Каждый холст сцен создаётся здесь: `__mds()` в консоли показывает, сколько их живо и сколько
 * памяти они держат, сколько сцен собрано в видеопроцессоре и сколько снимков раскрыто. Сцена, ушедшая далеко, отдаёт своё (Draw.drop).
 */
const all: WeakRef<HTMLCanvasElement>[] = [];
export function easel(): HTMLCanvasElement { const c = document.createElement("canvas"); if (typeof WeakRef !== "undefined") all.push(new WeakRef(c)); return c; }
const more: (() => Record<string, unknown>)[] = [];
export const report = (f: () => Record<string, unknown>) => { more.push(f); };
if (typeof window !== "undefined") Object.assign(window, { __mds: () => {
  const off = all.map((x) => x.deref()).filter((x): x is HTMLCanvasElement => !!x), dom = [...document.querySelectorAll("canvas")], big = [...new Set([...off, ...dom])].filter((x) => x.width * x.height > 1), px = (l: { width: number; height: number }[]) => Math.round((l.reduce((s, x) => s + x.width * x.height * 4, 0) / 1048576) * 10) / 10;
  const pics = [...document.images].filter((x) => x.complete && x.naturalWidth), at = document.querySelector<HTMLElement>(".mds")?.scrollTop; const mem = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory;
  return { scroll: Math.round(at ?? 0), canvases: big.length, canvasMB: px(big), onPage: dom.filter((x) => x.width > 1).length, images: pics.length, imagesMB: px(pics.map((x) => ({ width: x.naturalWidth, height: x.naturalHeight }))), videos: [...document.querySelectorAll("video")].filter((x) => x.currentSrc).length, heapMB: mem ? Math.round(mem.usedJSHeapSize / 1048576) : undefined, ...Object.assign({}, ...more.map((f) => f())) };
} });
