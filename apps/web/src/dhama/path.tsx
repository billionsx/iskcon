/**
 * Путь: лиана бхакти растёт из семени к сиянию премы, и у каждой ступени видны её признаки.
 *
 * Слово владельца 28.12.2026: «Путь нужно совместить — это сияние и лиану бхакти со всеми признаками
 * каждого этапа». Лиана взята из наставлений Гауранги Махапрабху Шриле Рупе Госвами (ЧЧ Мадхья 19.151–164),
 * ступени и признаки — из наставлений Шриле Санатане Госвами (ЧЧ Мадхья 23) и комментариев к ним.
 * Цитаты дословны; их сверяет с библиотекой tools/dhama/path_check.py.
 * Порядок: девять ступеней до премы по ЧЧ Мадхья 23.9–13, после неё снеха, мана, праная, рага, анурага, бхава, махабхава по 23.42.
 * Бхав две: восьмая ступень, луч солнца премы, и пятнадцатая, вершина анураги (6.13, комментарий). «Бхава пропущена в лиане» (владелец, 29.12.2026).
 */
import { useEffect, useState, type ReactNode } from "react";
import { Canvas, Pin, calm, clamp, glow, smooth, stamp, step, type Draw } from "./stage";
import { creeper } from "./plates";
import { LEAVES, plant, shoot, sprig } from "./flora";
import { english, phrase, t, tr } from "./lang";
import { hotIn, typo } from "./canon";
import { SCRIPTURE_VOICE } from "../ui/voice";

