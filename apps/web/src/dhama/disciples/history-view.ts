// @ts-nocheck
/** Одна безопасная разметка хронологии для обоих списков; также вкладывается в клиент. */
export function renderHistory(history, words) {
  const esc = (x) => String(x).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
  if (!history?.rows?.length) return `<p class="history-empty">${esc(words.unknown)}</p>`;
  return `<section class="disciple-history"><h3>${esc(words.chronology)}</h3><ol>${history.rows.map((e)=>`<li><div class="history-heading"><span class="history-date">${esc(e.date)}</span><h4>${esc(e.title)}</h4></div>${e.badges.map(b=>`<p class="history-badge">${esc(b)}</p>`).join("")}<p>${esc(e.summary)}</p>${e.details.length?`<dl class="history-fields">${e.details.map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>`:""}<div class="history-sources">${e.sources.map((s,i)=>`<a href="${esc(s.url)}" title="${esc(s.title)}">${esc(words.source)} ${i+1}<span aria-hidden="true"> ↗</span></a>`).join("")}</div></li>`).join("")}</ol>${history.route?`<a class="history-profile" href="${esc(history.route)}">${esc(words.readProfile)} <span aria-hidden="true">›</span></a>`:""}</section>`;
}
