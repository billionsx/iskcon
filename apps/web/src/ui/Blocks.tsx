/**
 * Blocks — текст книги с разметкой издания: абзацы, курсив, стихи внутри комментария, подзаголовки, подписи.
 * Приходит из хранилища библиотеки (tools/library/compile.py): в строке остаются только <i>, <b> и <br>, всё прочее — текст.
 */
import { SCRIPTURE_VOICE } from "./voice";

/** Вид строки: p абзац · v стих · c по центру · e справа · i курсив · h подзаголовок · g пробел · d письмо оригинала · s транслитерация · w пословный перевод · r перевод · n номер. */
export type Block = [kind: string, html: string, ...rest: unknown[]];

/** Строка с разметкой издания. */
export function Rich({ html, className, style }: { html: string; className?: string; style?: React.CSSProperties }) {
  return <span className={className ? "rd-html " + className : "rd-html"} style={style} dangerouslySetInnerHTML={{ __html: html }} />;
}

export function Blocks({ list, dim = "var(--rd-ink2, var(--color-label-2))" }: { list: Block[]; dim?: string }) {
  return (
    <div className="rd-blocks">
      {list.map(([k, h], i) => {
        const html = { __html: h };
        switch (k) {
          case "n": return null;
          case "g": return <div key={i} className="rd-gap" aria-hidden />;
          case "h": return <h3 key={i} data-b={i} className="rd-h" dangerouslySetInnerHTML={html} />;
          case "v": return <p key={i} data-b={i} className="rd-v" style={{ ...SCRIPTURE_VOICE, color: dim }} dangerouslySetInnerHTML={html} />;
          case "s": return <p key={i} data-b={i} className="rd-v" style={{ ...SCRIPTURE_VOICE, color: dim }} dangerouslySetInnerHTML={html} />;
          case "d": return <p key={i} data-b={i} className="rd-v rd-d" lang="sa" dangerouslySetInnerHTML={html} />;
          case "r": return <p key={i} data-b={i} className="rd-r" dangerouslySetInnerHTML={html} />;
          default: return <p key={i} data-b={i} className={"rd-html rd-" + k} dangerouslySetInnerHTML={html} />;
        }
      })}
    </div>
  );
}