interface Stage { name: string; ru: string; text: string; key?: string; brief?: string; signs?: string[]; sign: string; vine: string; at: string; img?: string; ar?: [number, number]; alt?: string }
const M = "Шри Чайтанья Чаритамрита, Мадхья-лила, глава ", BY = " · комментарий Шрилы Прабхупады";
export const STAGES: Stage[] = [
  { name: "śraddhā", ru: "вера", vine: "«семя преданного служения»", at: "Мадхья 19.151",
    text: "«Шраддха — это твердая, глубокая убежденность в том, что трансцендентное любовное преданное служение Кришне уже включает в себя всю остальную деятельность».", key: "твердая, глубокая убежденность", sign: M + "22, стих 62" },
  { name: "sādhu-saṅga", ru: "общение с чистыми преданными", vine: "«стать садовником и посадить это семя в своем сердце»", at: "Мадхья 19.152",
    text: "«Если человеку повезло и у него появилась вера в Кришну, он начинает общаться с преданными».", key: "он начинает общаться с преданными", sign: M + "23, стих 9" },
  { name: "bhajana-kriyā", ru: "посвящение и практика служения", vine: "«орошать семя водой шраваны и киртана»", at: "Мадхья 19.152",
    text: "«Вдохновленный на служение общением с преданными, человек следует регулирующим принципам, слушает о Господе, повторяет Его святое имя, прославляет Господа…».", key: "слушает о Господе, повторяет Его святое имя, прославляет Господа", sign: M + "23, стих 10" },
  { name: "anartha-nivṛtti", ru: "очищение от всего нежелательного", vine: "«заметив рядом с лианой бхакти сорняк, должен немедленно выполоть его»", at: "Мадхья 19.161",
    text: "«Очищение от материальной скверны называется анартха-нивритти; на этой стадии человек избавляется от всего нежелательного».", key: "избавляется от всего нежелательного", sign: M + "23, стих 13" + BY },
  { name: "niṣṭhā", ru: "твердая вера", vine: "«со всех сторон обнести ее изгородью»", at: "Мадхья 19.157",
    text: "«Как только в сердце навечно утверждается любовное служение, все последствия влияния гун страсти и невежества: похоть, желания и страсти — покидают сердце. Тогда преданный утверждается в благости и обретает полное счастье».", key: "похоть, желания и страсти — покидают сердце", sign: "Шримад-Бхагаватам, 1.2.19" },
  { name: "ruci", ru: "вкус", vine: "«росток этот постепенно превращается в лиану»", at: "Мадхья 19.153",
    text: "«С пробуждением твердой веры в преданное служение у него пробуждается и вкус к слушанию и повторению».", key: "вкус к слушанию и повторению", sign: M + "23, стих 11" },
  { name: "āsakti", ru: "глубокая привязанность", vine: "«выходит за оболочки вселенной и пересекает реку Вираджу»", at: "Мадхья 19.153",
    text: "«Когда пробуждается вкус, возникает глубокая привязанность, а из этой привязанности в сердце прорастает семя любви к Кришне».", key: "в сердце прорастает семя любви к Кришне", sign: M + "23, стих 12" },
  { name: "bhāva", ru: "«подобно солнечному лучу любви к Кришне»", vine: "«находит прибежище под сенью древа желаний лотосных стоп Кришны»", at: "Мадхья 19.154",
    text: "«…в поведении человека проявляются следующие девять признаков:", brief: "«…в поведении человека проявляются следующие девять признаков…»", signs: ["всепрощение", "нежелание попусту тратить время", "отрешенность от мира", "отсутствие гордыни", "надежда", "устремленность", "вкус к повторению святого имени Господа", "привязанность к описанию трансцендентных качеств Господа", "влечение к тем местам, где пребывает Господь»"], sign: M + "23, стихи 5 и 18–19" },
  { name: "prema", ru: "любовь к Богу", vine: "«лиана разрастается и приносит плод любви к Кришне»", at: "Мадхья 19.155",
    text: "«Человек, действительно достигший высокого уровня и находящий блаженство в святом имени своего возлюбленного Господа, с радостью и восторгом громко поет святое имя. При этом он смеется, плачет, не находит себе места и восклицает, как безумный, не заботясь о том, что подумают люди».", key: "он смеется, плачет, не находит себе места и восклицает, как безумный", sign: M + "23, стих 41" },
  { name: "sneha", ru: "нежность", vine: "«вкус любви к Богу усиливается по мере ее развития»", at: "Мадхья 23.44",
    text: "«Когда сердце любящего тает от нежных чувств к объекту его любви, такое проявление премы называется снехой. Признаком снехи является то, что любящий не может провести без объекта своей любви даже мгновения».", key: "не может провести без объекта своей любви даже мгновения", sign: M + "19, стих 178" + BY },
  { name: "māna", ru: "любовное негодование", vine: "«вкус любви к Богу усиливается по мере ее развития»", at: "Мадхья 23.44",
    text: "«…если веселые сердечные беседы вызывают у влюбленного все новые и новые сладостные ощущения, но он пускается на хитрости, чтобы скрыть свои чувства, это называется мана».", key: "пускается на хитрости, чтобы скрыть свои чувства", sign: M + "2, стих 66" + BY },
  { name: "praṇaya", ru: "любовь", vine: "«вкус любви к Богу усиливается по мере ее развития»", at: "Мадхья 23.44",
    text: "«…если кто-то из влюбленных достоин почитания, но избегает его, такая любовь называется праная».", key: "достоин почитания, но избегает его", sign: M + "2, стих 66" + BY },
  { name: "rāga", ru: "привязанность", vine: "«вкус любви к Богу усиливается по мере ее развития»", at: "Мадхья 23.44",
    text: "«Стадия, на которой нежные чувства к любимому превращают горе в счастье, называется рагой, привязанностью. Тот, кто обладает такой привязанностью к Кришне, готов пожертвовать ради Него собственной жизнью».", key: "превращают горе в счастье", sign: M + "19, стих 178" + BY },
  { name: "anurāga", ru: "следствие привязанности", vine: "«вкус любви к Богу усиливается по мере ее развития»", at: "Мадхья 23.44",
    text: "«…даже насладившись обществом своего возлюбленного, преданный не чувствует полного удовлетворения. В таком состоянии он видит Господа по-разному».", key: "не чувствует полного удовлетворения", sign: M + "6, стих 13" + BY },
  { name: "bhāva", ru: "экстаз", vine: "«вкус любви к Богу усиливается по мере ее развития»", at: "Мадхья 23.44",
    text: "«Когда анурага достигает кульминации и становится заметной со стороны, ее называют бхавой. […] Усиливаясь, бхава становится маха-бхавой».", key: "достигает кульминации и становится заметной со стороны", sign: M + "6, стих 13" + BY },
  { name: "mahābhāva", ru: "высшее проявление экстатической любви", vine: "", at: "",
    text: "«Проявлять махабхаву способна только Радхарани, однако позднее, когда явился Шри Кришна Чайтанья, чтобы Самому испытать любовь, переживаемую Радхарани, Он тоже проявил все признаки махабхавы».", sign: "«Нектар преданности», глава 28", img: "/media/radharani.webp", ar: [1400, 1400], alt: "Шримати Радхарани" },
  { name: "mahābhāva", ru: "признаки, которые явил Гауранга Махапрабху", vine: "", at: "",
    text: "«Он цепенел, Его бросало в дрожь, Он покрывался испариной, бледнел, проливал потоки слез, и голос Его прерывался. Все Его существование было пронизано духовным счастьем».", sign: M + "2, стих 72", img: "/media/site/acharya/gauranga-arati.jpg", ar: [1544, 1004], alt: "Гауранга Махапрабху" },
];
const N = STAGES.length, SPAN = N + 0.8, LEN = 1 + SPAN,   // на ступень целый экран: палец, пока лежит на стекле, дальше соседней ступени не дойдёт
  LIGHT = N - 2;   // LIGHT — ступень, с которой лиана уступает место махабхаве

/** Остановки прокрутки: по одной на ступень, на её середине. Взмах пальцем и клавиша листают ровно на ступень и ни одну не перескакивают (29.12.2026). */
const STOPS = STAGES.map((_, k) => ((k + 0.55) / SPAN) * (LEN - 1));

