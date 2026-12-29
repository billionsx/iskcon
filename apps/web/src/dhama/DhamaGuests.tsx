/**
 * Гости Дхамы — те, кто пришёл в Mahābhāva Dhāma лично; тем же строем — хроника и лента Instagram.
 *
 * Не лента роликов во всю ширину (так раздел читался свалкой: десяток вертикальных
 * видео подряд, имя теряется между ними), а строки: имя и день, под ними — горизонтальная
 * лента кадров от края до края. Кадр открывает просмотр на весь экран с тем же именем;
 * остальные кадры строки листаются там же.
 *
 * Данные — один блок страницы (kind = "guests", text = JSON), файлы — своё хранилище.
 */
import { useState, type CSSProperties } from "react";
import "./standard.css";
import "./show.css";
import { own, typo } from "./canon";
import { clock, fast, lite, liteFallback, ratioOf } from "./lite";
import { AudioShowcaseCard } from "../AudioShowcaseCard";
import { FilmViewer, type Frame } from "./FilmViewer";

/** who / cap / when у кадра — когда он отличается от строки: свой человек, своя подпись, свой день. */
export interface GuestItem { kind: "video" | "image" | "audio"; src: string; poster?: string | null; dur?: number | null; who?: string; cap?: string; when?: string }
export interface Guest { who: string; when: string; items: GuestItem[] }

const HOME = "Махабхава Дхама";
const say = (s?: string | null) => typo(own(s));

export function PlayGlyph() {
  return <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden><path d="M7 4.5v15l13-7.5z" fill="currentColor" /></svg>;
}

/** Имя и подпись кадра. В строке гостя впереди имя, в хронике — слова поста, а месяц уступает дню. */
function words(g: Guest, it: GuestItem, feed: boolean): { title: string; sub: string | null } {
  if (feed) return { title: say(it.cap) || HOME, sub: it.when || g.who || null };
  const sub = [say(it.cap), it.when ?? g.when].filter(Boolean).join(" · ");
  return { title: say(it.who || g.who) || HOME, sub: sub || null };
}

/** Подпись прямо под плиткой: в хронике — слова поста и день, в строке гостя — только отличие от неё.
 *  У альбома подпись одна на все кадры: повторять её под каждым незачем. */
function under(it: GuestItem, prev: GuestItem | undefined, feed: boolean): { name: string; day: string } {
  const same = !!prev && prev.cap === it.cap && prev.when === it.when && prev.who === it.who;
  if (feed) return { name: same ? "" : say(it.cap), day: same ? "" : (it.when ?? "").replace(/ \d{4}$/, "") };
  return same ? { name: "", day: "" } : { name: say(it.who || it.cap), day: it.who ? say(it.cap) : it.when ?? "" };
}

function Tile({ item, label, note, onOpen }: { item: GuestItem; label: string; note: { name: string; day: string }; onOpen: () => void }) {
  const pic = item.kind === "image" ? item.src : item.poster;
  return (
    <div className="mds-cell" style={{ "--ar": ratioOf(pic) } as CSSProperties}>
    <button type="button" className="mds-tile" aria-label={`${item.kind === "video" ? "Смотреть" : "Открыть фото"}: ${label}`} onClick={onOpen}>
      {pic ? <img src={lite(pic)} onError={liteFallback(pic)} alt="" loading="lazy" decoding="async" /> : null}
      {item.kind === "video" && <span className="mds-tile-time"><PlayGlyph />{clock(item.dur)}</span>}
    </button>
    {(note.name || note.day) && <p className="mds-cell-note" aria-hidden>{note.name && <b>{note.name}</b>}{note.day && <span>{note.day}</span>}</p>}
    </div>
  );
}

export function DhamaGuests({ guests, title = "Гости Махабхава Дхамы", label, feed = false }: { guests: Guest[]; title?: string | null; label?: string; feed?: boolean }) {
  const [open, setOpen] = useState<{ row: number; at: number } | null>(null);
  const list = guests.filter((g) => g.items?.length);
  if (!list.length) return null;
  const framesOf = (g: Guest) => g.items.filter((it) => it.kind !== "audio");
  const shown: Frame[] = open ? framesOf(list[open.row]).map((it) => {
    const w = words(list[open.row], it, feed);
    return { kind: it.kind === "video" ? "video" : "image", src: it.src, poster: it.poster, title: w.title, sub: w.sub };
  }) : [];
  return (
    <section className={feed ? "mds-rows mds-feed" : "mds-rows"} aria-label={title ?? label ?? "Гости Махабхава Дхамы"}>
      {title && <h2 className="mds-rows-title">{title}</h2>}
      {list.map((g, gi) => {
        const frames = framesOf(g);
        return (
          <div key={gi} className="mds-row">
            {g.who && <h3 className="mds-row-who">{say(g.who)}</h3>}
            {g.when && <div className="mds-row-when">{typo(g.when)}</div>}
            {frames.length > 0 && (
              <div className="mds-tiles">
                {frames.map((it, ii) => {
                  const w = words(g, it, feed);
                  return <Tile key={it.src} item={it} label={[w.title, w.sub].filter(Boolean).join(", ")} note={under(it, frames[ii - 1], feed)} onOpen={() => setOpen({ row: gi, at: ii })} />;
                })}
              </div>
            )}
            {g.items.filter((it) => it.kind === "audio").map((it) => (
              <div key={it.src} className="mds-sound">
                <AudioShowcaseCard bare src={fast(it.src)} title={say(g.who) || HOME} durationHint={clock(it.dur) ?? undefined} favKey={`content-audio:${it.src}`} />
              </div>
            ))}
          </div>
        );
      })}
      {open && <FilmViewer frames={shown} start={open.at} onClose={() => setOpen(null)} />}
    </section>
  );
}
