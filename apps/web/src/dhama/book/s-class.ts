import { url } from "../../routes";
import { at, near, twins, tongueOf, type AnyLang } from "../langs";
import { globalBar, localBar, nextBar, footBar, type Menu } from "../menu/menu";
import words from "./s-class.json";

export const sClassLabel = (l: AnyLang) => words[l].title;
const slug = "s-class";
const cover = "/media/books/s-class/cover-2016.jpg";
const original = "/media/books/s-class/ru-2016.pdf";
const sample = "https://www.litres.ru/book/evgeniy-ivanov/v-ray-na-s-class-e-23813433/";
const audio = "https://www.litres.ru/audiobook/evgeniy-ivanov/v-ray-na-s-class-e-23856965/";

export function sClassPage(l: AnyLang, css: string, js: string) {
  const w = words[l], t = tongueOf(l), canonical = url(at(l, slug));
  if (!w || Object.keys(words.ru).some(key => !w[key as keyof typeof w]?.trim())) throw new Error("s-class: " + l);
  const meta: Partial<Record<AnyLang, string>> = {"en": "Oleg Kalashnikov and Evgeny Ivanov explore over fifty questions from everyday life through the perspectives of business and spiritual understanding.", "ru": "Олег Калашников и Евгений Иванов обсуждают более пятидесяти тем жизни: как зарабатывать больше, заботиться о людях и видеть духовную сторону каждого вопроса."};
  const description = meta[l] ?? (w.question + " " + w.about);
  const menu: Menu = { l, here: slug, name: "S-Class", title: w.title, places: [{ label: w.formats, href: "#editions" }] };
  return `<!doctype html>
<html lang="${t.tag}"${l === "ar" ? ' dir="rtl"' : ""}><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${w.title} · ${w.authors}</title><meta name="description" content="${description}">
<meta name="robots" content="noindex, nofollow, noarchive">
<link rel="canonical" href="${canonical}">${twins(slug).map(([tag,path])=>`<link rel="alternate" hreflang="${tag}" href="${url(path)}">`).join("")}
<meta property="og:type" content="book"><meta property="og:url" content="${canonical}"><meta property="og:title" content="${w.title}">
<meta property="og:description" content="${meta[l] ?? w.question}"><meta property="og:image" content="${url(cover)}"><meta property="og:image:alt" content="${w.cover}">
<link rel="stylesheet" href="${css}"><link rel="icon" href="/favicon.svg">
</head>
<body class="dhs">${globalBar(menu)}${localBar(menu)}
<main class="journal edition">
<div class="spread">
<img src="${cover}" width="983" height="1450" fetchpriority="high" alt="${w.cover}" lang="${t.tag}">
<div><p class="t-card"><bdi dir="ltr">2016 · 18+</bdi></p>
<h1 class="t-title">${w.title}</h1>
${l === "ru" ? "" : `<p lang="ru" dir="ltr">${words.ru.title}</p>`}
<p class="by">${w.authors}</p>
<a class="open" type="application/pdf" hreflang="ru" href="${original}">${w.pdf} <bdi dir="ltr">PDF · RU</bdi></a></div>
</div>
<article><h2 class="t-title2">${w.question}</h2><p class="t-sub2">${w.about}</p></article>
<section><h2 class="t-title2" id="editions">${w.formats}</h2>
<nav aria-label="${w.formats}"><a href="${sample}" hreflang="ru">${w.read}</a><a href="${audio}" hreflang="ru">${w.audio}</a><a href="https://obg.bz/sclass" hreflang="ru">${w.site}</a></nav>
<p class="t-card"><bdi dir="ltr">ISBN 978-5-906871-32-9</bdi></p>
<a class="out" href="${near(l,"/dasa#books")}"><bdi>dāsa</bdi></a></section>
</main>${nextBar(menu)}${footBar(menu)}<script src="${js}" defer></script></body></html>`;
}
