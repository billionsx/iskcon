/** Свои блоки страниц личностей. Общий набор живёт в ../kit.ts, здесь то, что сделано для одной страницы: <личность>.ts и <личность>.css рядом. */
import { BLOCKS } from "../kit";
import { blocks as bhaktivinoda } from "./bhaktivinoda";
import { blocks as bhaktisiddhanta } from "./bhaktisiddhanta";
import { blocks as prabhupada, files as prabhupadaFiles } from "./prabhupada";

Object.assign(BLOCKS, bhaktivinoda, bhaktisiddhanta, prabhupada);
/** Свои файлы страницы: имя с отпечатком и содержимое. Собираются до разметки, поэтому блок уже знает их адрес. */
export const FILES: Record<string, (root: string) => [string, string][]> = { prabhupada: prabhupadaFiles };
