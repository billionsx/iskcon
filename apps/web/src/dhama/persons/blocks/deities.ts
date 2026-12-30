/** Четыре входа в единую Лилу: подлинный снимок целиком и краткое слово, подробности по нажатию. */
import { esc, picture, w, type Block } from "../kit";
import type { Words } from "../heads";
import { HEADS } from "../heads";
import { near } from "../../langs";
import { native } from "../../translit";

type Ref = { label: Words; href: string };
type Account = { more?: Words; detail?: Words[]; refs: Ref[]; kind?: Words; original?: { iast: string; bn?: string; language: "sa"|"bn" } };
const IDS = ["srimati-radharani", "sri-krishna", "gauranga-mahaprabhu", "jagannatha-patita-pavana"];
const label: Words = { en: "One Gaurāṅga Līlā", ru: "Единая Гауранга Лила", hi: "एक गौरांग लीला", bn: "এক গৌরাঙ্গ লীলা" };
const relation: Words = { en: "Vraja, Navadvīpa and Purī. Distinct forms and moods, one līlā.", ru: "Врадж, Навадвипа и Пури. Разные формы и настроения, одна Лила.", hi: "व्रज, नवद्वीप और पुरी। भिन्न रूप और भाव, एक लीला।", bn: "ব্রজ, নবদ্বীপ ও পুরী। ভিন্ন রূপ ও ভাব, এক লীলা।" };
const href = (lang: Parameters<typeof near>[0], u: string) => u.startsWith("/") ? near(lang, u) : u;
export const blocks: Record<string, Block> = {
  "deity-hero": (c, s) => `<div class="deity-lead"><div class="deity-name"><h1>${(c.p.head.id === "sri-krishna" ? [s.title![c.lang]] : s.title![c.lang].split(" ")).map(line=>`<span>${w(c,{...s.title!,[c.lang]:line})}</span>`).join(" ")}</h1><p class="intro">${w(c,s.text)}</p></div><figure class="deity-image">${picture(c,s.media!,"(max-width: 1068px) 90vw, 48vw",{eager:true})}<figcaption>${w(c,c.p.media[s.media!].alt)}</figcaption></figure></div>`,
  "lila-account": (c, s) => {
    const a = s.own as Account;
    const o = a.original;
    const original = o ? (c.lang === "bn" && o.bn ? o.bn : c.lang === "hi" || c.lang === "bn" ? o.iast.split("\n").map(line => native(line,c.lang)).join("\n") : o.iast) : "";
    return `<div class="wrap narrow lila-account"><p class="lila-kind">${w(c,a.kind)}</p><h2 class="${(s.block==='lila-scripture'||s.block==='lila-statement') ? 'big' : 'head'}">${w(c,s.title)}</h2>${o ? `<blockquote class="lila-original" lang="${o.language}-${c.lang==='hi'?'Deva':c.lang==='bn'?'Beng':'Latn'}">${original.split("\n").map(x=>`<p>${esc(x)}</p>`).join("")}</blockquote>` : ""}<p class="lead">${w(c,s.text)}</p>${a.detail?.length ? `<details><summary>${w(c,a.more)}</summary><div class="lila-detail">${a.detail.map(x => `<p>${w(c,x)}</p>`).join("")}</div></details>` : ""}<ul class="lila-refs">${a.refs.map(r => `<li><a href="${esc(href(c.lang,r.href))}">${w(c,r.label)}</a></li>`).join("")}</ul></div>`;
  },
  "lila-scripture": (c, s) => blocks["lila-account"](c,s),
  "lila-statement": (c, s) => blocks["lila-account"](c,s),
  "lila-landscape": (c, s) => `<div class="lila-landscape"><figure class="deity-image">${picture(c,s.media!,"(max-width: 1068px) 90vw, 860px")}<figcaption>${w(c,c.p.media[s.media!].alt)}</figcaption></figure>${blocks["lila-account"](c,s)}</div>`,
  "lila-feature": (c, s) => `<div class="lila-feature"><figure class="deity-image">${picture(c,s.media!,"(max-width: 1068px) 90vw, 48vw")}<figcaption>${w(c,c.p.media[s.media!].alt)}</figcaption></figure>${blocks["lila-account"](c,s)}</div>`,
  "lila-related": (c, s) => `<div class="wrap narrow lila-related"><h2 class="head">${w(c,label)}</h2><p class="lead">${w(c,relation)}</p><ul>${HEADS.filter(h=> IDS.includes(h.id) && h.id!==c.p.head.id).map(h=>`<li><a href="${esc(near(c.lang,h.slug)+(h.status==="hidden"?"?preview":""))}">${w(c,h.name)}<span aria-hidden="true">›</span></a></li>`).join("")}</ul></div>`
};
