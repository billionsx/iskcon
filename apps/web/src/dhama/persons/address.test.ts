/** Проверка адресов: bun apps/web/src/dhama/persons/address.test.ts */
import { personaAt } from "./address";
const see = (p: string, hidden = true) => { const h = personaAt(p, hidden); return !h ? "нет" : h.kind === "page" ? `страница ${h.lang}` : `${h.code} ${h.to}`; };
const want: [string, string][] = [
  ["/praudha-maya", "страница en"], ["/ru/praudha-maya", "страница ru"], ["/en/praudha-maya", "301 /praudha-maya"], ["/praudha-maya/", "301 /praudha-maya"], ["/Praudha-Maya", "301 /praudha-maya"],
  ["/praudhamaya", "301 /praudha-maya"], ["/praudha-maya-devi", "301 /praudha-maya"], ["/prauḍhā-māyā", "301 /praudha-maya"], ["/praudha_maya", "301 /praudha-maya"],
  ["/" + encodeURIComponent("Праудхамая"), "301 /ru/praudha-maya"], ["/Праудха-Майя", "301 /ru/praudha-maya"], ["/праудха майя деви", "301 /ru/praudha-maya"], ["/ru/праудхамая", "301 /ru/praudha-maya"], ["/ru/praudhamaya", "301 /ru/praudha-maya"],
  ["/vriddha-shiva", "302 /praudha-maya"], ["/ru/vriddha-shiva", "302 /ru/praudha-maya"], ["/Вриддха-Шива", "302 /ru/praudha-maya"],
  ["/hi/praudha-maya", "страница hi"], ["/bn/praudha-maya", "страница bn"], ["/hi/praudhamaya", "301 /hi/praudha-maya"], ["/hi/srila-prabhupada", "страница hi"], ["/bn/srila-prabhupada", "страница bn"], ["/hi", "нет"], ["/bn", "нет"],
  ["/", "нет"], ["/ru", "нет"], ["/abhimanyu", "нет"], ["/books/praudha-maya", "нет"], ["/shiva", "нет"], ["/yogamaya", "нет"], ["/bhagavad-gita/2/8", "нет"], ["/%E0%A4%A", "нет"],
];
let bad = 0; for (const [p, w] of want) { const g = see(p); if (g !== w) { bad++; console.error(`${p}: ждали «${w}», получили «${g}»`); } }
if (personaAt("/praudha-maya", false) && process.argv[2] !== "live") { /* страница уже открыта */ }
console.log(bad ? `ошибок ${bad}` : `адреса верны: ${want.length}`); process.exit(bad ? 1 : 0);
