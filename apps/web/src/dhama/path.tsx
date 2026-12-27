/**
 * Путь: лиана бхакти растёт из семени к сиянию премы, и у каждой ступени видны её признаки.
 *
 * Слово владельца 28.12.2026: «Путь нужно совместить — это сияние и лиану бхакти со всеми признаками
 * каждого этапа». Лиана взята из наставлений Гауранги Махапрабху Шриле Рупе Госвами (ЧЧ Мадхья 19.151–164),
 * ступени и признаки — из наставлений Шриле Санатане Госвами (ЧЧ Мадхья 23) и комментариев к ним.
 * Цитаты дословны; их сверяет с библиотекой tools/dhama/path_check.py.
 */
import type { ReactNode } from "react";
import { Canvas, Pin, clamp, glow, smooth, step, type Draw } from "./stage";
import { typo } from "./canon";
import { SCRIPTURE_VOICE } from "../ui/voice";

interface Stage { name: string; ru: string; text: string; key?: string; signs?: string[]; sign: string; vine: string; at: string }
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
    text: "«…в поведении человека проявляются следующие девять признаков:", signs: ["всепрощение", "нежелание попусту тратить время", "отрешенность от мира", "отсутствие гордыни", "надежда", "устремленность", "вкус к повторению святого имени Господа", "привязанность к описанию трансцендентных качеств Господа", "влечение к тем местам, где пребывает Господь»"], sign: M + "23, стихи 5 и 18–19" },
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
  { name: "mahābhāva", ru: "высшее проявление экстатической любви", vine: "", at: "",
    text: "«Проявлять махабхаву способна только Радхарани, однако позднее, когда явился Шри Кришна Чайтанья, чтобы Самому испытать любовь, переживаемую Радхарани, Он тоже проявил все признаки махабхавы».", sign: "«Нектар преданности», глава 28" },
  { name: "mahābhāva", ru: "признаки, которые явил Гауранга Махапрабху", vine: "", at: "",
    text: "«Он цепенел, Его бросало в дрожь, Он покрывался испариной, бледнел, проливал потоки слез, и голос Его прерывался. Все Его существование было пронизано духовным счастьем».", sign: M + "2, стих 72" },
];
const N = STAGES.length, SPAN = N + 0.8, LIGHT = N - 2;   // LIGHT — ступень, с которой экран залит сиянием

