// Pages with fixed content: misconceptions (with the key bindings), how it
// was measured, and the root page that picks the language.
import { T, t, REPO_URL, BRAND, TRADEMARK, LANGS, LANGUAGE_NAME, KEY_BINDINGS, MISCONCEPTIONS } from '../i18n.mjs';
import { esc, fmt, pagePath, rel } from './html.mjs';
import { renderPage, pushLink, pageFooter } from './frame.mjs';
import { alvTable } from './results.mjs';

const homeLink = (here, lang) => pushLink(here, lang, { type: 'home' }, T.toHome[lang], 'back');

export function miscPage(lang, ctx) {
  const key = { type: 'misc' };
  const here = pagePath(lang, key);
  const items = MISCONCEPTIONS.map((m, i) => {
    const cases = m.cases.map((id) => ctx.casesById.get(id)).filter(Boolean);
    const links = cases.length === 0
      ? ''
      : `\n<p><span class="field-label">${esc(T.miscCases[lang])}:</span> ${cases
        .map((c) => `<a href="${esc(rel(here, pagePath(lang, { type: 'case', id: c.id })))}">${esc(c.name[lang])}</a> <code>${esc(c.id)}</code>`)
        .join(', ')}</p>`;
    return `<section class="group-box" aria-labelledby="h-falle-${i + 1}">
<h2 class="group-title" id="h-falle-${i + 1}">${fmt(m.title[lang])}</h2>
<p><span class="field-label">${esc(T.miscContext[lang])}:</span> ${fmt(m.context[lang])}</p>
<p>${fmt(m.body[lang])}</p>${links}
</section>`;
  });
  const keyRows = KEY_BINDINGS.map((k) => `<tr><th scope="row"><kbd>${esc(k.key)}</kbd></th><td>${esc(k.fn[lang])}</td><td>${esc(k.where[lang])}</td></tr>`);
  const head = ['colKey', 'colFunction', 'colWhere'].map((c) => `<th scope="col">${esc(T[c][lang])}</th>`).join('');
  const keys = `<section class="group-box" id="tastenbelegung" aria-labelledby="h-tasten">
<h2 class="group-title" id="h-tasten">${esc(T.keysHeading[lang])}</h2>
<p>${esc(T.keysIntro[lang])}</p>
${alvTable(T.keysHeading[lang], head, [`<tbody>\n${keyRows.join('\n')}\n</tbody>`], lang)}
</section>`;
  const body = `<p class="intro">${esc(T.miscIntro[lang])}</p>
${items.join('\n')}
${keys}`;
  return renderPage({ lang, key, heading: T.miscTitle[lang], appToolbar: homeLink(here, lang), body, ctx });
}

const shownSetting = (v, lang) => (v === '' ? esc(T.empty[lang]) : `<code>${esc(v)}</code>`);

export function measPage(lang, ctx) {
  const key = { type: 'meas' };
  const here = pagePath(lang, key);
  const { measured } = ctx.casesJson;
  const runs = measured.map((m) => {
    const rows = [
      ['measProduct', esc(ctx.runLabel.get(m.run))],
      ['measRelease', esc(m.release)],
      ['measKernel', esc(m.kernel)],
      ['measDb', esc(m.db)],
      ['measDate', esc(m.date)],
      ['measSystemZone', shownSetting(m.tzone_system, lang)],
      ['measUserZone', shownSetting(m.user_tzone, lang)],
      ['measDstParam', shownSetting(m.dst_param, lang)],
    ];
    const id = `lauf-${m.run}`;
    return `<section class="group-box" id="${esc(id)}" aria-labelledby="h-${esc(id)}">
<h2 class="group-title" id="h-${esc(id)}">${esc(t('measRun', lang, m.run, ctx.runLabel.get(m.run)))}</h2>
<dl class="attr-list">
${rows.map(([k, v]) => `<div class="attr-row"><dt>${fmt(T[k][lang])}</dt><dd>${v}</dd></div>`).join('\n')}
</dl>
</section>`;
  });
  const body = `<p class="intro">${fmt(runs.length > 0 ? T.measIntro[lang] : T.measIntroNone[lang])}</p>
<section class="group-box" aria-labelledby="h-wie">
<h2 class="group-title" id="h-wie">${esc(T.measHowHeading[lang])}</h2>
<p>${fmt(T.measHow[lang])}</p>
<p><a href="${esc(`${REPO_URL}/tree/main/src`)}">${esc(T.measPackage[lang])}</a></p>
</section>
${runs.length === 0 ? `<p class="message-line">${esc(T.measNone[lang])}</p>` : runs.join('\n')}
<p>${esc(T.measData[lang])} <a href="${esc(rel(here, 'cases.json'))}"><code>cases.json</code></a></p>
<p class="field-hint">${esc(TRADEMARK[lang])}</p>`;
  return renderPage({ lang, key, heading: T.measTitle[lang], appToolbar: homeLink(here, lang), body, ctx });
}

// site/index.html: sends the browser to its language (default German) and
// shows a plain link list when JavaScript is off.
export function rootPage() {
  const here = pagePath('de', { type: 'root' });
  const alt = LANGS.map((l) => `<link rel="alternate" hreflang="${l}" href="${esc(rel(here, pagePath(l, { type: 'home' })))}">`);
  alt.push(`<link rel="alternate" hreflang="x-default" href="${esc(rel(here, here))}">`);
  const links = LANGS.map((l) => `<li><a class="push-button" href="${esc(rel(here, pagePath(l, { type: 'home' })))}" hreflang="${l}" lang="${l}">${esc(LANGUAGE_NAME[l])}: ${esc(BRAND[l])}</a></li>`);
  return `<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(BRAND.de)}</title>
<meta name="description" content="${esc(BRAND.de)} / ${esc(BRAND.en)}">
${alt.join('\n')}
<link rel="stylesheet" href="style.css">
<script>
(function () {
  var langs = navigator.languages || [navigator.language || ''];
  var pick = 'de';
  for (var i = 0; i < langs.length; i++) {
    var l = String(langs[i]).slice(0, 2).toLowerCase();
    if (l === 'de' || l === 'en') { pick = l; break; }
  }
  location.replace(pick + '/index.html');
})();
</script>
</head>
<body class="root-page">
<main class="window root-window" id="inhalt">
<h1 class="title-bar root-title">${esc(BRAND.de)} <span lang="en">/ ${esc(BRAND.en)}</span></h1>
<div class="work-area">
<p>${esc(T.rootChoose.de)} <span lang="en">/ ${esc(T.rootChoose.en)}</span></p>
<ul class="root-links">
${links.join('\n')}
</ul>
</div>
</main>
${pageFooter(LANGS)}
</body>
</html>
`;
}
