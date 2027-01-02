/**
 * КНИГИ ШРИЛЫ ПРАБХУПАДЫ на сайте Махабхава Дхамы (29.12.2026).
 * Слово владельца: «интерфейс для мобильных у нас есть уже в ISKCON ONE LOVE… Мы же будем его использовать, а для MacBook и iPad ты уже
 * этот интерфейс перелистаешь по стандартам apple.com»; «ограничить к другим сервисам… но книги уже будут доступны с закладками,
 * с PDF-печатью и всем остальным». Своя точка входа (library.html): остальных служб приложения в ней нет вовсе.
 */
import "./shell";
import "../ui/globals.css";
import "../styles.css";
import "../dhama/standard.css";
import "./library.css";
import "../dhama/search-field.css";

/* Сайт чёрный при любой теме системы и любом сохранённом выборе: светлая версия не показывается, пока владелец к ней не вернётся. */
document.documentElement.setAttribute("data-theme", "dark");
void import("./LibraryApp").then((m) => m.start(document.getElementById("root")!)).catch(() => (window as { __lost?: () => void }).__lost?.());