/* ── лиана ── */
const seeded = (s: number) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
const TAU = Math.PI * 2;
/** Высота верхушки на каждой ступени, в экранах. */
const TIP = [0, 0, 0.03, 0.24, 0.56, 1.05, 1.8, 2.75, 3.45, 3.95, 4.12, 4.28, 4.42, 4.55, 4.66, 4.74, 4.82, 4.87, 4.9];
/** Телефон и iPad: земля стоит на месте, и лиана видна вся, от семени до верхушки. Высота верхушки над землёй в долях экрана. */
const GROW = [0, 0, 0.035, 0.12, 0.22, 0.31, 0.38, 0.43, 0.465, 0.48, 0.486, 0.492, 0.498, 0.503, 0.507, 0.51, 0.513, 0.515, 0.516];
const lift = (q: number) => { const i = Math.min(GROW.length - 2, Math.floor(q)); return GROW[i] + (GROW[i + 1] - GROW[i]) * smooth(q - i); };
const earth = (w: number, h: number) => (w >= 735 && w < 1069 && h > w ? 0.65 : 0.585);   // высота земли на телефоне и iPad, в долях экрана; ниже — слова
const reach = (q: number) => { const i = Math.min(TIP.length - 2, Math.floor(q)); return TIP[i] + (TIP[i + 1] - TIP[i]) * clamp(q - i); };
interface Leaf { y: number; side: number; size: number; tilt: number; tone: number; twin: number }
let foliage: Leaf[] | null = null;
function leafage() {
  if (foliage) return foliage;
  const rnd = seeded(163); foliage = [];
  for (let y = 0.045, i = 0; y < 5; y += 0.025 + rnd() * 0.013, i++) foliage.push({ y, side: i % 2 ? 1 : -1, size: 0.7 + rnd() * 0.55, tilt: rnd() - 0.5, tone: rnd(), twin: rnd() });
  return foliage;
}
/** Веер мягких лучей считается один раз; на кадре два веера медленно плывут навстречу друг другу. */
const rayfan = () => stamp("rayfan", 768, (g, n) => {
  const m = n / 2; const f = g.createRadialGradient(m, m, 0, m, m, m); f.addColorStop(0, "rgba(255,226,152,1)"); f.addColorStop(0.35, "rgba(255,214,128,0.55)"); f.addColorStop(1, "rgba(255,206,110,0)"); g.fillStyle = f;
  for (let i = 0; i < 13; i++) { const an = (i / 13) * TAU + Math.sin(i * 5.1) * 0.1, wd = 0.055 + 0.026 * Math.sin(i * 2.4); for (let k = 1; k <= 6; k++) { const b = (wd * k) / 6; g.globalAlpha = 0.026 + 0.01 * Math.sin(i * 1.9); g.beginPath(); g.moveTo(m, m); g.lineTo(m + Math.cos(an - b) * m, m + Math.sin(an - b) * m); g.lineTo(m + Math.cos(an + b) * m, m + Math.sin(an + b) * m); g.fill(); } }
});
const spark = (g: CanvasRenderingContext2D, x: number, y: number, r: number, a: number) => { if (a <= 0.01 || r <= 0) return; g.globalAlpha = a > 1 ? 1 : a; g.drawImage(glow(), x - r, y - r, r * 2, r * 2); };

