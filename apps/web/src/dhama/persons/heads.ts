/**
 * Личности, у которых есть своя страница. Одна запись на личность: из неё берут адрес сайт, воркер и будущее приложение.
 * Новая страница — папка в content/ и строка здесь. Порядок описан в README.md.
 */
import praudhaMaya from "./content/praudha-maya/record.json";
import bhaktivinoda from "./content/bhaktivinoda/record.json";
import bhaktisiddhanta from "./content/bhaktisiddhanta/record.json";
import prabhupada from "./content/prabhupada/record.json";
import jagannathaDasaBabaji from "./content/jagannatha-dasa-babaji/record.json";
import gaurakishoraDasaBabaji from "./content/gaurakishora-dasa-babaji/record.json";

import deity0 from "./content/srimati-radharani/record.json";
import deity1 from "./content/sri-krishna/record.json";
import deity2 from "./content/gauranga-mahaprabhu/record.json";
import deity3 from "./content/jagannatha-patita-pavana/record.json";

export type { Lang } from "../langs";
import type { Lang } from "../langs";
/** Слова на всех языках сайта. Нет одного языка — сборка останавливается. */
export type Words = Record<Lang, string>;
export interface Head {
  /** Вечный номер личности: по нему её знают страница, база и приложение. Не меняется никогда. */
  id: string;
  /** hidden — адрес живёт в коде, но наружу не отвечает; live — открыта. */
  status: string;
  /** Адрес: латиница без диакритики. */
  slug: string;
  aliases: string[]; aliasesRu: string[];
  /** Личности, чей адрес пока ведёт сюда: своя страница у них ещё впереди, поэтому переадресация временная. */
  guests?: Record<string, string[]>; guestsRu?: Record<string, string[]>;
  /** Карточки библиотеки о той же личности. */
  library: string[];
  name: Words; short: Words; title: Words; description: Words; share: string; shareImage?: string;
}
export const HEADS: Head[] = [praudhaMaya as Head, bhaktivinoda as Head, bhaktisiddhanta as Head, jagannathaDasaBabaji as Head, gaurakishoraDasaBabaji as Head, prabhupada as Head, deity0 as Head, deity1 as Head, deity2 as Head, deity3 as Head];
