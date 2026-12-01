// The window frame every page shares: title bar, menu bar, system toolbar
// with command field, screen title, application toolbar, work area, status
// bar, footer and the help dialog.
import { BRAND, FOOTER_NOTE, SYSTEM_FIELDS, LANGUAGE_NAME, LANGS, T, t } from '../i18n.mjs';
import { esc, plain, pagePath, rel } from './html.mjs';
import { icon, messageIcon } from './icons.mjs';

const MAX_TITLE = 70;

// Document title: "<page> – <brand>", never starting with "SAP", at most 70
// characters (html-validate long-title).
export function docTitle(page, lang) {
  const suffix = T.pageTitleSuffix[lang];
  page = plain(page);
  let title = page ? `${page} – ${suffix}` : BRAND[lang];
  if (/^SAP/i.test(title)) {
    title = `${suffix}: ${page}`;
  }
  if (title.length > MAX_TITLE) {
    title = /^SAP/i.test(page) ? `${suffix}: ${page}` : page;
  }
  return title.length > MAX_TITLE ? `${title.slice(0, MAX_TITLE - 1)}…` : title;
}

// The page as it exists in every language: hreflang alternates and the
// language switch. x-default points to the root chooser for the home page,
// otherwise to the German page (the default language).
function alternates(here, lang, key) {
  const links = LANGS.map((l) => `<link rel="alternate" hreflang="${l}" href="${esc(rel(here, pagePath(l, key)))}">`);
  const def = key.type === 'home' ? pagePath('de', { type: 'root' }) : pagePath('de', key);
  links.push(`<link rel="alternate" hreflang="x-default" href="${esc(rel(here, def))}">`);
  return links.join('\n');
}

function languageSwitch(here, lang, key) {
  return LANGS.map((l) =>
    l === lang
      ? `<span class="lang-current" title="${esc(LANGUAGE_NAME[l])}">${l.toUpperCase()}</span>`
      : `<a class="lang-switch" href="${esc(rel(here, pagePath(l, key)))}" hreflang="${l}" lang="${l}" aria-label="${esc(T.langSwitch[lang])}">${l.toUpperCase()}</a>`,
  ).join('');
}

function menuBar(here, lang) {
  const items = [
    ['menuInstant', 'menuInstantHint', { type: 'cases' }],
    ['menuGoto', 'menuGotoHint', { type: 'apis' }],
    ['menuSystem', 'menuSystemHint', { type: 'meas' }],
    ['menuHelp', 'menuHelpHint', { type: 'misc' }],
  ];
  const li = items.map(([text, hint, key]) => {
    const target = pagePath(lang, key);
    const current = target === here ? ' aria-current="page"' : '';
    return `<li><a href="${esc(rel(here, target))}" title="${esc(T[hint][lang])}"${current}>${esc(T[text][lang])}</a></li>`;
  });
  return `<nav class="menu-bar" aria-label="${esc(T.menuBar[lang])}">
<button type="button" class="menu-toggle" aria-expanded="false" aria-controls="menu-list">${icon('menu')}<span>${esc(T.menuButton[lang])}</span></button>
<ul class="menu-list" id="menu-list">
${li.join('\n')}
</ul>
</nav>`;
}

// One icon button of the system toolbar. `fkey` is the function key it
// stands for (data-fkey), named in the aria-label.
function toolButton({ name, fn, fkey, label, disabled }, lang) {
  const attrs = [
    'type="button"',
    'class="tool-button"',
    `data-fn="${fn}"`,
    fkey ? `data-fkey="${fkey}"` : '',
    disabled ? 'disabled' : '',
    `aria-label="${esc(disabled ? `${label} (${T.notAvailable[lang]})` : label)}"`,
    `title="${esc(disabled ? `${label}: ${T.notAvailable[lang]}` : label)}"`,
  ].filter(Boolean);
  return `<button ${attrs.join(' ')}>${icon(name)}</button>`;
}

function systemToolbar(here, lang, ctx, isHome) {
  const options = ctx.okIndex
    .map((e) => `<option value="${esc(e.id)}" data-href="${esc(rel(here, pagePath(lang, e.key)))}">${esc(e.label[lang])}</option>`)
    .join('\n');
  const b = (o) => toolButton(o, lang);
  return `<div class="system-toolbar" role="toolbar" aria-label="${esc(T.systemToolbar[lang])}">
<div class="ok-code-box">
${b({ name: 'check', fn: 'enter', label: T.enter[lang] })}
<label class="visually-hidden" for="ok-code">${esc(T.okCodeLabel[lang])}</label>
<input class="ok-code" id="ok-code" type="text" list="ok-codes" autocomplete="off" spellcheck="false" autocapitalize="none" placeholder="${esc(T.okCodePlaceholder[lang])}" data-msg-unknown="${esc(T.okCodeUnknown[lang])}" data-help="${esc(T.helpOkCode[lang])}">
<datalist id="ok-codes">
${options}
</datalist>
</div>
<div class="tool-group">
${b({ name: 'save', fn: 'save', label: T.save[lang], disabled: true })}
${b({ name: 'back', fn: 'back', fkey: 'F3', label: T.back[lang], disabled: isHome })}
${b({ name: 'exit', fn: 'exit', fkey: 'Shift+F3', label: T.exit[lang] })}
${b({ name: 'cancel', fn: 'cancel', fkey: 'F12', label: T.cancel[lang] })}
${b({ name: 'print', fn: 'print', label: T.print[lang] })}
${b({ name: 'find', fn: 'find', label: T.find[lang], disabled: true })}
${b({ name: 'help', fn: 'help', fkey: 'F1', label: T.help[lang] })}
</div>
</div>`;
}

