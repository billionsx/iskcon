/** Свои блоки страниц личностей. Общий набор живёт в ../kit.ts, здесь то, что сделано для одной страницы: <личность>.ts и <личность>.css рядом. */
import { BLOCKS } from "../kit";
import { blocks as bhaktivinoda } from "./bhaktivinoda";
import { blocks as bhaktisiddhanta } from "./bhaktisiddhanta";
import { blocks as prabhupada, files as prabhupadaFiles } from "./prabhupada";
import { blocks as jagannathaDasaBabaji } from "./jagannatha-dasa-babaji";
import { blocks as gaurakishoraDasaBabaji } from "./gaurakishora-dasa-babaji";
import { blocks as landing } from "./landing";
import { blocks as ramanandaRaya } from "./ramananda-raya";
import { blocks as jayapatakaSwami, files as jayapatakaSwamiFiles } from "./jayapataka-swami";
import { blocks as tovp, files as tovpFiles } from "./tovp";

Object.assign(BLOCKS, bhaktivinoda, bhaktisiddhanta, jagannathaDasaBabaji, gaurakishoraDasaBabaji, prabhupada, landing, ramanandaRaya, jayapatakaSwami, tovp);
/** Свои файлы страницы: имя с отпечатком и содержимое. Собираются до разметки, поэтому блок уже знает их адрес. */
export const FILES: Record<string, (root: string) => [string, string][]> = { prabhupada: prabhupadaFiles, "jayapataka-swami": jayapatakaSwamiFiles, tovp: tovpFiles };