/* ── лиана ── */
const seeded = (s: number) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
const TAU = Math.PI * 2;
/** Высота верхушки на каждой ступени, в экранах. */
const TIP = [0, 0, 0.03, 0.24, 0.56, 1.05, 1.8, 2.75, 3.45, 3.95, 4.12, 4.28, 4.42, 4.55, 4.68, 4.8, 4.86, 4.9];
const reach = (q: number) => { const i = Math.min(TIP.length - 2, Math.floor(q)); return TIP[i] + (TIP[i + 1] - TIP[i]) * clamp(q - i); };
interface Leaf { y: number; side: number; size: number; tilt: number; tone: number; twin: number }
let foliage: Leaf[] | null = null;
function leafage() {
  if (foliage) return foliage;
  const rnd = seeded(163); foliage = [];
  for (let y = 0.05, i = 0; y < 5; y += 0.025 + rnd() * 0.012, i++) foliage.push({ y, side: i % 2 ? 1 : -1, size: 0.7 + rnd() * 0.55, tilt: rnd() - 0.5, tone: rnd(), twin: rnd() });
  return foliage;
}
const spark = (g: CanvasRenderingContext2D, x: number, y: number, r: number, a: number) => { if (a <= 0.01 || r <= 0) return; g.globalAlpha = a > 1 ? 1 : a; g.drawImage(glow(), x - r, y - r, r * 2, r * 2); };
const mix = (a: number[], b: number[], k: number) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(",")})`;

const drawPath: Draw = (g, w, h, p, t) => {
  g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, w, h);
  const still = t === 0 && p === 1; const q = still ? 9.4 : p * SPAN; const wide = w >= 900;
  const flood = still ? 0 : smooth((q - LIGHT + 0.8) / 0.8); const tip = reach(q);
  const u = Math.min(h, w * 1.9); const ox = wide ? w * 0.27 : w / 2; const signs = wide ? 0 : smooth((q - 6.7) / 0.5) * (1 - smooth((q - 7.9) / 0.5));   // девять признаков бхавы занимают пол-экрана: лиана уступает им место
  const top = h * (wide ? 0.3 : 0.27 - 0.045 * signs) + (wide ? h * 0.2 : h * 0.09) * (1 - smooth((q - 2) / 2.2));
  const foot = wide ? h * 1.1 : h * (0.66 - 0.2 * signs);   // ниже — слова
  const A = Math.min(u * 0.1, w * 0.2); const Y = (y: number) => top + (tip - y) * u;
  const bend = (y: number) => { const k = clamp(y / 0.35); return ox + A * k * (0.62 * Math.sin(y * 6.2) + 0.5 * Math.sin(y * 2.7 + 0.8)) + Math.sin(t * 0.45 + y * 3) * u * 0.004; };
  const low = Math.max(0, tip - (foot - top) / u - 0.1);

  /* вселенная за лианой: звёзды, её оболочки и река Вираджа проходят вниз, когда лиана их минует */
  const space = smooth((q - 4.2) / 1.2) * (1 - smooth((q - 6.9) / 0.8));
  if (space > 0.01) {
    const rnd = seeded(31); g.fillStyle = "rgb(214,222,255)";
    for (let i = 0; i < 130; i++) { const x = rnd() * w, d = 0.15 + rnd() * 0.5; const y = (rnd() * h * 1.2 + tip * u * d) % (h * 1.2) - h * 0.1; g.globalAlpha = space * (0.2 + 0.6 * rnd()) * (0.7 + 0.3 * Math.sin(t * 1.4 + i)); const s = 0.8 + rnd() * 1.4; g.fillRect(x, y, s, s); }
  }
  if (q > 5.4 && q < 7.6) {
    const R = Math.max(w, h) * 1.25; g.lineWidth = 1.2;
    for (let i = 0; i < 7; i++) { const y = Y(2.06 + i * 0.05); if (y < -30 || y > h + 30) continue; g.globalAlpha = (0.5 - i * 0.05) * (1 - smooth((q - 7) / 0.5)); g.strokeStyle = "rgb(168,150,112)"; g.beginPath(); g.arc(ox, y + R, R, -Math.PI / 2 - 0.62, -Math.PI / 2 + 0.62); g.stroke(); }
    const yv = Y(2.62); const small = w < 700; const cols = small ? 60 : 130;
    for (let r = 0; r < 9; r++) for (let c = 0; c < cols; c++) {
      const x = ((c + (r % 2) * 0.5) / cols) * w; const y = yv + r * h * 0.011 + Math.sin(c * 0.42 + r * 0.9 - t * 1.6) * h * 0.006; if (y < -4 || y > h + 4) continue;
      const k = 0.5 + 0.5 * Math.sin(c * 0.8 - r * 1.3 + t * 1.9); g.globalAlpha = (0.24 + 0.6 * k) * Math.sin(((r + 0.7) / 9.4) * Math.PI); g.fillStyle = "rgb(132,176,255)"; const s = 1.2 + 1.3 * k; g.fillRect(x, y, s, s);
    }
  }

  /* сорняки: поднимаются рядом с ростком и на ступени очищения исчезают */
  const weed = smooth((q - 1.9) / 0.7) * (1 - smooth((q - 3.5) / 0.45)); const fall = smooth((q - 3.4) / 0.5);
  if (weed > 0.01) {
    const rnd = seeded(9); g.lineCap = "round"; g.strokeStyle = "rgb(128,92,104)"; g.fillStyle = "rgb(112,80,96)";
    for (let i = 0; i < 9; i++) {
      const side = i % 2 ? 1 : -1; const x0 = ox + side * u * (0.035 + 0.02 * i + rnd() * 0.015); const len = u * (0.08 + rnd() * 0.1) * smooth((q - 1.9) / 0.9); const lean = side * (0.2 + rnd() * 0.5) + fall * side * 1.1; const y0 = Y(0) + fall * u * 0.05;
      g.globalAlpha = weed * 0.85; g.lineWidth = Math.max(1.1, u * 0.0032); g.beginPath(); g.moveTo(x0, y0);
      const x1 = x0 + Math.sin(lean) * len, y1 = y0 - Math.cos(lean) * len; g.quadraticCurveTo(x0 - side * len * 0.2, y0 - len * 0.5, x1, y1); g.stroke();
      for (let j = 1; j < 4; j++) { const k = j / 4; const lx = x0 + (x1 - x0) * k, ly = y0 + (y1 - y0) * k; const s = len * 0.11; g.beginPath(); g.moveTo(lx, ly); g.lineTo(lx + (j % 2 ? s : -s) * 1.7, ly - s * 0.9); g.lineTo(lx + (j % 2 ? s : -s) * 0.4, ly - s * 1.2); g.fill(); }
    }
  }

  /* изгородь: задняя дуга, затем лиана, затем передняя */
  const guard = smooth((q - 3.85) / 0.7) * (1 - smooth((q - 5.5) / 0.7));
  const ring = (front: boolean) => {
    if (guard <= 0.01) return; const rx = Math.min(w * 0.36, u * 0.21), ry = rx * 0.26;
    for (let lvl = 0; lvl < 3; lvl++) {
      const cy = Y(0.3 + lvl * 0.075); g.globalAlpha = guard * (front ? 0.95 : 0.42); g.strokeStyle = "rgb(226,186,96)"; g.lineWidth = Math.max(1.2, u * 0.003);
      const sweep = Math.PI * smooth((q - 3.85) / 0.9); g.beginPath(); g.ellipse(ox, cy, rx, ry, 0, front ? 0 : Math.PI, (front ? 0 : Math.PI) + sweep); g.stroke();
    }
    for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; if ((Math.sin(a) >= 0) !== front) continue; const x = ox + Math.cos(a) * rx, y = Y(0.25) + Math.sin(a) * ry; g.globalAlpha = guard * (front ? 0.95 : 0.42); g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - u * 0.24 * guard); g.stroke(); if (front) spark(g, x, y - u * 0.24 * guard, u * 0.012, guard * 0.8); }
  };
  ring(false);

  /* стебли: главный и второй, что обвивает его */
  if (tip > 0.004) {
    const N1 = 90; const wood = mix([104, 128, 58], [112, 74, 14], flood), vine = mix([158, 178, 84], [140, 96, 24], flood);
    const strand = (off: number, thick: number, from: number, color: string) => {
      g.strokeStyle = color; g.lineCap = "round"; const a = Math.max(low, from); if (tip <= a) return; let px = 0, py = 0;
      for (let i = 0; i <= N1; i++) { const y = a + (tip - a) * (i / N1); const d = tip - y; const x = bend(y) + Math.sin(y * 21) * u * off * clamp(d / 0.25); const sy = Y(y); if (i) { g.lineWidth = Math.max(0.9, u * thick * (0.18 + 0.82 * clamp(d / 0.7))); g.beginPath(); g.moveTo(px, py); g.lineTo(x, sy); g.stroke(); } px = x; py = sy; }
    };
    g.globalAlpha = 1; strand(0.017, 0.0065, 0.5, wood); strand(-0.004, 0.0115, 0, vine);
    // завиток на самой верхушке тянется к свету
    const hx = bend(tip), c = u * 0.026 * clamp(tip / 0.2); g.strokeStyle = vine; g.lineWidth = Math.max(1, u * 0.0028); g.beginPath(); for (let i = 0; i <= 26; i++) { const a = i / 26; const r = c * (1 - a * 0.82); const x = hx + Math.sin(a * 7.4) * r, y = top - a * c * 1.5 + (Math.cos(a * 7.4) - 1) * r * 0.5; if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke();
  }

  /* листья, цветы, плоды */
  const bloom = (y: number, from: number) => smooth((q - from - (y * 7 % 1) * 0.35) / 0.7);
  leafage().forEach((f, i) => {
    const d = tip - f.y; if (d <= 0 || f.y < low) return; const k = smooth(d / 0.26); const x = bend(f.y), y = Y(f.y);
    const L = u * 0.046 * f.size * k; const a = -Math.PI / 2 + f.side * (1.02 + f.tilt * 0.5) + Math.sin(t * 0.8 + i) * 0.05; const cx = Math.cos(a), sy = Math.sin(a);
    const near = 1 - clamp(d / 0.8); g.globalAlpha = 1;
    g.fillStyle = mix([[38, 92, 44], [58, 120, 52], [86, 142, 58]][Math.floor(f.tone * 2.99)].map((v, j) => v + near * [54, 40, 14][j]), [168, 122, 36], flood * 0.85);
    const bx = x + cx * L * 0.16, by = y + sy * L * 0.16; const ex = bx + cx * L, ey = by + sy * L + L * 0.12; const nx = -sy * L * 0.34, ny = cx * L * 0.34;
    g.beginPath(); g.moveTo(x, y); g.lineTo(bx, by); g.bezierCurveTo(bx + nx * 1.5, by + ny * 1.5, ex - cx * L * 0.35 + nx, ey - sy * L * 0.35 + ny, ex, ey); g.bezierCurveTo(ex - cx * L * 0.35 - nx, ey - sy * L * 0.35 - ny, bx - nx * 1.5, by - ny * 1.5, bx, by); g.fill();
    if (L > 9) { g.strokeStyle = flood > 0.5 ? "rgba(96,62,10,0.5)" : "rgba(214,232,150,0.42)"; g.lineWidth = 0.8; g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + (ex - bx) * 0.86, by + (ey - by) * 0.86); g.stroke(); }
    if (i % 4 === 1 && q > 6.7) {   // бутон раскрывается на ступени бхавы
      const b = bloom(f.y, 6.75) * clamp(d / 0.14); if (b > 0.01) {
        const fx = x - f.side * u * 0.03, fy = y - u * 0.012, r = u * 0.019 * f.size * b; g.strokeStyle = "rgb(120,150,70)"; g.lineWidth = 1; g.globalAlpha = b; g.beginPath(); g.moveTo(x, y); g.lineTo(fx, fy); g.stroke();
        g.fillStyle = mix([255, 246, 224], [255, 252, 240], flood);
        for (let j = 0; j < 5; j++) { const pa = (j / 5) * TAU + f.twin * 2 + Math.sin(t * 0.5 + i) * 0.04; const qx = fx + Math.cos(pa) * r * 0.72, qy = fy + Math.sin(pa) * r * 0.62; g.beginPath(); g.ellipse(qx, qy, r * 0.62, r * 0.36, pa, 0, TAU); g.fill(); }
        g.fillStyle = "rgb(238,186,62)"; g.beginPath(); g.arc(fx, fy, r * 0.24, 0, TAU); g.fill();
      }
    }
    if (i % 5 === 2 && q > 7.8) {   // плод премы: чем дальше ступень, тем он спелее
      const b = bloom(f.y, 7.8) * clamp(d / 0.12); if (b > 0.01) {
        const ripe = smooth((q - 8.4) / 5); const r = u * (0.0125 + 0.006 * ripe) * b, fx = x + f.side * u * 0.038, fy = y + u * 0.024 + Math.sin(t * 0.9 + i) * u * 0.0016;
        g.globalAlpha = b; g.strokeStyle = "rgb(140,150,70)"; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(fx, y - u * 0.006, fx, fy - r); g.stroke();
        g.fillStyle = mix([214, 128, 40], [236, 96, 44], ripe); g.beginPath(); g.arc(fx, fy, r, 0, TAU); g.fill(); g.fillStyle = "rgba(255,232,170,0.75)"; g.beginPath(); g.arc(fx - r * 0.32, fy - r * 0.34, r * 0.3, 0, TAU); g.fill();
        g.globalCompositeOperation = "lighter"; spark(g, fx, fy, r * (2.6 + 1.6 * ripe), b * (0.3 + 0.35 * ripe) * (1 - flood) * (0.85 + 0.15 * Math.sin(t * 1.6 + i)));
        const fl = (t * 0.16 + f.twin) % 1; if (ripe > 0.12) spark(g, fx, fy + r + fl * u * 0.14, u * 0.006, ripe * Math.sin(fl * Math.PI) * (1 - flood));   // сок плода
        g.globalCompositeOperation = "source-over";
      }
    }
  });
  ring(true);

  /* семя, вода слушания и повторения */
  const sy = Y(0); g.globalCompositeOperation = "lighter";
  if (sy < h + 40) {
    const beat = 1 + 0.07 * Math.pow(Math.max(0, Math.sin(t * 3.1)), 6); const s = u * 0.012 * (1 + 0.3 * smooth(q)) * beat; spark(g, ox, sy, s * 5.5, 0.9); g.globalCompositeOperation = "source-over";
    g.globalAlpha = 1; g.fillStyle = "rgb(255,240,196)"; g.beginPath(); g.ellipse(ox, sy, s * 0.72, s, 0.3, 0, TAU); g.fill(); g.globalCompositeOperation = "lighter";
  }
  const rain = smooth((q - 1.7) / 0.5) * (1 - smooth((q - 5.4) / 1)) * (q > 3 ? 0.55 : 1);
  if (rain > 0.01) for (let i = 0; i < 26; i++) { const f = (t * (0.24 + (i % 5) * 0.03) + i * 0.137) % 1; const x = ox + Math.sin(i * 12.9) * u * 0.1 * (1 - f * 0.75); spark(g, x, sy - u * 0.42 * (1 - f), u * 0.0075, rain * Math.sin(f * Math.PI)); }

  /* внизу лиана тает под словами */
  g.globalAlpha = 1;
  if (!wide) { g.globalCompositeOperation = "destination-out"; const f = g.createLinearGradient(0, foot - h * 0.2, 0, foot); f.addColorStop(0, "rgba(0,0,0,0)"); f.addColorStop(1, "rgba(0,0,0,1)"); g.fillStyle = f; g.fillRect(0, foot - h * 0.2, w, h); }
  if (flood > 0) { g.globalCompositeOperation = "destination-out"; g.globalAlpha = smooth((flood - 0.35) / 0.65); g.fillStyle = "rgb(0,0,0)"; g.fillRect(0, 0, w, h); g.globalAlpha = 1; }   // у махабхавы лиана вся становится светом

  /* сияние: искра у семени, лучи на ступени бхавы, а у махабхавы — весь экран */
  g.globalCompositeOperation = "destination-over"; const cx = tip > 0.2 ? bend(tip) * (1 - flood) + (wide ? w * 0.42 : w / 2) * flood : ox; const cy = top + (h * 0.44 - top) * flood;
  const rays = smooth((q - 6.8) / 0.9) * (1 - flood);
  const far = Math.max(w, h); const R = far * (0.1 + 0.32 * smooth(q / 9) + 0.12 * smooth((q - 8) / 6) + 1.5 * flood); const a = 0.4 + 0.45 * smooth(q / 9);
  if (rays > 0.01) { g.fillStyle = "rgb(255,222,140)"; for (let i = 0; i < 18; i++) { const an = (i / 18) * TAU + t * 0.03; const wd = 0.035 + 0.02 * Math.sin(i * 2.4 + t * 0.7); g.globalAlpha = rays * (0.05 + 0.03 * Math.sin(i * 1.9 + t * 0.9)); g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(an - wd) * R * 0.95, cy + Math.sin(an - wd) * R * 0.95); g.lineTo(cx + Math.cos(an + wd) * R * 0.95, cy + Math.sin(an + wd) * R * 0.95); g.fill(); } }
  g.globalAlpha = 1; const f = g.createRadialGradient(cx, cy, 0, cx, cy, R); const al = (k: number) => (k * (a + (1 - a) * flood)).toFixed(3);
  f.addColorStop(0, `rgba(255,${Math.round(214 + 36 * flood)},${Math.round(122 + 108 * flood)},${al(0.62 + 0.38 * flood)})`); f.addColorStop(0.16, `rgba(244,190,84,${al(0.36 + 0.64 * flood)})`.replace("244,190,84", flood > 0.02 ? `${Math.round(244 + 11 * flood)},${Math.round(190 + 44 * flood)},${Math.round(84 + 92 * flood)}` : "244,190,84"));
  f.addColorStop(0.4, `rgba(${Math.round(190 + 54 * flood)},${Math.round(132 + 72 * flood)},${Math.round(34 + 66 * flood)},${al(0.13 + 0.87 * flood)})`); f.addColorStop(1, `rgba(${Math.round(120 + 90 * flood)},${Math.round(80 + 70 * flood)},${Math.round(14 + 30 * flood)},${al(flood)})`);
  g.fillStyle = f; g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = "source-over";
};

/** Сцена пути. source и lit — те же, что у остальных цитат страницы. */
export function BhaktiPath({ source, lit }: { source: (sign: string) => ReactNode; lit: (text: string, key?: string) => ReactNode }) {
  const verse = { ...SCRIPTURE_VOICE, hyphens: "manual" as const, WebkitHyphens: "manual" as const };
  return (
    <Pin len={2 + N * 0.62} steps={N} className="mds-way" label="Путь" chapter="Путь">
      <Canvas draw={drawPath} className="mds-canvas-full" />
      <div className="mds-steps mds-way-vine">{STAGES.map((x, k) => <p key={k} {...step(k)}>{k < LIGHT && <><span style={verse}>{typo(x.vine)}</span><small>{x.at}</small></>}</p>)}</div>
      <ol className="mds-steps mds-way-say">{STAGES.map((x, k) => {
        const s = step(k);
        return (
          <li key={k} {...s} className={s.className + (k >= LIGHT ? " sun" : "")}>
            <b style={verse}>{x.name}</b>
            <strong>{typo(x.ru)}</strong>
            <blockquote style={verse}>{x.signs ? typo(x.text) : lit(typo(x.text), x.key && typo(x.key))}</blockquote>
            {x.signs && <ul style={verse}>{x.signs.map((y, j) => <li key={y} style={{ "--i": j } as Record<string, number>}>{typo(y)}{j < x.signs!.length - 1 ? ", " : ""}</li>)}</ul>}
            {source(x.sign)}
          </li>
        );
      })}</ol>
      <div className="mds-way-line" aria-hidden>{STAGES.map((_, k) => <i key={k} style={{ "--i": k } as Record<string, number>} />)}</div>
    </Pin>
  );
}
