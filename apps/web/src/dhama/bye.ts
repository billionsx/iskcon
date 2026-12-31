/** Окно закрывается так же мягко, как открылось: гаснет за четверть секунды и только потом уходит. Прежде листы и карточки пропадали
 *  за один кадр, а у Apple каждое окно и открывается, и закрывается движением (замер 31.12.2026). Вид ухода: класс bye в стилях окна. */
export const BYE = 240;
export function bye(d: HTMLDialogElement | null | undefined) {
  if (!d?.open || d.classList.contains("bye")) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { d.close(); return; }
  d.classList.add("bye"); window.setTimeout(() => { d.classList.remove("bye"); if (d.open) d.close(); }, BYE);
}
