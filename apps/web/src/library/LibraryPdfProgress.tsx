import { useId, useLayoutEffect, useRef } from "react";
import { tx } from "../i18n";

/** Нативное тёмное окно только книжной библиотеки. Прогресс принадлежит
 * скачиванию, поэтому Escape сворачивает, а отмена обрывает запрос. */
export function LibraryPdfProgress({ title, pct, onCancel, onHide, origin }: { title: string; pct: number; onCancel: () => void; onHide: () => void; origin: HTMLButtonElement | null }) {
  const dialog = useRef<HTMLDialogElement>(null), hiding = useRef(false), name = useId(), desc = useId();
  const hide = () => { hiding.current = true; onHide(); };
  useLayoutEffect(() => {
    const sheet = dialog.current!;
    sheet.showModal();
    return () => {
      sheet.close();
      if (!hiding.current && origin?.isConnected) origin.focus({ preventScroll: true });
    };
  }, [origin]);
  return (
    <dialog className="lib-pdf-dialog" ref={dialog} aria-labelledby={name} aria-describedby={desc} onCancel={e => { e.preventDefault(); hide(); }}>
      <button type="button" className="lib-pdf-cancel" aria-label={tx("Отменить загрузку")} onClick={onCancel}>×</button>
      <h2 id={name}>{title}</h2>
      <p id={desc}>{tx("Это может занять 1–2 минуты")}</p>
      <progress max={100} value={pct} aria-label={title} />
      <span>{pct}%</span>
      <button type="button" className="lib-pdf-hide" onClick={hide}>{tx("Свернуть")}</button>
    </dialog>
  );
}
