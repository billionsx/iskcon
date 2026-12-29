/**
 * Смена слов на одном месте: на экране всегда одна надпись.
 *
 * «Косяк» (владелец, MacBook Air, 29.12.2026): у планеты «Ачарья Широмани» лежала поверх стиха. Слова гасли и загорались переходами CSS,
 * каждая надпись своим: стоило одному переходу запоздать или застрять, и видны были обе. Теперь надпись одна по устройству: текущая c и её
 * свет l. Куда идти, каждый кадр говорит положение прокрутки, а не событие, которое можно пропустить. Пока прежняя не погасла до конца,
 * новая не появляется: у остальных нет ни класса on, ни прозрачности, они скрыты.
 */
const OUT = 0.15, IN = 0.36;
export interface Turns { (to: number, dt: number, at?: boolean): boolean; clear: () => void }

/** of(k) — надписи шага k; put(k) ставит шаг: класс on ровно у него. Ответ true — всё стоит, кадры больше не нужны. at — встать сразу. */
export function turns(of: (k: number) => HTMLElement[], put: (k: number) => void): Turns {
  let c = -1, l = 1;
  const light = () => of(c).forEach((x) => { x.style.opacity = l >= 1 ? "" : (l * l * (3 - 2 * l)).toFixed(3); });
  const go = (to: number, x: number) => { l = 1; if (c >= 0) light(); c = to; l = x; light(); put(to); };
  const f = ((to, dt, at) => {
    if (at || c < 0) { if (c !== to) go(to, 1); else if (l < 1) { l = 1; light(); } return true; }
    if (to !== c) { l -= dt / OUT; if (l > 0) light(); else go(to, 0); return false; }
    if (l < 1) { l = Math.min(1, l + dt / IN); light(); }
    return l >= 1;
  }) as Turns;
  f.clear = () => { if (c >= 0) { l = 1; light(); } c = -1; };
  return f;
}
