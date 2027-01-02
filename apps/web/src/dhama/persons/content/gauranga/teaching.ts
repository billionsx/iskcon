/** П7. Представление опирается на текст книги и главу, а не на внешнюю копию. */
import { set, type Block, type Ctx, type Scene } from "../../kit";
import type { Words } from "../../heads";
import { blocks as landing } from "../../blocks/landing";
import { ROUTES } from "../../../../routes";
import { CHRONO } from "../../../pages";
import { at } from "../../../langs";
import { SOULS } from "../../../chrono/data";
import { libBase, libSides } from "../../../../library/server";
import { chapterTail } from "../../../../bookPath";
import ready from "../../../../library/ready.json";
import data from "./teaching.json";

type Pair = { ru: string; en: string };
const pair = (ru: string, en: string) => ({ ru, en }) as Words;
const words = (c: Ctx, s: Pair) => set(c.lang === "ru" ? s.ru : s.en, c.lang);

export function teachingAndDays(cite: (c: Ctx, key: string) => string) {
  const scenes: Scene[] = data.map(row => ({
    id: row.id, two: true, block: "pl-gauranga-" + row.id,
    chapter: row.chapter as Words, title: row.title as Words,
    own: { tab: row.chapter, ...(row.id === "ties" ? {
      line: { me: "gauranga", before: 2, after: SOULS.length }
    } : {}) }
  }));
  scenes.push({
    id: "day", block: "pl-gauranga-day", two: true, chapter: pair("Святой день", "Holy day"),
    title: pair("Явление Гауранги Махапрабху", "The appearance of Gaurāṅga Mahāprabhu"),
    own: {
      tab: pair("День явления", "Appearance day"),
      event: "Gaura Purnima: Appearance of Sri Caitanya Mahaprabhu",
      dayLabel: pair("Маяпур · {y}", "Māyāpur · {y}"),
      facts: [{
        day: true, label: pair("Титхи", "Tithi"),
        text: pair("Вечер полнолуния месяца пхалгуна.", "The full-moon evening of Phālguna."),
        src: pair("«Шри Чайтанья-чаритамрита»\nАди-лила · глава 13 · текст 89",
          "Śrī Caitanya-caritāmṛta\nĀdi-līlā · chapter 13 · text 89"),
        edition: "bbt"
      }]
    }
  });
  const blocks: Record<string, Block> = {};
  blocks["pl-gauranga-day"] = (c, s) => landing["pl-who"](c, s) +
    '<div class="wrap"><p class="pl-links"><a href="' + ROUTES.calendar() + '">' +
    (c.lang === "ru" ? "Календарь" : "Calendar") + '</a></p></div>';
  for (const row of data) {
    blocks["pl-gauranga-" + row.id] = (c, s) => {
      const ru = c.lang === "ru";
      const heading = '<div class="pl-head rise"><p class="pl-kick">' + words(c, row.chapter) +
        '</p><h2>' + words(c, row.title) + '</h2></div>';
      const route = (to: string, label: string) => '<a class="pl-src-go" href="' + to + '">' + label + '</a>';
      const ref = (key: string) => {
        if (key === "dhama") return route(at(c.lang, "ramananda-ray"),
          ru ? "Шрила Рамананда Рай · Беспрецедентная волна" : "Śrīla Rāmānanda Rāya · The unprecedented wave");
        if (key === "tlc27") {
          const label = ru ? "«Учение Шри Чайтаньи» · глава 27" : "Teachings of Lord Caitanya · Chapter 27";
          const lib = ready[ru ? "ru" : "en"] as Record<string, { chapters?: number }>;
          const side = libSides.find(x => x.books.some(b => b.id === "tlc"));
          const book = side?.books.find(b => b.id === "tlc");
          if ((lib.tlc?.chapters ?? 0) < 27 || !side || !book) return label;
          return route([libBase(side, ru ? "ru" : "en"), book.slug, chapterTail(book.id, { number: 27 })].join("/"), label);
        }
        return cite(c, key);
      };
      const labels = row.items.map(x => {
        const to = "to" in x ? x.to : undefined;
        if (to && !/^gauranga-[a-z-]+$/.test(to)) throw Error("П7: неверный переход к событию");
        const name = words(c, x.label), value = words(c, x.text);
        const jump = to ? '<p class="pl-links">' + route("#" + to, ru ? "К событию" : "View event") + '</p>' : "";
        const foot = '<p class="pl-ref">' + ref(x.source) + '</p>' + jump;
        switch (row.id) {
          case "siksastaka":
            return '<li id="siksastaka-' + x.label.en + '"><p class="pl-when">' + name +
              '</p><p class="pl-what">' + value + '</p>' + foot + '</li>';
          case "books":
            return '<li class="pl-io"><h3>' + name + '</h3><p class="pl-ept">' + value + '</p>' + foot + '</li>';
          case "ties":
            return '<li><b>' + name + '</b><p>' + value + '</p>' + foot + '</li>';
          default:
            return '<div><dt>' + name + '</dt><dd><p>' + value + '</p>' + foot + '</dd></div>';
        }
      }).join("");
      if (row.id === "ties") {
        const member = SOULS.find(x => x.id === "gauranga");
        let top: string;
        if (member?.page === c.p.head.slug) {
          // Штатная строка появится, когда хронология получит адрес после приёмки скрытой страницы.
          const ordinary = landing["pl-ties"](c, { ...s, own: { ...s.own, items: [] } });
          const start = ordinary.indexOf('<div class="pl-row pl-people"');
          if (start < 0) throw Error("П7: изменился общий блок связей");
          top = ordinary.slice(0, start);
        } else {
          top = '<div class="wrap">' + heading + '<p class="pl-links">' + route(at(c.lang, CHRONO),
            ru ? "Хронология Парампары" : "Chronology of the paramparā") + '</p></div>';
        }
        return top + '<div class="pl-row pl-people" tabindex="0" role="region" aria-label="' +
          words(c, row.chapter) + '"><ol>' + labels + '</ol></div>';
      }
      const body = row.id === "siksastaka" ? '<ol class="pl-wave">' + labels + '</ol>'
        : row.id === "books" ? '<ol class="pl-shelf">' + labels + '</ol>' : '<dl class="pl-facts">' + labels + '</dl>';
      return '<div class="wrap">' + heading + body + '</div>';
    };
  }
  return { scenes, blocks };
}
