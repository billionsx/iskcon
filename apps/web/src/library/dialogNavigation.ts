import { useLayoutEffect, type RefObject, type KeyboardEvent, type MouseEvent } from "react";
import { libraryDialogOrigin, rememberLibraryDialogOrigin } from "./dialogOrigin";

const focusable = (dialog: HTMLDialogElement) => Array.from(dialog.querySelectorAll<HTMLElement>(
  'button:not([disabled]), a[href], input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
)).filter(el => el.getClientRects().length > 0 && !el.closest("[inert]"));
function anchorButton(anchor?: HTMLElement | null): HTMLButtonElement | null {
  const b = anchor?.matches("button") ? anchor : anchor?.querySelector("button");
  if (b instanceof HTMLButtonElement && b.isConnected) return b;
  return libraryDialogOrigin() ?? (document.activeElement instanceof HTMLButtonElement ? document.activeElement : null);
}
/** Native modal keeps the background inert, restores only a connected opener. */
export function useLibraryDialog(ref: RefObject<HTMLDialogElement | null>, open: boolean, anchor?: RefObject<HTMLElement | null>, anchored = false): void {
  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!open || !dialog) return;
    const back = anchorButton(anchor?.current);
    if (back) rememberLibraryDialogOrigin(back);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const layout = () => {
      if (!anchored) return;
      if (!window.matchMedia("(min-width: 735px)").matches) { dialog.style.left = ""; dialog.style.top = ""; return; }
      const r = back?.isConnected ? back.getBoundingClientRect() : null;
      const vw = document.documentElement.clientWidth, vh = window.innerHeight;
      const w = dialog.offsetWidth, h = dialog.offsetHeight;
      const edge = 16, gap = 8;
      const x = r ? r.right - w : (vw - w) / 2;
      const below = r ? r.bottom + gap : (vh - h) / 2;
      const y = r && below + h > vh - edge ? r.top - h - gap : below;
      dialog.style.left = Math.max(edge, Math.min(vw - w - edge, x)) + "px";
      dialog.style.top = Math.max(edge, Math.min(vh - h - edge, y)) + "px";
    };
    dialog.showModal();
    layout();
    (focusable(dialog)[0] ?? dialog).focus({ preventScroll: true });
    window.addEventListener("resize", layout);
    const observer = anchored && typeof ResizeObserver !== "undefined" ? new ResizeObserver(layout) : null;
    if (observer) observer.observe(dialog);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", layout);
      document.body.style.overflow = previousOverflow;
      if (dialog.open) dialog.close();
      if (back?.isConnected && !document.querySelector("dialog[open]")) back.focus({ preventScroll: true });
    };
  }, [ref, open, anchor, anchored]);
}
export function libraryDialogOutside(event: MouseEvent<HTMLDialogElement>): boolean {
  if (event.target !== event.currentTarget) return false;
  const r = event.currentTarget.getBoundingClientRect();
  return event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom;
}
export function libraryDialogKeyboard(event: KeyboardEvent<HTMLDialogElement>, menu = false): void {
  const all = focusable(event.currentTarget);
  if (!all.length) return;
  const i = all.indexOf(document.activeElement as HTMLElement);
  if (event.key === "Tab" && (i < 0 || (event.shiftKey ? i === 0 : i === all.length - 1))) {
    event.preventDefault(); all[event.shiftKey ? all.length - 1 : 0].focus({ preventScroll: true });
    return;
  }
  if (!menu) return;
  if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
    event.preventDefault();
    const n = event.key === "Home" ? 0 : event.key === "End" ? all.length - 1 :
      event.key === "ArrowUp" ? (i <= 0 ? all.length - 1 : i - 1) : (i + 1) % all.length;
    all[n].focus();
  }
}
