/**
 * Остановки прокрутки у сцен по ступеням (.mds-stop, см. Pin): один взмах листает ровно на ступень.
 *
 * В Safari на iPhone, iPad и Маке это делает сам браузер (scroll-snap-stop). Chrome и Firefox на трекпаде остановку
 * пропускают: разгон приходит к ним обычными событиями колеса. Там взмах придерживает эта часть: дошёл до следующей
 * ступени — страница стоит, пока разгон не стихнет или не начнётся новый взмах.
 * Мышь с колесом идёт ступеньками, и остановки тянули бы её назад: ей они не нужны.
 */
export function holdStops(el: HTMLElement): () => void {
  const list = [...el.querySelectorAll<HTMLElement>(".mds-stop")]; if (!list.length) return () => { /* остановок нет */ };
  const native = !/Chrome\/|Firefox\//.test(navigator.userAgent), places = () => { const top = el.getBoundingClientRect().top; return list.map((x) => x.getBoundingClientRect().top - top + el.scrollTop); };
  const trail: [number, number][] = [];   // колесо за последние 130 мс: [когда, сколько]
  let last = 0, pace = 0, top = 0, low = 0, born = 0, goal: number | null = null, dir = 0, held = 0, at = 0, quiet = 0;
  const free = () => { clearTimeout(quiet); if (held) { held = 0; el.style.removeProperty("overflow-y"); } goal = null; };
  const begin = (d: number) => { free(); dir = Math.sign(d); const y = el.scrollTop, all = places(); goal = (dir > 0 ? all.find((x) => x > y + 4) : all.reverse().find((x) => x < y - 4)) ?? null; };
  const wheel = (e: WheelEvent) => {
    const gap = e.timeStamp - last, d = e.deltaY, size = Math.abs(d), turn = Math.abs((e as unknown as { wheelDeltaY?: number }).wheelDeltaY ?? 0); last = e.timeStamp;
    if (gap > 250) el.classList.toggle("mds-mouse", !e.deltaX && turn >= 120 && turn % 120 === 0);
    if (native || !d || el.classList.contains("mds-mouse")) return;
    // Новый взмах виден по скорости, а не по величине одного события: Chrome складывает по нескольку событий в одно, и посреди разгона
    // приходило втрое большее. Его принимали за новый взмах, и страница пролетала две ступени. Разгон только стихает; выросла скорость снова, это уже рука.
    if (gap > 160 || Math.sign(d) !== dir) trail.length = 0; trail.push([e.timeStamp, size]); while (e.timeStamp - trail[0][0] > 130) trail.shift(); pace = trail.reduce((x, y) => x + y[1], 0) / 130; if (pace > top) { top = low = pace; } else low = Math.min(low, pace);
    const fresh = gap > 160 || Math.sign(d) !== dir || (e.timeStamp - born > 260 && size > 6 && low < top * 0.6 && pace > low * 1.9) || (!!held && e.timeStamp - held > 320 && pace > at * 0.9);
    if (fresh) { born = e.timeStamp; top = low = pace; begin(d); } if (held) { clearTimeout(quiet); quiet = window.setTimeout(free, 110); }
  };
  const scroll = () => { if (native || goal === null || held || dir * (el.scrollTop - goal) < 0) return; held = last; at = pace; el.style.overflowY = "hidden"; el.scrollTop = goal; quiet = window.setTimeout(free, 110); };
  const other = () => { el.classList.remove("mds-mouse"); free(); };
  el.addEventListener("wheel", wheel, { passive: true }); el.addEventListener("scroll", scroll, { passive: true }); el.addEventListener("touchstart", other, { passive: true }); window.addEventListener("keydown", other, true);
  return () => { free(); el.removeEventListener("wheel", wheel); el.removeEventListener("scroll", scroll); el.removeEventListener("touchstart", other); window.removeEventListener("keydown", other, true); };
}