export const drawPath: Draw = (g, w, h, p, t) => {
  g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, w, h);
  const still = t === 0 && p === 1; const q = still ? 9.4 : p * SPAN; const wide = w >= 1069, EARTH = earth(w, h);
  const flood = still ? 0 : smooth((q - LIGHT + 0.12) / 0.3);   // лиана гаснет вместе со сменой слов: чёрного места над словами между ними не бывает
  const u = wide ? Math.min(h, w * 1.9) : Math.min(h * 0.72, w * 1.3) * (1.7 - 0.7 * smooth((q - 2) / 3.4)); const ox = wide ? w * 0.27 : w / 2;   // у телефона камера отъезжает от семени, пока лиана растёт
  const land = EARTH - 0.2 * (1 - smooth((q - 1.1) / 1.7)); const tip = wide ? reach(q) : (lift(q) * h) / u; const top = wide ? h * 0.3 + h * 0.2 * (1 - smooth((q - 2) / 2.2)) : h * land - tip * u;
  const foot = h * 1.1;
  const A = wide ? Math.min(u * 0.1, w * 0.2) : Math.min(w * 0.27, u * 0.27); const Y = (y: number) => top + (tip - y) * u;
  const bend = (y: number) => { const k = clamp(y / 0.35); return ox + A * k * (0.62 * Math.sin(y * (wide ? 6.2 : 9.4)) + 0.5 * Math.sin(y * 2.7 + 0.8) * (wide ? 1 : 0.35)) + Math.sin(t * 0.45 + y * 3) * u * 0.004; };
  const low = Math.max(0, tip - (foot - top) / u - 0.1);

  /* вселенная за лианой: звёзды, её оболочки и река Вираджа проходят вниз, когда лиана их минует */
  const space = smooth((q - 4.2) / 1.2) * (1 - smooth((q - 6.9) / 0.8));
  if (space > 0.01) {
    const rnd = seeded(31); g.fillStyle = "rgb(214,222,255)";
    for (let i = 0; i < 130; i++) { const x = rnd() * w, d = 0.15 + rnd() * 0.5; const y = (rnd() * h * 1.2 + tip * u * d) % (h * 1.2) - h * 0.1; g.globalAlpha = space * (0.2 + 0.6 * rnd()) * (0.7 + 0.3 * Math.sin(t * 1.4 + i)); const s = 0.8 + rnd() * 1.4; g.fillRect(x, y, s, s); }
  }
  if (q > 5.4 && q < 7.6) {
    const R = Math.max(w, h) * 1.25; g.lineWidth = 1.2;
    for (let i = 0; i < 7; i++) { const y = Y(wide ? 2.06 + i * 0.05 : (0.33 + i * 0.011) * h / u); if (y < -30 || y > h + 30) continue; g.globalAlpha = (0.5 - i * 0.05) * (1 - smooth((q - 7) / 0.5)); g.strokeStyle = "rgb(168,150,112)"; g.beginPath(); g.arc(ox, y + R, R, -Math.PI / 2 - 0.62, -Math.PI / 2 + 0.62); g.stroke(); }
    const yv = wide ? Y(2.62) : h * (EARTH - 0.43), sky = wide ? 0.27 : 0.08; const small = w < 735; const cols = small ? 60 : 130;
    for (let r = 0; r < (wide ? 9 : 5); r++) for (let c = 0; c < cols; c++) {
      const x = ((c + (r % 2) * 0.5) / cols) * w; const y = yv + r * h * 0.011 + Math.sin(c * 0.42 + r * 0.9 - t * 1.6) * h * 0.006; if (y < -4 || y > h + 4) continue;
      const k = 0.5 + 0.5 * Math.sin(c * 0.8 - r * 1.3 + t * 1.9); g.globalAlpha = (0.24 + 0.6 * k) * Math.sin(((r + 0.7) / 9.4) * Math.PI) * smooth((y - h * sky) / (h * 0.05)); g.fillStyle = "rgb(132,176,255)"; const s = 1.2 + 1.3 * k; g.fillRect(x, y, s, s);
    }
  }

  /* на Маке слова стоят справа: вселенная гаснет, не доходя до них */
  if (wide && space > 0.01) { g.globalCompositeOperation = "destination-out"; g.globalAlpha = 1; const f = g.createLinearGradient(w * 0.38, 0, w * 0.485, 0); f.addColorStop(0, "rgba(0,0,0,0)"); f.addColorStop(1, "rgba(0,0,0,1)"); g.fillStyle = f; g.fillRect(w * 0.38, 0, w * 0.62, h); g.globalCompositeOperation = "source-over"; }

  /* сорняки: поднимаются рядом с ростком, а на ступени очищения вянут и ложатся */
  const weed = smooth((q - 1.9) / 0.7) * (1 - smooth((q - 3.55) / 0.5)); const fall = smooth((q - 3.35) / 0.65);
  if (weed > 0.01) {
    const rnd = seeded(9);
    for (let i = 0; i < 9; i++) {
      const side = i % 2 ? 1 : -1; const x0 = ox + side * u * (0.045 + 0.021 * i + rnd() * 0.015); const len = u * (0.09 + rnd() * 0.1) * smooth((q - 1.9 - i * 0.04) / 0.9); const lean = side * (0.15 + rnd() * 0.45) + fall * side * 1.2 + Math.sin(t * 0.7 + i * 1.9) * 0.03; const y0 = Y(0) + u * 0.012 + fall * u * (wide ? 0.03 : 0.004); if (len < 3) continue;
      const pts: number[] = []; for (let j = 0; j <= 12; j++) { const k = j / 12; const an = lean * k * 1.5; pts.push(x0 + Math.sin(an) * len * k, y0 - Math.cos(an) * len * k); }
      shoot(g, pts, (j, n) => u * 0.0056 * (1 - 0.72 * (j / n)) * smooth((j + 0.8) / 4), ["rgb(52,44,30)", "rgb(98,86,58)", "rgb(146,132,94)"], weed);
      for (let j = 3; j <= 12; j += 3) { const sd = (j / 3) % 2 ? 1 : -1; const an = lean * (j / 12) * 1.5 - Math.PI / 2 + (j === 12 ? 0 : sd * (0.85 + 0.5 * fall)); sprig(g, "dry", pts[j * 2], pts[j * 2 + 1], len * (0.42 - j * 0.014), an + Math.sin(t * 0.9 + i + j) * 0.05, weed, 0.9 - 0.35 * fall); }
    }
  }

  /* изгородь: задняя дуга, затем лиана, затем передняя */
  const guard = smooth((q - 3.85) / 0.7) * (1 - smooth((q - 5.5) / 0.7));
  const ring = (front: boolean) => {
    if (guard <= 0.01) return; const rx = Math.min(w * 0.36, u * 0.21), ry = rx * 0.26;
    for (let lvl = 0; lvl < 3; lvl++) {
      const cy = Y((wide ? 0.3 : 0.06) + lvl * 0.075); g.globalAlpha = guard * (front ? 0.95 : 0.42); g.strokeStyle = "rgb(226,186,96)"; g.lineWidth = Math.max(1.2, u * 0.003);
      const sweep = Math.PI * smooth((q - 3.85) / 0.9); g.beginPath(); g.ellipse(ox, cy, rx, ry, 0, front ? 0 : Math.PI, (front ? 0 : Math.PI) + sweep); g.stroke();
    }
    for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; if ((Math.sin(a) >= 0) !== front) continue; const x = ox + Math.cos(a) * rx, y = Y(wide ? 0.25 : 0.01) + Math.sin(a) * ry; g.globalAlpha = guard * (front ? 0.95 : 0.42); g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - u * 0.24 * guard); g.stroke(); if (front) spark(g, x, y - u * 0.24 * guard, u * 0.012, guard * 0.8); }
  };
  ring(false);

  /* стебли: главный и второй, что обвивает его; у обоих мягкий объём и округлый живой кончик */
  if (tip > 0.004) {
    const strand = (off: number, thick: number, from: number, tone: [string, string, string]) => {
      const a = Math.max(low, from); const n = 64; if (tip - a < 0.006) return; const pts: number[] = [];
      for (let i = 0; i <= n; i++) { const y = a + (tip - a) * (i / n); const d = tip - y; pts.push(bend(y) + Math.sin(y * 17) * u * off * clamp(d / 0.3), Y(y)); }
      shoot(g, pts, (i) => u * thick * (0.2 + 0.8 * Math.pow(clamp((tip - a) * (1 - i / n) / 0.9), 0.7)) * (0.35 + 0.65 * smooth(tip / 0.3)) * (1 + 0.05 * Math.sin((a + (tip - a) * (i / n)) * 60)), tone);
    };
    strand(0.02, 0.0088, 0.42, ["rgb(46,52,30)", "rgb(98,104,62)", "rgb(158,162,112)"]);
    strand(-0.004, 0.0165, 0, ["rgb(50,54,32)", "rgb(112,114,70)", "rgb(176,176,128)"]);
  }

  /* усики: тонкие, закручиваются мягкой спиралью и ищут опору */
  const tendril = (x: number, y: number, R: number, side: number, k: number, sw: number) => {
    if (k <= 0.02 || R < 2) return; const pts: number[] = []; const m = 30;
    for (let i = 0; i <= m * k; i++) { const e = i / m; const an = -0.5 + e * 9.4; const r = R * 0.34 * Math.pow(1 - e, 1.15) + R * 0.03; const go = smooth(e / 0.42); pts.push(x + side * (R * go + Math.cos(an) * r * go * 0.9 + sw * e), y - R * 0.55 * go + Math.sin(an) * r * go); }
    shoot(g, pts, (i, n) => Math.max(1, u * 0.0034 * (1 - 0.62 * (i / n))), ["rgb(74,86,42)", "rgb(142,156,86)", "rgb(196,204,144)"]);
  };

  /* листья, бутоны, цветы, плоды */
  const bloom = (y: number, from: number) => smooth((q - from - (y * 7 % 1) * 0.35) / 0.7);
  const F = leafage().filter((f) => tip - f.y > 0 && f.y >= low); const base = u * 0.082;
  const leaf = (f: Leaf, i: number) => {
    const d = tip - f.y; const k = smooth(d / 0.24); if (k <= 0.01) return; const x = bend(f.y), y = Y(f.y); const L = base * f.size * (0.12 + 0.88 * k);
    const sw = Math.sin(t * 0.62 + i * 1.3) * 0.045 + Math.sin(t * 0.27 + i) * 0.03; const a = -Math.PI / 2 + f.side * (0.42 + (0.78 + f.tilt * 0.55) * k) + sw; const px = x + Math.cos(a - f.side * 0.3) * L * 0.2, py = y + Math.sin(a - f.side * 0.3) * L * 0.2;
    if (L > 8) shoot(g, [x, y, (x + px) / 2 - f.side * L * 0.012, (y + py) / 2 - L * 0.02, px, py], () => Math.max(1, L * 0.042), ["rgb(62,70,38)", "rgb(122,130,78)", "rgb(178,182,126)"]);
    const open = (0.22 + 0.78 * k) * (0.86 + 0.14 * Math.sin(f.twin * 9 + t * 0.4)) * f.side; const fresh = 1 - smooth((d - 0.16) / 0.3); const at = a + f.side * 0.16 * k;
    if (fresh < 1) sprig(g, LEAVES[Math.floor(f.tone * 2.99)], px, py, L, at, 1, open); if (fresh > 0.01) sprig(g, "young", px, py, L * 0.92, at, fresh, open);
  };
  F.forEach((f) => { if (f.twin < 0.45) leaf(f, Math.round(f.y * 1000)); });
  F.forEach((f) => { if (f.twin >= 0.45) leaf(f, Math.round(f.y * 1000)); });
  F.forEach((f) => {
    const d = tip - f.y; const x = bend(f.y), y = Y(f.y); const id = Math.round(f.y * 1000), i = id;
    if (id % 7 === 2) tendril(x, y, u * 0.045 * f.size, -f.side, smooth((d - 0.05) / 0.4), Math.sin(t * 0.5 + i) * u * 0.002);
    if (id % (wide ? 4 : 2) === 1 && q > 6.7) {   // бутон раскрывается на ступени бхавы
      const b = bloom(f.y, 6.75) * clamp(d / 0.14); if (b > 0.01) {
        const sw = Math.sin(t * 0.5 + i) * 0.04; const go = smooth(b / 0.6), fx = x - f.side * u * 0.04 * go, fy = y - u * 0.02 * go; shoot(g, [x, y, x - f.side * u * 0.022 * go, y - u * 0.004 * go, fx, fy], () => Math.max(1, u * 0.003 * b), ["rgb(74,86,42)", "rgb(142,156,86)", "rgb(196,204,144)"], b);
        const wake = smooth((b - 0.35) / 0.65); const S = u * 0.072 * f.size;
        if (wake < 1) sprig(g, "bud", x - f.side * u * 0.024 * go, y - u * 0.006 * go, S * 0.62 * (0.4 + 0.6 * smooth(b / 0.4)), -Math.PI / 2 - f.side * 0.95 + sw, smooth(b / 0.22) * (1 - smooth((wake - 0.45) / 0.55)), 1);
        if (wake > 0) plant(g, "flower", fx, fy, S * (0.35 + 0.65 * wake), smooth(wake / 0.5), f.twin * 6 + sw + (1 - wake) * -0.7, 0.8 + 0.16 * f.tone);
        sprig(g, "bud", x - f.side * u * 0.008, y - u * 0.012, S * 0.36 * smooth(b / 0.7), -Math.PI / 2 - f.side * 0.35 + sw, b, 0.9);
      }
    }
    if ((wide ? id % 7 < 2 : id % 3 === 0) && q > 7.8) {   // плод премы: чем дальше ступень, тем он спелее
      const b = bloom(f.y, 7.8) * clamp(d / 0.12); if (b > 0.01) {
        const ripe = smooth((q - 8.4) / 5); const S = u * (0.036 + 0.02 * ripe) * b, fx = x + f.side * u * 0.045 + Math.sin(t * 0.7 + i) * u * 0.002, fy = y + u * 0.042;
        g.globalCompositeOperation = "lighter"; spark(g, fx, fy, S * (1 + 0.7 * ripe), b * (0.14 + 0.24 * ripe) * (1 - flood)); g.globalCompositeOperation = "source-over";
        shoot(g, [x, y, (x + fx) / 2 + f.side * u * 0.008, y - u * 0.004, fx, fy - S * 0.36], () => Math.max(1, u * 0.0032 * b), ["rgb(70,66,36)", "rgb(132,124,72)", "rgb(186,178,126)"], b);
        plant(g, "fruit", fx, fy, S, b, Math.sin(t * 0.7 + i) * 0.05); sprig(g, "young", fx, fy - S * 0.36, S * 0.62, -0.35 * f.side + (f.side > 0 ? 0.6 : Math.PI - 0.6), b, 0.8 * f.side);
        const fl = (t * 0.16 + f.twin) % 1; if (ripe > 0.12) { g.globalCompositeOperation = "lighter"; spark(g, fx, fy + S * 0.4 + fl * u * 0.14, u * 0.006, ripe * Math.sin(fl * Math.PI) * (1 - flood)); g.globalCompositeOperation = "source-over"; }   // сок плода
      }
    }
  });
  /* верхушка: два сложенных молодых листа и усик тянутся к свету */
  if (tip > 0.012) { const x = bend(tip), S = u * 0.05 * (0.35 + 0.65 * smooth(tip / 0.25)); const sw = Math.sin(t * 0.7) * 0.05; tendril(x, top, S * 0.7, 1, smooth((tip - 0.2) / 0.3), 0); sprig(g, "young", x, top + 1, S, -Math.PI / 2 - 0.42 + sw, 1, -0.62); sprig(g, "young", x, top + 1, S * 0.86, -Math.PI / 2 + 0.36 + sw, 1, 0.56); }
  ring(true);

  /* семя, вода слушания и повторения */
  const sy = Y(0); g.globalCompositeOperation = "lighter";
  if (sy < h + 40) {
    const beat = 1 + 0.07 * Math.pow(Math.max(0, Math.sin(t * 3.1)), 6); const s = u * 0.012 * (wide ? 2.1 - 0.8 * smooth(q / 1.6) : 4 - 2.5 * smooth((q - 0.8) / 1.8)) * beat;   // сцена открывается крупным живым семенем
    spark(g, ox, sy, s * 5.5, 0.9 - 0.6 * smooth((q - 3) / 3)); g.globalCompositeOperation = "source-over";
    const a = 1 - 0.85 * smooth((tip - 0.03) / 0.25), rx = s * 0.72; g.save(); g.translate(ox, sy); g.rotate(0.3); g.globalAlpha = a;
    const f = g.createRadialGradient(-rx * 0.34, -s * 0.38, s * 0.06, 0, 0, s * 1.08); f.addColorStop(0, "rgb(255,250,232)"); f.addColorStop(0.3, "rgb(247,222,160)"); f.addColorStop(0.68, "rgb(203,154,82)"); f.addColorStop(1, "rgb(116,76,34)");
    g.fillStyle = f; g.beginPath(); g.moveTo(0, -s * 1.04); g.bezierCurveTo(rx * 0.86, -s * 0.94, rx * 1.16, s * 0.2, rx * 0.8, s * 0.7); g.bezierCurveTo(rx * 0.5, s * 1.08, -rx * 0.5, s * 1.08, -rx * 0.8, s * 0.7); g.bezierCurveTo(-rx * 1.16, s * 0.2, -rx * 0.86, -s * 0.94, 0, -s * 1.04); g.fill();
    if (s > 12) { g.lineCap = "round"; for (const k of [-0.62, -0.3, 0.04, 0.38, 0.7]) { g.globalAlpha = a * 0.2; g.strokeStyle = "rgb(112,70,28)"; g.lineWidth = Math.max(0.6, s * 0.022); g.beginPath(); g.moveTo(rx * k * 0.3, -s * 0.9); g.bezierCurveTo(rx * k * 1.1, -s * 0.4, rx * k * 1.2, s * 0.3, rx * k * 0.6, s * 0.86); g.stroke(); } g.lineCap = "butt"; }
    g.restore(); g.globalCompositeOperation = "lighter";
  }
  const rain = smooth((q - 1.7) / 0.5) * (1 - smooth((q - 5.4) / 1)) * (q > 3 ? 0.55 : 1);
  if (rain > 0.01) for (let i = 0; i < 26; i++) { const f = (t * (0.24 + (i % 5) * 0.03) + i * 0.137) % 1; const x = ox + Math.sin(i * 12.9) * u * 0.1 * (1 - f * 0.75); spark(g, x, sy - u * 0.42 * (1 - f), u * 0.0075, rain * Math.sin(f * Math.PI)); }

  /* внизу лиана тает под словами */
  g.globalAlpha = 1;
  if (!wide && q > 2.2) { g.globalCompositeOperation = "destination-out"; g.globalAlpha = smooth((q - 2.2) / 0.6); const f = g.createLinearGradient(0, h * (EARTH + 0.005), 0, h * (EARTH + 0.05)); f.addColorStop(0, "rgba(0,0,0,0)"); f.addColorStop(1, "rgba(0,0,0,1)"); g.fillStyle = f; g.fillRect(0, h * (EARTH + 0.005), w, h); g.globalAlpha = 1; }
  if (flood > 0) { g.globalCompositeOperation = "destination-out"; g.globalAlpha = smooth((flood - 0.35) / 0.65); g.fillStyle = "rgb(0,0,0)"; g.fillRect(0, 0, w, h); g.globalAlpha = 1; }   // у махабхавы лиана уходит, остаются образ и слово

  /* сияние: искра у семени, лучи на ступени бхавы, у махабхавы — тихий отсвет за образом */
  g.globalCompositeOperation = "destination-over"; const cx = tip > 0.2 ? bend(tip) * (1 - flood) + (w < 735 ? w * 0.36 : w / 2) * flood : ox; const cy = top + (h * (w < 735 ? 0.24 : 0.32) - top) * flood;   // у махабхавы фон тот же чёрный, а за образом остаётся тихий золотой отсвет
  const rays = smooth((q - 6.8) / 0.9) * (1 - flood);
  const far = Math.max(w, h); const R = far * (0.24 + 0.18 * smooth(q / 9) + 0.12 * smooth((q - 8) / 6)); const a = (0.62 + 0.23 * smooth(q / 9)) * (1 - 0.68 * flood);
  if (rays > 0.01) for (const dir of [1, -0.6]) { const s = rayfan(); const r = R * 0.95; g.save(); g.translate(cx, cy); g.rotate(t * 0.03 * dir + dir); g.globalAlpha = rays * (0.5 + 0.12 * Math.sin(t * 0.8 + dir * 2)); g.drawImage(s, -r, -r, r * 2, r * 2); g.restore(); }
  g.globalAlpha = 1; const f = g.createRadialGradient(cx, cy, 0, cx, cy, R); const al = (k: number) => (k * a).toFixed(3);
  f.addColorStop(0, `rgba(255,214,122,${al(0.62)})`); f.addColorStop(0.16, `rgba(244,190,84,${al(0.36)})`); f.addColorStop(0.4, `rgba(190,132,34,${al(0.13)})`); f.addColorStop(1, "rgba(120,80,14,0)");
  g.fillStyle = f; g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = "source-over";
};

