import { tx } from "../i18n";
import { subscribeNav } from "../nav";

type LinkPayload = ShareData & { url: string };
const cancelled = (error: unknown): boolean =>
  typeof error === "object" && error !== null && "name" in error && error.name === "AbortError";

/** The native sheet's cancel is not a request to overwrite the clipboard.
 * Only an actual failure (or unavailable Web Share) uses the existing fallback. */
export async function shareLibraryLink(payload: LinkPayload, opener: HTMLButtonElement | null, flash: (message: string) => void): Promise<void> {
  const from = window.location.href;
  let navigated = false;
  const stop = subscribeNav(() => { navigated = true; });
  const current = () => !navigated && window.location.href === from && (!opener || opener.isConnected);
  try {
    if (typeof navigator.share === "function") {
      try { await navigator.share(payload); return; }
      catch (error) { if (cancelled(error)) return; }
    }
    if (!current()) return;
    try {
      await navigator.clipboard.writeText(payload.url);
      if (current()) flash(tx("Ссылка скопирована"));
    } catch { if (current()) flash(payload.url); }
  } finally {
    stop();
    // The menu item is removed on select. Restore focus after that commit,
    // without scrolling or stealing focus from another deliberate action.
    if (opener && current()) requestAnimationFrame(() => {
      if (!current() || document.querySelector(".bms-scrim, dialog:modal")) return;
      const active = document.activeElement;
      if (!active || active === document.body || active === document.documentElement || active === opener) {
        opener.focus({ preventScroll: true });
      }
    });
  }
}
