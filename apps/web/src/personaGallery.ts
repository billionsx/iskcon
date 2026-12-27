/**
 * personaGallery — кураторские галереи обложек личностей (юнит-стандарт ВКЛ/ПКЛ).
 *
 * Ключ — id сущности (как в /api/entities/:id). Значение — упорядоченный список
 * изображений; первое = главная обложка. Используется PersonHeroCard как
 * слайдер с авто-сменой раз в 3 секунды (см. CardCover). Если для личности
 * галереи нет — карточка показывает одиночное фото из data.image.
 */
import { COMMONS_IMAGES } from "./commonsImages";

export const PERSONA_GALLERY: Record<string, string[]> = {
  // Шри Кришна — Верховная Личность Бога. Главная обложка: krishna-0026.
  krishna: [
    "/media/personalities/krishna/krishna-0026.jpg",
    "/media/personalities/krishna/krishna-001.jpg",
    "/media/personalities/krishna/krishna-002.jpg",
    "/media/personalities/krishna/krishna-003.jpg",
    "/media/personalities/krishna/krishna-004.jpg",
    "/media/personalities/krishna/krishna-005.jpg",
    "/media/personalities/krishna/krishna-006.jpg",
    "/media/personalities/krishna/krishna-007.jpg",
    "/media/personalities/krishna/krishna-008.jpg",
    "/media/personalities/krishna/krishna-009.jpg",
    "/media/personalities/krishna/krishna-0010.jpg",
    "/media/personalities/krishna/krishna-0011.jpg",
    "/media/personalities/krishna/krishna-0012.jpg",
    "/media/personalities/krishna/krishna-0013.jpg",
    "/media/personalities/krishna/krishna-0014.jpg",
    "/media/personalities/krishna/krishna-0015.jpg",
    "/media/personalities/krishna/krishna-0016.jpg",
    "/media/personalities/krishna/krishna-0017.jpg",
    "/media/personalities/krishna/krishna-0018.jpg",
    "/media/personalities/krishna/krishna-0019.jpg",
    "/media/personalities/krishna/krishna-0020.jpg",
    "/media/personalities/krishna/krishna-0021.jpg",
    "/media/personalities/krishna/krishna-0022.jpg",
    "/media/personalities/krishna/krishna-0023.jpg",
    "/media/personalities/krishna/krishna-0024.jpg",
    "/media/personalities/krishna/krishna-0025.jpg",
    "/media/personalities/krishna/krishna-0027.jpg",
    "/media/personalities/krishna/krishna-0028.jpg",
    "/media/personalities/krishna/krishna-0029.jpg",
  ],
};

/** Образы личностей на алтаре Mahābhāva Dhāma — фото с исходной страницы Дхамы, подписи основателя. */
export const DHAMA_MURTI: Record<string, string> = {
  "raghunatha-das-goswami": "/media/site/ed05a505632343e3d060.jpeg",
  "madhavendra-puri": "/media/site/a482dce257c7ce9c5b5b.jpeg",
  "svarupa-damodara-goswami": "/media/site/6e3406e20ca83389bfc2.jpeg",
  "ramananda-raya": "/media/site/e00272339d886fd7e3ce.jpeg",
  "jahnavi-devi": "/media/site/49946a0ed07e08c37e5f.jpeg",
  "yamuna-devi": "/media/site/d94145dd4de1a21542f4.jpeg",
  "bhugarbha-goswami": "/media/site/598c099999d166cee97c.jpeg",
  "baladeva-vidyabhushana": "/media/site/c2bcb6730573e2d738ba.jpeg",
  "narahari-sarakara-thakur": "/media/site/3a652cbfd132376d1173.jpeg",
  "prabodhananda-saraswati-thakur": "/media/site/6fdb8e34451497614d9d.jpeg",
  // 26.12.2026: образы на алтаре, подписанные основателем латиницей с диакритикой, — просмотрены глазами
  "sacinandana-swami": "/media/site/a913c24718047f4bf276.jpg",
  "bhakti-tirtha-swami": "/media/site/35b51c5e4033b8fca2f2.jpg",
  "dhanurdhara-swami": "/media/site/551093851425bd3d4d2f.jpg",
  "harikesa-swami": "/media/site/65b6270bdd47ad699038.jpg",
  "kadamba-kanana-swami": "/media/site/e0d78888122c6bf4de2c.jpg",
  "indradyumna-swami": "/media/site/707d9720e7f3211af54f.jpg",
  "nrisimhananda-brahmachari": "/media/site/3abee59c680cf86c3239.jpg",
  "shivananda-sena": "/media/site/427ae3733e7055c3dd22.jpg",
  "vinod-bihari-das-babaji": "/media/site/7af5e6284d35e4375cae.jpg",
  // гости Дхамы на фотографиях основателя (в кадре сам гость)
  "lokanath-swami": "/media/site/51a47be919ecfafd14a8.png",
  "bhakti-bhrnga-govinda-swami": "/media/site/4908c2edd40412ea5f1b.jpeg",
  "audarya-dhama-das": "/media/site/fd9af166a57a7740c926.jpg",
  // 27.12.2026: ещё пятеро с подписанных основателем снимков, просмотрены глазами
  "bhakti-vijnana-goswami": "/media/site/e47842c3bd5f209db33b.jpeg",
  "nava-kishor-das-babaji": "/media/site/70719119eb6652f1ac30.png",
  "pran-krishna-das-babaji": "/media/site/145448b485a91b62eb9e.png",
  "dina-bandhu-das": "/media/site/32f0a0639900c430b97f.jpeg",
  "ananda-vardhana-swami": "/media/site/b87f9b624693d4129bbb.jpeg",
};

/** Где держать кадр у снимков, на которых человек стоит не по центру. */
export const MURTI_POS: Record<string, string> = {
  "/media/site/e47842c3bd5f209db33b.jpeg": "0% 50%",
  "/media/site/70719119eb6652f1ac30.png": "50% 0%",
  "/media/site/145448b485a91b62eb9e.png": "50% 45%",
  "/media/site/b87f9b624693d4129bbb.jpeg": "100% 50%",
};

/** Галерея обложек личности: кураторский список или фото из реестра; образ с алтаря Дхамы — следом. */
export function galleryFor(id: string, fallbackImage?: string | null): string[] {
  const g = PERSONA_GALLERY[id];
  if (g && g.length) return g;
  const out = fallbackImage ? [fallbackImage] : [];
  const m = DHAMA_MURTI[id];
  if (m && !out.includes(m)) out.push(m);
  const c = COMMONS_IMAGES[id]?.src;   // свободный образ с Викисклада — когда своего нет
  if (c && !out.length) out.push(c);
  return out;
}

/** Миниатюра обложки для строк списков: свой портрет из базы как есть, образ из карт — квадрат 320 px из thumbs/. */
export function thumbFor(id: string, image?: string | null): string | null {
  if (image) return image;
  const full = DHAMA_MURTI[id] || COMMONS_IMAGES[id]?.src;
  if (!full) return null;
  return full.replace(/^\/media\//, "/media/thumbs/").replace(/\.[A-Za-z0-9]+$/, ".jpg");
}
