import { createContext, useContext, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import QRCode from "qrcode";
import { rememberLibraryDialogOrigin } from "./dialogOrigin";
import { tx } from "../i18n";
import type { QrData } from "../QrSheet";

const Origin = createContext<RefObject<HTMLButtonElement | null> | null>(null);

/** В момент выбора QR само меню уже исчезает. Запоминаем кнопку, открывшую его. */
export function LibraryQrScope({ children }: { children: ReactNode }) {
  const origin = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    const remember = (event: MouseEvent) => {
      const button = event.target instanceof Element ? event.target.closest("button") : null;
      if (button?.closest(".lib, .lib-verse-bar") && !button.closest(".bms-scrim, dialog, [role=menu]")) { origin.current = button; rememberLibraryDialogOrigin(button); }
    };
    document.addEventListener("click", remember, true);
    return () => document.removeEventListener("click", remember, true);
  }, []);
  return <Origin.Provider value={origin}>{children}</Origin.Provider>;
}

export function LibraryQr({ url, data, onClose }: { url: string; data: QrData; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null), opener = useContext(Origin), titleId = useId();
  const [code, setCode] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  useLayoutEffect(() => {
    const sheet = dialog.current!, back = opener?.current;
    sheet.showModal();
    return () => {
      sheet.close();
      if (back?.isConnected) back.focus({ preventScroll: true });
    };
  }, [opener]);

  useEffect(() => {
    let live = true;
    setCode(null);
    setStatus("");
    QRCode.toDataURL(url, { width: 640, margin: 4, errorCorrectionLevel: "M" })
      .then(src => { if (live) setCode(src); })
      .catch(() => { if (live) setCode(""); });
    return () => { live = false; };
  }, [url]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setStatus(tx("Ссылка скопирована"));
    } catch {
      setStatus(tx("Скопируйте адрес вручную."));
    }
  };

  const title = data.kind === "card" ? data.title : data.bookTitle;
  const detail = data.kind === "card" ? data.subtitle
    : data.kind === "book" ? data.bookSubtitle
    : [/^\d+$/.test(data.chapterNumber) && tx("Глава {0}", data.chapterNumber), data.chapterTitle, data.kind === "verse" && data.verseLabel].filter(Boolean).join(" · ");

  return (
    <dialog className="lib-qr" ref={dialog} aria-labelledby={titleId}
      onCancel={event => { event.preventDefault(); onClose(); }}
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="lib-qr-inner">
        <button type="button" className="lib-qr-close" aria-label={tx("Закрыть")} onClick={onClose}>
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
        </button>
        <img width="64" height="64" src="/mahabhava-dhama-logo-2009-white.svg" alt="Mahābhāva Dhāma" />
        <h2 id={titleId}>{title}</h2>
        {detail && <p>{detail}</p>}
        {code ? <img className="lib-qr-code" src={code} alt={tx("QR-код")} width="224" height="224" />
          : <p role="status">{code === null ? tx("Генерация…") : tx("Не удалось создать QR-код.")}</p>}
        <a href={url} className="lib-qr-address">{url}</a>
        <button type="button" className="lib-qr-copy" onClick={copy}>{tx("Копировать")}</button>
        <p role="status">{status}</p>
        {data.kind === "book" && data.cover && <img className="lib-qr-cover" src={data.cover} alt="" />}
        {data.kind === "book" && data.tagline && <p>{data.tagline}</p>}
        {data.kind === "verse" && data.verseText && <blockquote>{data.verseText}</blockquote>}
      </div>
    </dialog>
  );
}