function statusBar(here, lang, key) {
  const fields = SYSTEM_FIELDS.map(
    (f) => `<span class="system-field" title="${esc(f.label[lang])}"><span class="visually-hidden">${esc(f.label[lang])}: </span>${esc(f.value)}</span>`,
  ).join('\n');
  const data = ['E', 'W', 'S'].map((k) => `data-word-${k.toLowerCase()}="${esc(T[`msg${k}`][lang])}"`).join(' ');
  return `<div class="status-bar">
<div class="message" id="meldung" role="status" ${data}><span class="msg-icons">${messageIcon('E')}${messageIcon('W')}${messageIcon('S')}</span><span class="msg-text"></span></div>
<div class="system-fields">
${fields}
<span class="lang-box">${languageSwitch(here, lang, key)}</span>
</div>
</div>`;
}

function helpDialog(lang, helpText) {
  return `<dialog class="sap-dialog" id="hilfe" aria-labelledby="hilfe-titel">
<h2 class="dialog-title" id="hilfe-titel">${icon('help')}<span>${esc(T.helpTitle[lang])}</span></h2>
<p class="dialog-text" id="hilfe-text" data-default="${esc(helpText)}">${esc(helpText)}</p>
<div class="dialog-buttons"><button type="button" class="push-button" data-fn="close-dialog">${icon('check')}<span>${esc(T.helpClose[lang])}</span></button></div>
</dialog>`;
}

// opts: { lang, key, heading, title, description, appToolbar, body, ctx, help,
//         scripts (extra module files at the site root), dialogs (HTML) }
export function renderPage(opts) {
  const { lang, key, heading, ctx } = opts;
  const here = pagePath(lang, key);
  const isHome = key.type === 'home';
  const home = rel(here, pagePath(lang, { type: 'home' }));
  const asset = (f) => esc(rel(here, f));
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(docTitle(opts.title ?? heading, lang))}</title>
<meta name="description" content="${esc(opts.description ?? BRAND[lang])}">
${alternates(here, lang, key)}
<link rel="stylesheet" href="${asset('style.css')}">
<script type="module" src="${asset('window.mjs')}"></script>
${(opts.scripts ?? []).map((f) => `<script type="module" src="${asset(f)}"></script>`).join('\n')}
</head>
<body data-page="${key.type}" data-home="${esc(home)}">
<a class="skip-link" href="#inhalt">${esc(T.skip[lang])}</a>
<div class="window">
<header class="title-bar">
<span class="title-icon">${icon('screen')}</span>
<a class="brand" href="${esc(home)}">${esc(BRAND[lang])}</a>
<span class="window-controls">${icon('minimise')}${icon('maximise')}${icon('close')}</span>
</header>
${menuBar(here, lang)}
${systemToolbar(here, lang, ctx, isHome)}
<main class="screen" id="inhalt">
<h1 class="screen-title">${esc(heading)}</h1>
<div class="app-toolbar" role="toolbar" aria-label="${esc(T.appToolbar[lang])}">
${opts.appToolbar ?? ''}
</div>
<div class="work-area">
${opts.body}
</div>
</main>
${statusBar(here, lang, key)}
</div>
${pageFooter([lang])}
${helpDialog(lang, opts.help ?? t('helpPage', lang))}
${opts.dialogs ?? ''}
</body>
</html>
`;
}

// Footer with the short "unofficial homage" note and licences, in the given languages
// (the root page shows both).
export function pageFooter(langs) {
  const lines = langs.map((l) => {
    const attr = langs.length > 1 ? ` lang="${l}"` : '';
    return `<p${attr}>${esc(FOOTER_NOTE[l])}</p>
<p${attr}>${esc(T.footerLicence[l])} <a class="footer-link" href="https://creativecommons.org/licenses/by/4.0/" hreflang="en">${esc(T.footerLicenceLink[l])}</a></p>`;
  });
  return `<footer class="page-footer">
${lines.join('\n')}
</footer>`;
}

// A link that looks like a push button of the application toolbar.
export function pushLink(here, lang, key, text, iconName) {
  return `<a class="push-button" href="${esc(rel(here, pagePath(lang, key)))}">${iconName ? icon(iconName) : ''}<span>${esc(text)}</span></a>`;
}
