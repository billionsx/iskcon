/**
 * Блоки страницы Шрилы Гаура Кишоры даса Бабаджи Махараджа. Все собраны из общих частей (parts.ts), своей вёрстки нет.
 * Снимки подлинные: лица не раскрашены, не дорисованы и не оживлены.
 */
import type { Words } from "../heads";
import { by, nums, quoted, set, sung, verse, w, type Block, type Ctx } from "../kit";
import { near } from "../../langs";
import { door, rows, type Row } from "./babajis";
import { cards, lines, loud, part, pill, said, small } from "./parts";

interface Song { id: string; label: Words; text: Words; work?: string; bn?: string; cite?: string }
const names = (o: Record<string, unknown> | undefined, k: string) => (o?.[k] ?? []) as Words[];
/** Песня целиком стоит на своей странице в библиотеке трудов ачарьев. */
const WHOLE: Words = { en: "Read the whole song", ru: "Читать песню целиком", hi: "पूरा भजन पढ़ें", bn: "সম্পূর্ণ গানটি পড়ুন" };
const page = (c: Parameters<Block>[0], id: string) => near(c.lang, `/acharya-books/works/${id}`);

const list = (c: Ctx, rs: Row[]) => lines(rs.map((r) => ({ label: w(c, r.label), text: w(c, r.text) })));
const song = (c: Ctx, bn: string | undefined) => (bn ? sung(c, bn) : "");

export const blocks: Record<string, Block> = {
  "gk-way": (c, s) => part(c, s, { body: list(c, rows(s.own)) }),
  /** Песня: первая строка, места зова и слова о ней. */
  "gk-song": (c, s) => { const [first, last] = s.cites!; return part(c, s, { body: `${song(c, (s.own?.bn as string[])[0])}${loud(c, first)}${pill(page(c, String(s.own?.work)), w(c, WHOLE))}${small(names(s.own, "places").map((x) => w(c, x)).join(", "))}${said(c, last)}` }); },
  "gk-hours": (c, s) => part(c, s, { body: nums([{ n: w(c, s.own?.from as Words), text: "" }, { n: w(c, s.own?.to as Words), text: "" }]) }),
  /** Три дня: три ответа гуру. */
  "gk-days": (c, s) => part(c, s, { lead: "", body: `${cards(names(s.own, "days").map((d, i) => ({ label: w(c, d), text: `<p>${quoted(c, s.cites![i])}</p>` })))}${small(w(c, s.text))}${pill(door(String(s.own?.slug), c.lang), set((s.own?.link as Words)[c.lang], c.lang))}${by(c, s.cites![0])}${said(c, s.cites![3])}` }),
  "gk-river": (c, s) => part(c, s, { title: s.clock ?? "", body: s.cites!.map((k) => said(c, k)).join("") }),
  "gk-gave": (c, s) => part(c, s, { body: `${list(c, rows(s.own))}${said(c, s.cite!)}` }),
  "gk-palace": (c, s) => part(c, s, { body: said(c, s.cite!) }),
  "gk-feast": (c, s) => part(c, s, { title: "", body: loud(c, s.cite!) }),
  "gk-trees": (c, s) => part(c, s, { title: "", kick: undefined, body: s.cites!.map((k) => said(c, k)).join("") }),
  "gk-melon": (c, s) => part(c, s, { kick: s.chapter, body: `${said(c, s.cite!)}${lines([{ label: w(c, s.date), text: w(c, s.note) }])}` }),
  "gk-one": (c, s) => part(c, s, { title: "", body: `${loud(c, s.cites![0])}${said(c, s.cites![1])}` }),
  /** Всё, что от него дошло: песни и слова, у каждого свой адрес и сказано, откуда оно. */
  "gk-words": (c, s) => part(c, s, { body: `${lines(((s.own?.songs ?? []) as Song[]).map((x) => ({ id: x.id, label: w(c, x.label), text: `<p>${w(c, x.text)}</p>${x.work ? `<p class="pl-ref"><a href="${page(c, x.work)}">${w(c, WHOLE)}</a></p>` : `${song(c, x.bn)}${x.cite ? verse(c, x.cite) : ""}`}` })))}${s.cites!.length ? cards(s.cites!.map((k) => ({ id: `word-${k}`, text: verse(c, k) }))) : ""}` }),
  /** Уход и самадхи. */
  "gk-close": (c, s) => part(c, s, { body: s.cites!.map((k) => said(c, k)).join("") }),
};
