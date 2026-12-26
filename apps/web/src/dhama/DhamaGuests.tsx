/**
 * Гости Дхамы — те, кто пришёл в Mahābhāva Dhāma лично.
 *
 * Не лента роликов во всю ширину (так раздел читался свалкой: десяток вертикальных
 * видео подряд, имя теряется между ними), а строки гостей: имя и день встречи, под
 * ними — узкая горизонтальная лента кадров. Кадр открывает просмотр на весь экран;
 * страница при этом остаётся страницей, а не плеером.
 *
 * Данные — один блок страницы (kind = "guests", text = JSON), файлы — своё хранилище.
 */
import { lite, liteFallback } from "./lite";
import { useState } from "react";
import { createPortal } from "react-dom";
import { MediaViewer, type ViewerMedia } from "../MediaViewer";
import { AudioShowcaseCard } from "../AudioShowcaseCard";

export interface GuestItem { kind: "video" | "image" | "audio"; src: string; poster?: string | null; dur?: number | null }
export interface Guest { who: string; when: string; items: GuestItem[] }

const TILE_W = 132;

function clock(sec?: number | null): string | null {
  if (!sec || sec <= 0) return null;
  const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? "0" : ""}${s}`;
}

function PlayGlyph() {
  return <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden><path d="M7 4.5v15l13-7.5z" fill="currentColor" /></svg>;
}

function Tile({ item, label, onOpen }: { item: GuestItem; label: string; onOpen: () => void }) {
  const [pressed, setPressed] = useState(false);
  const off = () => setPressed(false);
  const pic = item.kind === "image" ? item.src : item.poster;
  const t = clock(item.dur);
  return (
    <button type="button" aria-label={item.kind === "video" ? `Смотреть: ${label}` : `Открыть фото: ${label}`} onClick={onOpen}
      onPointerDown={() => setPressed(true)} onPointerUp={off} onPointerLeave={off} onPointerCancel={off}
      style={{ position: "relative", flex: "0 0 auto", width: `var(--guest-tile, ${TILE_W}px)`, aspectRatio: "3 / 4", padding: 0, border: "none", cursor: "pointer",
        borderRadius: "var(--radius-md)", overflow: "hidden", background: "var(--color-fill-1)", scrollSnapAlign: "start",
        transform: pressed ? "scale(0.97)" : "none", transition: "transform .16s ease" }}>
      {pic ? <img src={lite(pic)} onError={liteFallback(pic)} alt="" loading="lazy" decoding="async" style={{ display: "block", width: "100%", height: "100%", objectFit: "cover" }} /> : null}
      {item.kind === "video" && (
        <span style={{ position: "absolute", left: 8, bottom: 8, display: "inline-flex", alignItems: "center", gap: 4, height: 22, padding: "0 8px 0 7px",
          borderRadius: 11, background: "rgba(0,0,0,0.52)", color: "rgba(255,255,255,0.96)", backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)",
          fontFamily: "var(--font-text)", fontSize: "var(--text-caption2)", fontWeight: "var(--weight-semibold)", fontVariantNumeric: "tabular-nums" }}>
          <PlayGlyph />{t}
        </span>
      )}
    </button>
  );
}

export function DhamaGuests({ guests, title = "Гости Дхамы" }: { guests: Guest[]; title?: string | null }) {
  const [viewer, setViewer] = useState<ViewerMedia | null>(null);
  const list = guests.filter((g) => g.items?.length);
  if (!list.length) return null;
  return (
    <section aria-label={title ?? "Гости Дхамы"} style={{ margin: title ? "var(--space-8) 0 0" : 0 }}>
      {title && <h2 style={{ margin: 0, fontFamily: "var(--font-display)", fontSize: "var(--text-title3)", fontWeight: "var(--weight-bold)", letterSpacing: "var(--ls-title3)", lineHeight: "var(--lh-title3)", color: "var(--color-label)" }}>{title}</h2>}
      {list.map((g, gi) => {
        const frames = g.items.filter((it) => it.kind !== "audio");
        const sounds = g.items.filter((it) => it.kind === "audio");
        return (
          <div key={gi} style={{ marginTop: "var(--space-5)", paddingTop: "var(--space-5)", borderTop: "1px solid var(--color-hairline)" }}>
            {g.who && <div className="guest-who" style={{ fontFamily: "var(--font-text)", fontSize: "var(--guest-name, var(--text-headline))", lineHeight: "var(--lh-headline)", fontWeight: "var(--weight-semibold)", color: "var(--color-label)" }}>{g.who}</div>}
            {g.when && <div style={{ marginTop: 2, fontFamily: "var(--font-text)", fontSize: "var(--text-footnote)", lineHeight: "var(--lh-footnote)", color: "var(--color-label-2)" }}>{g.when}</div>}
            {frames.length > 0 && (
              <div style={{ display: "flex", gap: 8, marginTop: "var(--space-3)", overflowX: "auto", scrollSnapType: "x proximity", WebkitOverflowScrolling: "touch", scrollbarWidth: "none" }}>
                {frames.map((it, ii) => (
                  <Tile key={ii} item={it} label={g.who || "Mahābhāva Dhāma"}
                    onOpen={() => setViewer({ type: it.kind === "video" ? "video" : "image", url: it.src, title: g.who || "Mahābhāva Dhāma", subtitle: g.when })} />
                ))}
              </div>
            )}
            {sounds.map((it, si) => (
              <div key={si} style={{ marginTop: "var(--space-3)" }}>
                <AudioShowcaseCard src={it.src} title={g.who} presenter={g.when} kindLabel="Аудио" durationHint={clock(it.dur) ?? undefined}
                  favKey={`content-audio:${it.src}`} favMeta={{ t: g.who, s: g.when }} />
              </div>
            ))}
          </div>
        );
      })}
      {/* в тело документа: внутри сцены с transform просмотр вставал не на весь экран */}
      {viewer && createPortal(<MediaViewer media={viewer} onClose={() => setViewer(null)} />, document.body)}
    </section>
  );
}
