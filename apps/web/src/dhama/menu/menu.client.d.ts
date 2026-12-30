/** Поведение меню: одно для презентации и отдельных страниц. */
export interface MenuHooks {
  /** Что прокручивается; нет — сама страница. */
  scroller?: HTMLElement | null;
  /** Ссылка внутри презентации: true — страница открыта без перезагрузки. */
  onGo?: (to: string, hash: string) => boolean | void;
  /** Имя страницы в строке: наверх. */
  onTop?: () => void;
  onLang?: (e: MouseEvent, tag: string) => boolean | void;
  onBack?: () => void;
}
export interface MenuControl { place: (k: number) => void; quiet: (on: boolean) => void; close: () => void; stop: () => void }
export function wireMenu(root: HTMLElement, hooks?: MenuHooks): MenuControl;
/** Подвал: раскрытие разделов и ссылки. Возвращает отключение. */
export function wireFoot(root: HTMLElement, hooks?: Pick<MenuHooks, "onGo" | "onLang">): () => void;
