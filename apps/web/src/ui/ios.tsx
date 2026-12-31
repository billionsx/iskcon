/**
 * ISKCON DESIGN · СГРУППИРОВАННЫЙ ЭКРАН iOS 26.5 — ЗКН-Д018.
 *
 * ЕДИНЫЙ набор кирпичей для всех «системных» экранов приложения: кабинет,
 * настройки, профиль, листы. Геометрия здесь не выдумана — она СНЯТА
 * ПИКСЕЛЬНО со скриншотов iOS 26.5 (лист «Apple Account», настройки App Store,
 * «General», Fitness; iPhone 3x, 1179×2556 → делить на 3 = pt):
 *
 *   карточка        #FFFFFF / #2C2C2E        радиус     24
 *   разделитель     #E7E7E8 / #404043, 1px
 *   отступ карточки 16      поле внутри 16   воздух между группами 35
 *   строка          48 (одна) · 60 (с подписью)
 *   плитка иконки   29       шеврон 7×12     круглая кнопка шапки 44
 *   заголовок группы 15px, Title Case, серый, врезка 32 от края экрана
 *
 * ПОЧЕМУ ЭТОТ ФАЙЛ СУЩЕСТВУЕТ. Кабинет был собран «на глаз»: радиус 14,
 * обводка вокруг белой карточки, заголовки групп 13px капсом, строки 12px
 * padding, разделитель 0.5px. Ни одно из чисел не совпадало с Apple —
 * и экран читался как дешёвая копия системного. Числа теперь живут в ОДНОМ
 * месте, и «собрать на глаз» больше нельзя: строку списка неоткуда взять,
 * кроме как отсюда.
 *
 * МАТЕРИАЛ — НАШ, НЕ APPLE. У Apple под карточкой лежит серый холст
 * (242,242,246), и слой создаётся разницей. Серый холст был испробован на живом
 * приложении и ОТКЛОНЁН основателем 18.07.2026: «всё превратилось в убожество,
 * возвращай белый фоном везде». Причина не во вкусе: у Apple под серым лежат
 * списки настроек, у нас — Божества, алтари и книги, и серая подложка их гасит.
 * Поэтому холст БЕЛЫЙ, а группа отделяется мягкой тенью `--shadow-card`.
 * Геометрия при этом остаётся замером: она объективна, её менять не за что.
 *
 * ЧТО ЗАПРЕЩЕНО (ЗКН-Д018, гейт `tools/surface-lint.py`):
 *   · обводка вокруг карточки группы — это язык веб-формы, слой держит тень;
 *   · радиус группы мельче 20 — на iOS 26 карточка мягкая, не «таблица»;
 *   · разделитель 0.5px — у Apple он 1px и врезан с ОБЕИХ сторон;
 *   · свой велосипед строки списка вместо <Row>.
 */
import { tx } from "../i18n";
import type { CSSProperties, KeyboardEvent, ReactNode } from "react";

const FONT = "var(--font-text)";
/** Роль типографики §3.2 целиком: кегль, интерлиньяж, трекинг и семейство. */
function typeStyle(role: "body" | "subhead" | "footnote" | "caption2"): CSSProperties {
  const display = false;
  return {
    fontFamily: display ? "var(--font-display)" : "var(--font-text)",
    fontSize: `var(--text-${role})`,
    lineHeight: `var(--lh-${role})`,
    letterSpacing: `var(--ls-${role})`,
  };
}

const INK = "var(--color-label)";
const INK2 = "var(--color-label-2)";
const INK3 = "var(--color-label-3)";

/* ─────────────────────────── знаки ─────────────────────────── */

/**
 * Шеврон строки — путь 5.67 × 9.67, штрих 1.33 (📐 5.22 · 5.24).
 *
 * В стандарте лежали ДВА числа: 7 × 12 (ЗКН-Д018) и 5.67 × 9.67 (замер). Это не
 * противоречие, а один знак, померенный дважды: 5.67 × 9.67 — ПУТЬ, 7 × 12 —
 * ГАБАРИТ со штрихом (5.67 + 1.33 = 7.0, 9.67 + 1.33 = 11.0). Прежняя версия
 * попадала в габарит неверным разложением: путь 5.0 × 10.2 при штрихе 1.9 — то
 * есть 5.7 физических пикселя, а §5.22 говорит, что штрих квантуется и бывает
 * только 3 или 4 пикселя. Промежуточных значений нет.
 */
