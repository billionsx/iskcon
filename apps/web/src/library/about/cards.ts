/** Только метаданные из docs/chatgpt/knigi-o-prabhupade-prava.md. Ни одно название не означает доступность чтения. */
import catalog from "./catalog.json";
import { ABOUT_READY, ABOUT_ROOT } from "./availability";

type Lang = "en" | "ru";
type Pair = Record<Lang,string>;
export interface AboutCard { id:string;slug:string;group:string;by:string;title:Pair;originalTitle:string;titleKind:string;edition:Pair;about:Pair;rights:string;rightsNote:string;sourceRef:string;sourceUrl?:string;cover:string;languageNote:string }
export const aboutCards: AboutCard[] = catalog.books as AboutCard[];
export const aboutTitle: Pair = catalog.name;
const authors = catalog.authors as Record<string,Pair>;
const groups = catalog.groups as {id:string;name:Pair}[];
export const aboutGroup = (l:Lang) => groups.map(g=>({id:g.id,name:g.name[l]}));
export const aboutRoot = (l:Lang) => (l==="ru"?"/ru":"")+ABOUT_ROOT;
export const aboutCounts = (_l:Lang) => ({all:aboutCards.length,...Object.fromEntries(groups.map(g=>[g.id,aboutCards.filter(b=>b.group===g.id).length]))}) as Record<string,number>;

export const aboutLabels = {
 en:{back:"Books by Śrīla Prabhupāda",intro:"54 bibliographic records. Books become available to read only after the text, edition and rights have been verified.",translation:"Russian titles are catalogue translations, not verified Russian editions.",unavailable:"Not available to read",rights:"The edition and rights holder require verification.",bbt:"Edition and text pending verification.",read:"Read",view:"Browse the catalogue"},
 ru:{back:"Книги Шрилы Прабхупады",intro:"54 библиографические записи. Текст книги открывается только после проверки издания, полноты и прав.",translation:"Редакционный перевод названия не означает, что существует русское издание.",unavailable:"Чтение пока недоступно",rights:"Издание и правообладатель требуют проверки.",bbt:"Издание и текст проверяются.",read:"Читать",view:"Посмотреть каталог"},
} as const;
export const aboutSearch = (b:AboutCard)=>[b.title.en,b.title.ru,b.originalTitle,authors[b.by].en,authors[b.by].ru].join(" ");
export function aboutCard(b:AboutCard,l:Lang){
 const available=!!ABOUT_READY[l][b.id];
 return { title:b.title[l], original:l==="ru"&&b.titleKind!=="official"?b.originalTitle:"", author:authors[b.by][l], group:groups.find(g=>g.id===b.group)!.name[l], edition:b.edition[l], state:available?aboutLabels[l].read:aboutLabels[l].unavailable, note:available?"":b.rights==="bbt-unverified-edition"?aboutLabels[l].bbt:aboutLabels[l].rights, href:available?aboutRoot(l)+"/"+b.slug:undefined };
}
