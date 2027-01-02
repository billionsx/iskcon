/**
 * Главы главной страницы. Слово владельца 02.01.2027: «Махабхава Дхама — это один храм. Главная страница посвящена полностью МД», «это должна быть
 * страница о Самом алтаре Махабхава Дхамы, а оттуда уже связи со всем остальным».
 *
 * Один список на всех: по нему главная ставит свои главы и адреса (#…), строка страницы следит за читателем (course.tsx), меню называет места,
 * проверка ссылок знает, какие места на главной есть (tools/dhama/site_links.cjs). Порядок списка — порядок страницы. Сами блоки глав записаны
 * в docs/data/dhama/original-extras.json → plot.home.
 */
import type { Pair } from "./langs";

export const HOME_CHAPTERS: readonly { id: string; name: Pair }[] = [
  { id: "dhama", name: ["Mahābhāva Dhāma", "Махабхава Дхама"] },
  { id: "deities", name: ["Deities", "Божества"] },
  { id: "here", name: ["Personalities", "Личности"] },
  { id: "unprecedented", name: ["History", "История"] },
  { id: "guests", name: ["Guests", "Гости"] },
  { id: "feed", name: ["Mahābhāva Dhāma feed", "Лента Махабхава Дхамы"] },
  { id: "instagram", name: ["Instagram", "Instagram"] },
  { id: "dhama-word", name: ["What mahābhāva is", "Что такое махабхава"] },
  { id: "sections", name: ["All sections", "Все разделы"] },
];
/** Прежние адреса главной (семь частей): старая ссылка /#now приводит к ближайшей новой главе, а не в никуда. */
export const HOME_WAS: Readonly<Record<string, string>> = { now: "sections", lineage: "sections", home: "sections", everyone: "sections" };
/** Пока в базе лежит прежняя главная из семи частей, новый адрес приводит к её ближайшей части. */
export const HOME_YET: Readonly<Record<string, string>> = { deities: "dhama", guests: "here", "dhama-word": "dhama", sections: "everyone" };
