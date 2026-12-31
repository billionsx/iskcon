/**
 * «О книге» и «Автор» в библиотеке. Только факты: год, издание,
 * издатель, счёт глав и слов; путь Шрилы Прабхупады — вехи страницы «Автор» приложения, с полными именами.
 */
import { LANG, tx } from "../i18n";
import acharya from "./acharya/catalog.json";
import about from "./about/catalog.json";
import { authorOf, facts, ready } from "./shell";

const EN = LANG === "en";
const n = (x: number) => x.toLocaleString(EN ? "en-US" : "ru-RU");

function Row({ k, v }: { k: string; v: string }) { return <div className="lib-kv"><dt>{k}</dt><dd>{v}</dd></div>; }

export function About({ work }: { work: string }) {
  const f = facts(work), r = ready(work);
  if (!f || !r) return null;
  return (
    <div className="lib-about">
      <p className="lib-lead">{f.about[LANG]}</p>
      {f.note && <p>{f.note[LANG]}</p>}
      {f.edition && <p>{f.edition[LANG]}</p>}
      <dl>
        {f.year && <Row k={tx("Год")} v={f.year[LANG]} />}
        {!!r.parts && work !== "brs" && <Row k={work === "sb" ? tx("Песни") : tx("Части")} v={n(r.parts)} />}
        {r.chapters > 1 && <Row k={tx("Главы")} v={n(r.chapters)} />}
        {!!r.verses && <Row k={tx("Стихи")} v={n(r.verses)} />}
        <Row k={tx("Слов")} v={n(r.words)} />
        <Row k={tx("Издатель")} v={f.publisher?.[LANG] ?? "Bhaktivedanta Book Trust"} />
      </dl>
    </div>
  );
}

const PATH: [year: string, en: string, ru: string][] = [
  ["1896", "Born in Calcutta as Abhay Charan De, on the day of Nandotsava, in a Vaiṣṇava merchant family.", "Родился в Калькутте в день Нандотсавы, в вайшнавской купеческой семье. Имя при рождении: Абхай Чаран Де."],
  ["1920", "Completed his studies at the Scottish Church College in Calcutta.", "Окончил Шотландский церковный колледж в Калькутте."],
  ["1922", "Met his spiritual master, Śrīla Bhaktisiddhānta Sarasvatī Ṭhākura Prabhupāda, who at their first meeting asked him to bring Vedic knowledge to the West in English.", "Встретил духовного учителя, Шрилу Бхактисиддханту Сарасвати Тхакура Прабхупаду. Уже при первой встрече тот попросил его нести ведическое знание Западу на английском языке."],
  ["1933", "Received initiation from Śrīla Bhaktisiddhānta Sarasvatī Ṭhākura Prabhupāda in Allahabad.", "Получил посвящение от Шрилы Бхактисиддханты Сарасвати Тхакура Прабхупады в Аллахабаде."],
  ["1944", "Began the magazine Back to Godhead, as its only writer, editor, publisher and distributor.", "Начал журнал «Обратно к Богу»: один писал его, редактировал, издавал и распространял."],
  ["1947", "The Gauḍīya Vaiṣṇava Society honored him with the title Bhaktivedanta.", "Гаудия-вайшнавское общество удостоило его титула Бхактиведанта."],
  ["1959", "Accepted sannyāsa and began the main work of his life, the many-volume translation of Śrīmad-Bhāgavatam.", "Принял санньясу и приступил к главному труду жизни, многотомному переводу «Шримад-Бхагаватам»."],
  ["1965", "At the age of 69 arrived in New York on the cargo ship Jaladuta with a trunk of his books.", "В 69 лет на грузовом судне «Джаладута» прибыл в Нью-Йорк с сундуком своих книг."],
  ["1966", "Founded the International Society for Krishna Consciousness in New York.", "Основал в Нью-Йорке Международное общество сознания Кришны."],
  ["1972", "Founded the Bhaktivedanta Book Trust.", "Основал издательство Bhaktivedanta Book Trust."],
  ["1977", "Departed from this world in Vṛndāvana at the age of 81.", "Оставил этот мир во Вриндаване в возрасте 81 года."],
];
export function Author({ work }: { work: string }) {
  const f = facts(work), [name, ...rest] = authorOf(f).split(", "), path = f?.by ? (({ ...acharya.paths, ...about.paths } as unknown as Record<string, typeof PATH>)[f.by] ?? []) : PATH;
  return (
    <div className="lib-about">
      <p className="lib-lead">{name}</p>
      {rest.length > 0 && <p>{rest.join(", ")}</p>}
      <dl>{path.map(([y, en, ru]) => <Row key={y} k={y} v={EN ? en : ru} />)}</dl>
    </div>
  );
}