export function Chevron({ color = INK3 }: { color?: string }) {
  return (
    <svg width="7" height="11" viewBox="0 0 7 11" fill="none" aria-hidden
      style={{ flexShrink: 0, color }}>
      <path d="M0.665 0.665 6.335 5.5l-5.67 4.835" stroke="currentColor" strokeWidth="1.33"
        strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Галочка выбора — акцент (iOS: выбранный пункт списка). */
export function Checkmark({ color = "var(--color-gold-deep)" }: { color?: string }) {
  return (
    <svg width="16" height="14" viewBox="0 0 16 14" fill="none" aria-hidden style={{ flexShrink: 0, color }}>
      <path d="M1.6 7.4 5.6 11.6 14.4 1.9" stroke="currentColor" strokeWidth="2.2"
        strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* ─────────────────────────── холст ─────────────────────────── */

/**
 * Холст сгруппированного экрана. Выносится на всю ширину листа приложения
 * (оболочка даёт 16px padding — здесь он снимается отрицательным полем) и
 * красится в цвет группы, чтобы белые карточки читались как СЛОЙ.
 */
export function GroupedCanvas({ children, top = 12 }: { children: ReactNode; top?: number }) {
  return (
    <div style={{
      /* ХОЛСТ ДОХОДИТ ДО КРАЁВ ЭКРАНА, а не до краёв контента: шелл кладёт
         padding 16/16/--content-bottom, и холст ровно на столько же выходит
         обратно. Числа не дублируются — берутся те же токены, поэтому смена
         воздуха шелла не оставит серую полосу по низу. */
      margin: "-16px -16px calc(-1 * (var(--content-bottom) + var(--player-extra)))",
      padding: `${top}px 0 calc(var(--content-bottom) + var(--player-extra) + env(safe-area-inset-bottom))`,
      minHeight: "calc(100dvh - 56px)",
      background: "var(--color-canvas)",
      fontFamily: FONT,
    }}>
      {children}
    </div>
  );
}

/** Заголовок группы: 15px, Title Case, серый, врезка 32 от края экрана. */
export function GroupHeader({ title, action }: {
  title: string; action?: { label: string; onClick: () => void };
}) {
  return (
    <div style={{
      display: "flex", alignItems: "baseline", justifyContent: "space-between",
      gap: 12, padding: "0 calc(var(--inset-card) + var(--inset-row))", margin: "0 0 8px",
    }}>
      <span style={{ fontFamily: 'var(--font-text)', fontSize: 'var(--text-subhead)', lineHeight: 'var(--lh-subhead)', letterSpacing: 'var(--ls-subhead)', fontWeight: 400, color: INK2,}}>
        {title}
      </span>
      {action && (
        <button type="button" onClick={action.onClick}
          style={{ background: "none", border: "none", padding: 0, cursor: "pointer",
            fontFamily: 'var(--font-text)', fontSize: 'var(--text-subhead)', lineHeight: 'var(--lh-subhead)', letterSpacing: 'var(--ls-subhead)', fontWeight: 600, color: "var(--color-gold-deep)",
            WebkitTapHighlightColor: "transparent" }}>
          {action.label}
        </button>
      )}
    </div>
  );
}

/**
 * Карточка группы. Белая (в тёмной — #2C2C2E), радиус 24, БЕЗ ОБВОДКИ.
 * Между группами — 35px воздуха (ставит `<Groups>`).
 *
 * СЛОЙ ДЕРЖИТ МАТЕРИАЛ, А НЕ СЕРЫЙ ФОН (ЗКН-Д018). У Apple карточка читается
 * разницей с серым холстом; у нас холст белый — под ним лежат Божества, алтари
 * и книги, и серая подложка их гасит. Поэтому группа отделяется мягкой тенью:
 * плотной и короткой (список настроек не парит над страницей). Обводка запрещена —
 * линия по периметру превращает группу в таблицу и читается как веб-форма.
 */
export function Group({ header, action, footer, children }: {
  header?: string; action?: { label: string; onClick: () => void };
  footer?: ReactNode; children: ReactNode;
}) {
  return (
    <section>
      {header && <GroupHeader title={header} action={action} />}
      {/* Класс `sq` несёт ФОРМУ угла: дуга по умолчанию, суперэллипс n≈2.5 там,
          где браузер умеет `corner-shape` (📐 4.2 — точнее дуги во всех девяти
          продуктах). Радиус задаётся классом, поэтому здесь его нет. */}
      <div className="sq" style={{
        margin: "0 var(--inset-card)",
        background: "var(--color-card)",
        boxShadow: "var(--shadow-group)",
        overflow: "hidden",
      }}>
        {children}
      </div>
      {footer && (
        <p style={{
          margin: "8px calc(var(--inset-card) + var(--inset-row)) 0", fontFamily: 'var(--font-text)', fontSize: 'var(--text-footnote)', lineHeight: 'var(--lh-footnote)', letterSpacing: 'var(--ls-footnote)', color: INK2,
        }}>
          {footer}
        </p>
      )}
    </section>
  );
}

/** Вертикальный ритм между группами — 35px (замер iOS 26.5). */
export function Groups({ children }: { children: ReactNode }) {
  return <div style={{ display: "flex", flexDirection: "column", gap: "var(--gap-group)" }}>{children}</div>;
}

/**
 * Разделитель строк: 1px, врезан слева по началу содержимого, справа — на 16.
 *
 * В стандарте врезок ТРИ (§5.19): 32 под знаком, 44 под текстом без знака, 68.7
 * под плиткой иконки — врезка есть СЛЕДСТВИЕ строки, а не константа. У нас семья
 * схлопывается в одно число, и это не упрощение: ЗКН-Д024 убрал из строк иконки и
 * плитки вовсе, поэтому содержимое всегда начинается на 16, и все три случая
 * сводятся к одному. Вернётся иконка в строку — вернётся и семья.
 */
export function Separator({ inset = 16 }: { inset?: number }) {
  return (
    <div aria-hidden style={{
      height: 1, background: "var(--color-separator)",
      marginLeft: inset, marginRight: "var(--inset-row)",
    }} />
  );
}

/**
 * ШАПКА ЛИЧНОСТИ — портрет, имя, подписи. Не строка списка, а ПРИСУТСТВИЕ.
 *
 * Кабинет открывали и видели строку контакта: кружок 52 и две строчки текста.
 * Экран «про меня» начинался как чужой список. В листе «Apple Account» сверху
 * крупный портрет и имя большим кеглем — и экран сразу твой. Замер iOS 26.5:
 * портрет 88, имя титульным кеглем, подписи 15 серым, центр, воздух под 26.
 */
export function IdentityHeader({ avatar, name, sacred, subtitle, onClick }: {
  avatar: ReactNode; name: string; sacred?: string; subtitle?: string; onClick?: () => void;
}) {
  const inner = (
    <>
      <span style={{
        display: "grid", placeItems: "center", width: 88, height: 88, margin: "0 auto",
        borderRadius: "50%",
        /* ЗКН-Д024 — МОНОГРАММА ТИХАЯ. Насыщенный золотой диск был самым
           громким пятном экрана и притягивал взгляд сильнее имени. Тон 16 %
           золота + тёмно-золотой знак: контраст высокий, присутствие спокойное.
           Ни тени, ни градиента — круг лежит на странице, а не парит. */
        background: "color-mix(in srgb, var(--color-gold) 16%, transparent)",
        color: "var(--color-gold-deep)", fontFamily: 'var(--font-display)', fontSize: 'var(--text-title1)', lineHeight: 'var(--lh-title1)', letterSpacing: 'var(--ls-title1)', fontWeight: 600,
      }}>{avatar}</span>
      <span style={{
        display: "block", marginTop: 13,
        fontFamily: 'var(--font-display)', fontSize: 'var(--text-title1)', lineHeight: 'var(--lh-title1)', letterSpacing: 'var(--ls-title1)', fontWeight: 700, color: "var(--color-label)",
      }}>{name}</span>
      {sacred && (
        <span style={{
          display: "block", marginTop: 3, fontFamily: 'var(--font-text)', fontSize: 'var(--text-subhead)', lineHeight: 'var(--lh-subhead)', letterSpacing: 'var(--ls-subhead)',
          fontWeight: 600, color: "var(--color-gold-deep)",
        }}>{sacred}</span>
      )}
      {subtitle && (
        <span style={{
          display: "block", marginTop: 3, fontFamily: 'var(--font-text)', fontSize: 'var(--text-subhead)', lineHeight: 'var(--lh-subhead)', letterSpacing: 'var(--ls-subhead)',
          color: "var(--color-label-2)",
        }}>{subtitle}</span>
      )}
    </>
  );
  const style: CSSProperties = {
    display: "block", width: "100%", boxSizing: "border-box",
    padding: "6px 20px 26px", textAlign: "center",
    background: "none", border: "none", font: "inherit",
    cursor: onClick ? "pointer" : "default", WebkitTapHighlightColor: "transparent",
  };
  return onClick
    ? <button type="button" onClick={onClick} style={style}>{inner}</button>
    : <div style={style}>{inner}</div>;
}

/* ПЛИТКИ ИКОНОК ЗДЕСЬ НЕТ И НЕ БУДЕТ (ЗКН-Д024).
 *
 * Она была: сначала полупрозрачно-серая (список выглядел выключенным), потом
 * цветная по образцу настроек iOS. Решение основателя 18.07.2026 — убрать
 * совсем: «не нужно цветных иконок и плашек на иконках». И это верно для НАШЕГО
 * предмета. Цветные плитки у Apple разделяют РАЗНОРОДНОЕ — звук, экран, Wi-Fi,
 * батарею, полсотни пунктов. У нас в группе две-три строки, все одного рода;
 * цвет там ничего не разделяет, а шумит. Лист «Apple Account» — тоже без плиток.
 *
 * Строка держится ТИПОГРАФИКОЙ: 17 обычным на почти-чёрном, 15 серым во второй
 * строке, значение 17 серым справа, шеврон третичным. Больше ничего не нужно.
 */

export interface RowProps {
  title: ReactNode;
  /** Вторая строка — делает строку высотой 60. */
  subtitle?: ReactNode;
  /** Значение справа (серое) — как «Never» в настройках. */
  value?: ReactNode;
  /** Свой элемент справа вместо значения (тумблер, галочка). */
  accessory?: ReactNode;
  /** Показывать шеврон (по умолчанию — да, если есть onClick). */
  chevron?: boolean;
  onClick?: () => void;
  /** Красная (деструктивная) строка — «Выйти». */
  destructive?: boolean;
  /** Заголовок по центру, без иконки — форма кнопки-строки iOS. */
  centered?: boolean;
  /** Последняя в группе — не рисует разделитель. */
  last?: boolean;
}

/**
 * Строка сгруппированного списка. 49px (одна линия, 📐 5.19) / 60px (с подписью, ⚠),
 * поле 16, плитка 29 + зазор 9, разделитель врезан по началу текста.
 */
export function Row({
  title, subtitle, value, accessory, chevron, onClick,
  destructive, centered, last,
}: RowProps) {
  const showChevron = chevron ?? (!!onClick && !accessory);
  const tone = destructive ? "var(--color-danger-text)" : INK;
  const inner = (
    <>
      <span style={{ flex: 1, minWidth: 0, textAlign: centered ? "center" : "left" }}>
        {/* ЗАГОЛОВОК СТРОКИ — 17 обычным. Не 16, не полужирным: в списке iOS
            вес несёт ИЕРАРХИЮ, а не важность каждой строки. */}
        <span style={{
          display: "block", fontFamily: 'var(--font-text)', fontSize: 'var(--text-body)', lineHeight: 'var(--lh-body)', letterSpacing: 'var(--ls-body)',
          fontWeight: centered ? 500 : 400, color: tone, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
        }}>{title}</span>
        {subtitle && (
          /* ПОДПИСЬ — 15 серым, НЕ 13. Тринадцатый кегль в строке 48 читается
             как сноска и ломает вертикальный ритм: у Apple вторая строка
             ровно на ступень ниже основной, а не на две. */
          <span style={{
            display: "block", marginTop: 1, fontFamily: 'var(--font-text)', fontSize: 'var(--text-subhead)', lineHeight: 'var(--lh-subhead)', letterSpacing: 'var(--ls-subhead)',
            color: INK2,
            overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
          }}>{subtitle}</span>
        )}
      </span>
      {value != null && (
        <span style={{
          flexShrink: 0, fontFamily: 'var(--font-text)', fontSize: 'var(--text-body)', lineHeight: 'var(--lh-body)', letterSpacing: 'var(--ls-body)', color: INK2, maxWidth: "48%", overflow: "hidden",
          textOverflow: "ellipsis", whiteSpace: "nowrap",
        }}>{value}</span>
      )}
      {accessory}
      {showChevron && <Chevron />}
    </>
  );
  const style: CSSProperties = {
    display: "flex", alignItems: "center", gap: 8, width: "100%", boxSizing: "border-box",
    minHeight: subtitle ? "var(--row-h-2)" : "var(--row-h)",
    padding: "0 var(--inset-row)",
    background: "none", border: "none", cursor: onClick ? "pointer" : "default",
    textAlign: "left", font: "inherit", color: "inherit",
    WebkitTapHighlightColor: "transparent",
  };
  return (
    <>
      {onClick
        ? <button type="button" className="tap-row" onClick={onClick} style={style}>{inner}</button>
        : <div style={style}>{inner}</div>}
      {/* Разделитель начинается ТАМ ЖЕ, ГДЕ ТЕКСТ (врезка 16 = поле строки).
          Иначе линия висит под пустотой и группа рассыпается. */}
      {!last && <Separator inset={16} />}
    </>
  );
}

/**
 * СТРОКА С МЕДИА. Три шага, промежуточных у Apple нет (📐 5.19 · 5.39):
 *
 *   `square` — квадратная миниатюра 48, строка **64**   (Files, 39 попаданий)
 *   `cover`  — книжная обложка 52 × 73.5, строка **106** (Books, пять шагов подряд)
 *
 * Обложка держит **ширину**, отпуская высоту: у книг разные пропорции блока, и
 * замер даёт 73.0 · 74.0 · 73.3 при ширине 52.0 без разброса. Этим книжная полка
 * отличается от квадратной миниатюры, где фиксированы обе стороны.
 *
 * Радиус миниатюры — **концентричность** (🍎 4.2): вложенный элемент получает
 * `R_внутр = R_внешн − отступ`, то есть 24 − 16 = 8. Одинаковый радиус у вложенных
 * углов читается как ошибка вёрстки.
 *
 * ЗКН-Д025 не отменяется: если у всех строк ОДНА И ТА ЖЕ картинка — медиа не
 * ставится вовсе, список остаётся типографическим.
 */
export function MediaRow({
  media, kind = "square", title, subtitle, value, chevron, onClick, last,
}: {
  media: ReactNode; kind?: "square" | "cover"; title: ReactNode;
  subtitle?: ReactNode; value?: ReactNode; chevron?: boolean;
  onClick?: () => void; last?: boolean;
}) {
  const cover = kind === "cover";
  const showChevron = chevron ?? !!onClick;
  const box: CSSProperties = cover
    ? { width: "var(--cover-w)", aspectRatio: `1 / var(--cover-ratio)` }
    : { width: "var(--thumb-square)", height: "var(--thumb-square)" };
  const style: CSSProperties = {
    display: "flex", alignItems: "center", gap: "var(--media-gap)",
    width: "100%", boxSizing: "border-box",
    minHeight: cover ? "var(--row-h-cover)" : "var(--row-h-media)",
    padding: "0 var(--inset-row)",
    background: "none", border: "none", cursor: onClick ? "pointer" : "default",
    textAlign: "left", font: "inherit", color: "inherit",
    WebkitTapHighlightColor: "transparent",
  };
  const inner = (
    <>
      <span aria-hidden style={{
        ...box, flexShrink: 0, overflow: "hidden",
        borderRadius: "var(--radius-thumb)", background: "var(--color-fill-1)",
        display: "grid", placeItems: "center",
      }}>{media}</span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{
          display: "block", ...typeStyle("body"),
          color: INK, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
        }}>{title}</span>
        {subtitle && (
          <span style={{
            display: "block", marginTop: 1, ...typeStyle("subhead"),
            color: INK2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
          }}>{subtitle}</span>
        )}
      </span>
      {value != null && (
        <span style={{ flexShrink: 0, ...typeStyle("subhead"), color: INK2 }}>{value}</span>
      )}
      {showChevron && <Chevron />}
    </>
  );
  return (
    <>
      {onClick
        ? <button type="button" className="tap-row" onClick={onClick} style={style}>{inner}</button>
        : <div style={style}>{inner}</div>}
      {/* Врезка разделителя — СЛЕДСТВИЕ строки: начало текста = 16 + медиа + зазор. */}
      {!last && <Separator inset={cover ? 52 + 12.5 + 16 : 48 + 12.5 + 16} />}
    </>
  );
}

/** Круглая кнопка шапки листа — 44, полупрозрачная заливка (iOS 26.5). */
export function CircleButton({ label, onClick, children }: {
  label: string; onClick: () => void; children: ReactNode;
}) {
  return (
    <button type="button" aria-label={label} onClick={onClick} className="tap-press"
      style={{
        flexShrink: 0, width: "var(--control-circle)", height: "var(--control-circle)",
        borderRadius: "50%", border: "none", display: "grid", placeItems: "center",
        background: "var(--color-fill-1)", color: INK, cursor: "pointer",
        WebkitTapHighlightColor: "transparent",
      }}>
      {children}
    </button>
  );
}
/** Тумблер iOS — 51×31. */
export function Toggle({ on, busy, onToggle, tint = "var(--color-gold)" }: {
  on: boolean; busy?: boolean; onToggle: () => void; tint?: string;
}) {
  return (
    <button type="button" role="switch" aria-checked={on} disabled={busy} onClick={onToggle}
      style={{
        flexShrink: 0, width: 51, height: 31, borderRadius: "var(--radius-pill)", border: "none",
        position: "relative", cursor: busy ? "default" : "pointer", opacity: busy ? 0.6 : 1,
        background: on ? tint : "var(--color-fill-2)", transition: "background .2s",
        WebkitTapHighlightColor: "transparent",
      }}>
      <span style={{
        position: "absolute", top: 2, left: on ? 22 : 2, width: 27, height: 27, borderRadius: "50%",
        background: "var(--color-brand-white)", boxShadow: "0 1px 3px rgba(0,0,0,0.3)", transition: "left .2s",
      }} />
    </button>
  );
}

/* ─────────────────────────── строка поиска ─────────────────────────── */

/**
 * Строка поиска — ЭТАЛОН APP STORE (ЗКН-Д019, замер по скриншоту):
 * капсула высотой 38, врезка 20 от края, заливка цвета карточки, БЕЗ обводки,
 * читается мягкой тенью; лупа 14 слева на отступе 13; подпись 17 серым.
 */
export function SearchField({ value, onChange, placeholder, inputRef, onKeyDown, onClear, autoFocus }: {
  value: string; onChange: (v: string) => void; placeholder: string;
  inputRef?: (el: HTMLInputElement | null) => void;
  onKeyDown?: (e: KeyboardEvent<HTMLInputElement>) => void;
  onClear?: () => void; autoFocus?: boolean;
}) {
  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 6, boxSizing: "border-box",
      height: "var(--search-h)", padding: "0 13px",
      background: "var(--color-card)", borderRadius: "var(--radius-pill)",
      boxShadow: "var(--shadow-search)",
    }}>
      {/* Лупа 14 на отступе 13 (📐 5.4). Штрих 1.33 = ровно 4 физических пикселя:
          §5.22 — штрих квантуется, бывает только 3 или 4, промежуточных нет.
          Прежние 1.9 давали 5.7 px — та же ошибка, что была у шеврона. */}
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden style={{ flexShrink: 0, color: INK2 }}>
        <circle cx="5.95" cy="5.95" r="4.6" stroke="currentColor" strokeWidth="1.33" />
        <path d="M9.3 9.3 12.9 12.9" stroke="currentColor" strokeWidth="1.33" strokeLinecap="round" />
      </svg>
      <input
        ref={inputRef} value={value} onChange={(e) => onChange(e.target.value)} onKeyDown={onKeyDown}
        placeholder={placeholder} inputMode="search" autoFocus={autoFocus}
        style={{
          flex: 1, minWidth: 0, border: "none", outline: "none", background: "transparent", fontFamily: 'var(--font-text)', fontSize: 'var(--text-body)', lineHeight: 'var(--lh-body)', letterSpacing: 'var(--ls-body)', color: INK, padding: 0,
        }} />
      {value && onClear && (
        <button type="button" aria-label={tx("Очистить")} onClick={onClear}
          // Круг остаётся 18 и на прежнем месте; 44 точки принадлежат кнопке,
          // не накладываются на поле ввода. Половина разницы уходит в правую врезку.
          // Нижний край остаётся на границе капсулы, чтобы следующий ряд не перехватывал касание.
          style={{ flexShrink: 0, display: "grid", placeItems: "center",
            width: "var(--control-circle)", height: "var(--control-circle)",
            marginInlineEnd: "calc(9px - var(--control-circle) / 2)", padding: 0,
            position: "relative", top: "calc((var(--search-h) - var(--control-circle)) / 2)",
            border: "none", borderRadius: 0, background: "transparent",
            color: "var(--color-card)", cursor: "pointer", WebkitTapHighlightColor: "transparent" }}>
          <span aria-hidden style={{ display: "grid", placeItems: "center", width: 18, height: 18,
            borderRadius: "50%", background: "var(--color-label-3)",
            position: "relative", top: "calc((var(--control-circle) - var(--search-h)) / 2)" }}>
            <svg width="9" height="9" viewBox="0 0 10 10" fill="none" aria-hidden>
              <path d="M1.6 1.6l6.8 6.8M8.4 1.6l-6.8 6.8" stroke="currentColor" strokeWidth="1.33" strokeLinecap="round" />
            </svg>
          </span>
        </button>
      )}
    </div>
  );
}

