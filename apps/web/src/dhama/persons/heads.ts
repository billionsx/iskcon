import rns from "./content/radhanath-swami/record.json";
import bvg from "./content/bhakti-vijnana-goswami/record.json";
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

import pilgrim0 from "./content/srinivasa-acharya/record.json";
import pilgrim1 from "./content/narottama-dasa-thakura/record.json";
import pilgrim2 from "./content/shyamananda-pandita/record.json";
import pilgrim3 from "./content/rasikananda/record.json";
import pilgrim4 from "./content/ramachandra-kaviraja/record.json";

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
  name: Words; short: Words; title: Words; description: Words; share: string; localImage?: string;
}
export const HEADS: Head[] = [praudhaMaya as Head, bhaktivinoda as Head, bhaktisiddhanta as Head, jagannathaDasaBabaji as Head, gaurakishoraDasaBabaji as Head, prabhupada as Head, pilgrim0 as Head, pilgrim1 as Head, pilgrim2 as Head, pilgrim3 as Head, pilgrim4 as Head, bvg as Head, rns as Head];
