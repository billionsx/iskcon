/** Свои блоки страниц личностей. Общий набор живёт в ../kit.ts, здесь то, что сделано для одной страницы: <личность>.ts и <личность>.css рядом. */
import { BLOCKS } from "../kit";
import { blocks as bhaktivinoda } from "./bhaktivinoda";
import { blocks as bhaktisiddhanta } from "./bhaktisiddhanta";

Object.assign(BLOCKS, bhaktivinoda, bhaktisiddhanta);