/* ─────────────────────────── лист ─────────────────────────── */

/**
 * Лист iOS 26.5: холст группы, крупный радиус сверху, слева — заголовок,
 * справа — круглая кнопка закрытия 44. Внутри живут те же группы.
 */
export function Sheet({ title, onClose, children, action }: {
  title: string; onClose: () => void; children: ReactNode;
  action?: { label: string; onClick: () => void; disabled?: boolean };
}) {
  return (
    <div
      style={{ position: "fixed", inset: 0, zIndex: 1300, display: "flex", flexDirection: "column",
        justifyContent: "flex-end", background: "rgba(0,0,0,0.4)" }}
      onClick={onClose} role="dialog" aria-modal="true" aria-label={title}>
      {/* ЛИСТ САМ ЯВЛЯЕТСЯ ПОВЕРХНОСТЬЮ (📐 5.16, подтверждено на Books с.3, 7).
          Поэтому холст листа — не чёрный, а #1C1C1E, а карточка НА нём поднимается
          на ступень выше, чем карточка на главном экране: #2C2C2E против #1C1C1E.
          Ступень задаётся переопределением токена на поддереве, поэтому `Group`
          внутри листа не знает, что он в листе, и остаётся одним компонентом. */}
      <div onClick={(e) => e.stopPropagation()} style={{
        background: "var(--color-bg-2)",
        ["--color-card" as string]: "var(--color-bg-3)",
        ["--color-canvas" as string]: "var(--color-bg-2)",
        borderTopLeftRadius: 40, borderTopRightRadius: 40,
        width: "100%", maxWidth: "var(--sheet-max)", margin: "0 auto", maxHeight: "92dvh",
        display: "flex", flexDirection: "column", overflow: "hidden", fontFamily: FONT,
      }}>
        <div style={{
          flexShrink: 0, display: "flex", alignItems: "center", gap: 12,
          padding: "14px var(--inset-card) 10px",
        }}>
          <h2 style={{
            flex: 1, minWidth: 0, margin: 0,
            fontFamily: 'var(--font-display)', fontSize: 'var(--text-title1)', lineHeight: 'var(--lh-title1)', letterSpacing: 'var(--ls-title1)', fontWeight: 700, color: INK,
          }}>{title}</h2>
          {/* ЗКН-Д022 — ОДНА КНОПКА ЗАКРЫТИЯ, А НЕ ДВЕ. В листе профиля рядом
              стояли «Готово» и крестик: два способа уйти, и непонятно, какой
              сохраняет. У Apple либо подтверждающее действие, либо крестик. */}
          {action ? (
            <button type="button" onClick={action.onClick} disabled={action.disabled}
              style={{ flexShrink: 0, background: "none", border: "none", padding: "0 4px", cursor: "pointer", fontFamily: 'var(--font-text)', fontSize: 'var(--text-body)', lineHeight: 'var(--lh-body)', letterSpacing: 'var(--ls-body)', fontWeight: 600,
                color: "var(--color-gold-deep)", opacity: action.disabled ? 0.5 : 1,
                WebkitTapHighlightColor: "transparent" }}>
              {action.label}
            </button>
          ) : (
            <CircleButton label={tx("Закрыть")} onClick={onClose}>
              <svg width="17" height="17" viewBox="0 0 18 18" fill="none" aria-hidden>
                <path d="M3 3l12 12M15 3L3 15" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
              </svg>
            </CircleButton>
          )}
        </div>
        <div style={{
          flex: 1, minHeight: 0, overflowY: "auto", WebkitOverflowScrolling: "touch",
          padding: "6px 0 calc(28px + env(safe-area-inset-bottom))",
        }}>
          {children}
        </div>
      </div>
    </div>
  );
}