/** «Мадхья 19.151» — полностью: писание не сокращается (слово владельца 28.12.2026: «Что за Мадхья? Это стандарт?»). */
const where = (at: string) => { const [, c, v] = /(\d+)\.(\d+)/.exec(at) ?? ["", "", ""]; return phrase("Madhya-līlā {0}.{1}", "Мадхья-лила\u00a0· глава\u00a0{0}\u00a0· стих\u00a0{1}", c, v); };

const CREEPER = creeper(SPAN);

/** Сцена пути. source и lit — те же, что у остальных цитат страницы. */
/** Все ступени стоят и на главной, и на странице части: ни одну нельзя убирать ни до премы, ни после неё (слово владельца 29.12.2026: «те уровни, которые после премы. Их нужно оставить»). */
export function BhaktiPath({ source, lit }: { source: (sign: string) => ReactNode; lit: (text: string, key?: string) => ReactNode }) {
  const stages = tr(STAGES), [open, setOpen] = useState(-1);
  const verse = { ...SCRIPTURE_VOICE, hyphens: "manual" as const, WebkitHyphens: "manual" as const };
  useEffect(() => {   // стих на весь экран закрывается сам, как только человек листает дальше
    if (open < 0) return; const shut = () => setOpen(-1), key = (e: KeyboardEvent) => { if (e.key === "Escape") shut(); };
    document.addEventListener("scroll", shut, { capture: true, passive: true }); document.addEventListener("keydown", key); return () => { document.removeEventListener("scroll", shut, { capture: true }); document.removeEventListener("keydown", key); };
  }, [open]);
  const vine = (x: Stage) => <><span style={verse}>{typo(x.vine)}</span><small><span>{phrase("Śrī Caitanya-caritāmṛta", "Шри Чайтанья Чаритамрита")}</span><span>{where(x.at)}</span></small></>;
  const words = (x: Stage) => <>
    <blockquote style={verse}>{x.signs ? typo(x.text) : lit(typo(x.text), hotIn(typo(x.text), x.key))}</blockquote>
    {x.signs && <ul style={verse}>{x.signs.map((y, j) => <li key={y} style={{ "--i": j } as Record<string, number>}>{typo(y)}{j < x.signs!.length - 1 ? ", " : ""}</li>)}</ul>}
  </>;
  const cut = (x: Stage) => { if (x.brief) return x.brief; const k = x.key; if (!k) return ""; const [a, b] = english() ? ["“", "”"] : ["«", "»"]; const at = x.text.indexOf(k), end = x.text.slice(at + k.length); return a + (at <= 1 ? "" : "…") + k + (/^[.”»]/.test(end) ? "" : "…") + b; };
  return (
    <Pin len={LEN} steps={N} className="mds-way" stops={STOPS} label={t("Путь")} chapter={t("Путь")}>
      {/* В упрощённом движении 2D-рисунок даёт статичную взрослую лиану; shader на последнем шаге гаснет. */}
      <Canvas draw={drawPath} shade={calm() ? undefined : CREEPER} className="mds-canvas-full" />
      <div className="mds-steps mds-way-vine">{stages.map((x, k) => <p key={k} {...step(k)}>{k < LIGHT && vine(x)}</p>)}</div>
      <ol className="mds-steps mds-way-say">{stages.map((x, k) => {
        const s = step(k), sun = k >= LIGHT;
        return (
          <li key={k} {...s} className={s.className + (sun ? " sun" : "")}>
            {x.img && <img className="mds-way-pic" src={x.img} alt={x.alt} width={x.ar?.[0]} height={x.ar?.[1]} loading="lazy" decoding="async" />}
            <b style={verse}>{x.name}</b>
            <strong>{typo(x.ru)}</strong>
            {words(x)}
            {!sun && <blockquote className="brief" style={verse}>{typo(cut(x))}</blockquote>}
            {source(x.sign)}
            {!sun && <button type="button" className="mds-way-plus" aria-label={t("Весь стих") + ": " + x.name} onClick={() => setOpen(k)} />}
          </li>
        );
      })}</ol>
      {open >= 0 && <div className="mds-way-full" role="dialog" aria-label={stages[open].name} onClick={() => setOpen(-1)}>
        <div><p className="mds-way-full-vine">{vine(stages[open])}</p><b style={verse}>{stages[open].name}</b><strong>{typo(stages[open].ru)}</strong>{words(stages[open])}{source(stages[open].sign)}</div>
        <button type="button" aria-label={t("Закрыть")} />
      </div>}
      <div className="mds-way-line" aria-hidden>{stages.map((_, k) => <i key={k} style={{ "--i": k } as Record<string, number>} />)}</div>
    </Pin>
  );
}
