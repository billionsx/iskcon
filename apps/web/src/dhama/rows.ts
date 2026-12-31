/** Ряды, которые листаются вбок. По-арабски ряд идёт справа налево, и браузер считает его прокрутку от нуля в минус. */
export const gone = (el: Element) => Math.abs(el.scrollLeft);
/** Куда идёт «дальше»: 1 вправо, −1 влево. */
export const side = (el: Element) => (getComputedStyle(el).direction === "rtl" ? -1 : 1);
