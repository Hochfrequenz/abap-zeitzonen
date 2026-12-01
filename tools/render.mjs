// Renders the bilingual static site from a merged cases.json object.
//
// renderSite(casesJson, outDir) writes, per language L in {de, en}:
//   L/index.html, L/api/index.html, L/api/<api>.html,
//   L/<fall|case>/index.html, L/<fall|case>/<case>.html,
//   L/<missverstaendnisse|misconceptions>.html, L/<messung|measurement>.html
// plus index.html (language chooser), cases.json and the browser assets from
// site-src/ (*.mjs, *.css), sitemap.xml (all pages, both languages, with
// hreflang alternates) and robots.txt. Returns the written paths.
//
// Modules: render/html.mjs (escaping, paths), render/icons.mjs (SVG),
// render/frame.mjs (window frame), render/results.mjs (cells, tables),
// render/pages-data.mjs (home, APIs, cases), render/pages-info.mjs
// (misconceptions, measurement, root).
import { mkdirSync, writeFileSync, readdirSync, copyFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LANGS } from './i18n.mjs';
import { pagePath } from './render/html.mjs';
import { runLabels } from './render/results.mjs';
import { homePage, apiOverviewPage, apiPage, caseOverviewPage, casePage } from './render/pages-data.mjs';
import { miscPage, measPage, rootPage } from './render/pages-info.mjs';

const SITE_SRC = fileURLToPath(new URL('../site-src/', import.meta.url));
// Public base URL of the site (GitHub Pages); override with SITE_BASE_URL.
export const DEFAULT_BASE_URL = 'https://hochfrequenz.github.io/abap-zeitzonen/';
const SAFE_ID = /^[A-Za-z0-9_-]+$/;

// Ids become file names and URL parts: only letters, digits, _ and -, and
// unique even on a case-insensitive file system.
function checkIds(kind, ids) {
  const seen = new Set();
  for (const id of ids) {
    if (!SAFE_ID.test(id)) {
      throw new Error(`render: ${kind} id ${JSON.stringify(id)} may only contain letters, digits, _ and -`);
    }
    if (seen.has(id.toLowerCase())) {
      throw new Error(`render: ${kind} id ${id} collides with another id (case-insensitive)`);
    }
    seen.add(id.toLowerCase());
  }
}

function context(casesJson) {
  const okIndex = [
    ...casesJson.cases.map((c) => ({ id: c.id, label: c.name, key: { type: 'case', id: c.id } })),
    ...casesJson.apis.map((a) => ({ id: a.id, label: { de: a.name, en: a.name }, key: { type: 'api', id: a.id } })),
  ];
  return {
    casesJson,
    okIndex,
    runLabel: runLabels(casesJson.measured),
    runById: new Map(casesJson.measured.map((m) => [m.run, m])),
    casesById: new Map(casesJson.cases.map((c) => [c.id, c])),
    apiById: new Map(casesJson.apis.map((a) => [a.id, a])),
  };
}

// sitemap.xml: one <url> per page, each with the alternates of the same page in all languages.
export function sitemapXml(base, keys) {
  const loc = (p) => base + p.replace(/index\.html$/, '');
  const urls = ['  <url><loc>' + loc(pagePath('de', { type: 'root' })) + '</loc></url>'];
  for (const key of keys) {
    for (const lang of LANGS) {
      const alt = LANGS.map((l) => '<xhtml:link rel="alternate" hreflang="' + l + '" href="' + loc(pagePath(l, key)) + '"/>').join('');
      urls.push('  <url><loc>' + loc(pagePath(lang, key)) + '</loc>' + alt + '</url>');
    }
  }
  const head = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n';
  return head + urls.join('\n') + '\n</urlset>\n';
}

export function renderSite(casesJson, outDir, baseUrl = process.env.SITE_BASE_URL || DEFAULT_BASE_URL) {
  const base = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  checkIds('api', casesJson.apis.map((a) => a.id));
  checkIds('case', casesJson.cases.map((c) => c.id));
  const ctx = context(casesJson);
  const written = [];
  const write = (rel, content) => {
    const file = path.join(outDir, rel);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, content, 'utf8');
    written.push(file);
  };

  const keys = [
    { type: 'home' }, { type: 'apis' }, { type: 'cases' }, { type: 'misc' }, { type: 'meas' },
    ...casesJson.apis.map((a) => ({ type: 'api', id: a.id })),
    ...casesJson.cases.map((c) => ({ type: 'case', id: c.id })),
  ];
  for (const lang of LANGS) {
    write(pagePath(lang, { type: 'home' }), homePage(lang, ctx));
    write(pagePath(lang, { type: 'apis' }), apiOverviewPage(lang, ctx));
    write(pagePath(lang, { type: 'cases' }), caseOverviewPage(lang, ctx));
    write(pagePath(lang, { type: 'misc' }), miscPage(lang, ctx));
    write(pagePath(lang, { type: 'meas' }), measPage(lang, ctx));
    for (const api of casesJson.apis) write(pagePath(lang, { type: 'api', id: api.id }), apiPage(lang, ctx, api));
    for (const c of casesJson.cases) write(pagePath(lang, { type: 'case', id: c.id }), casePage(lang, ctx, c));
  }
  write('index.html', rootPage());
  write('sitemap.xml', sitemapXml(base, keys));
  write('robots.txt', `User-agent: *
Allow: /

Sitemap: ${base}sitemap.xml
`);
  write('cases.json', `${JSON.stringify(casesJson, null, 2)}\n`);

  for (const f of readdirSync(SITE_SRC).filter((x) => x.endsWith('.mjs') || x.endsWith('.css')).sort()) {
    const target = path.join(outDir, f);
    copyFileSync(path.join(SITE_SRC, f), target);
    written.push(target);
  }
  return written;
}
