import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync, mkdtempSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { merge } from '../merge.mjs';
import { renderSite } from '../render.mjs';
import { T, SYSTEM_FIELDS, TRADEMARK, FOOTER_NOTE } from '../i18n.mjs';
import { resultLines, lineText } from '../../site-src/result-cells.mjs';
import { fmt } from '../render/html.mjs';

const fx = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures');
const load = (...p) => JSON.parse(readFileSync(path.join(fx, ...p), 'utf8'));

// Values that must never reach a page: the fixture systems get identifiers
// that the real format forbids, to prove the renderer only publishes the
// allowed fields.
const SECRET = { sid: 'QX7Z', client: '8159', host: 'qx7z-app01.example.internal' };

function fixtureInput() {
  const runs = [load('laeufe', 'r3', '1.json'), load('laeufe', 'r3', '2.json'), load('laeufe', 's4', '1.json')];
  for (const r of runs) Object.assign(r.system, SECRET);
  return { cases: load('faelle.json'), runs, recommendations: load('empfehlungen.json') };
}

function render(input) {
  const dir = mkdtempSync(path.join(tmpdir(), 'zeitzonen-render-'));
  const casesJson = merge(input);
  const written = renderSite(casesJson, dir);
  return { dir, casesJson, written };
}

function walk(dir, base = dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = path.join(dir, f);
    return statSync(p).isDirectory() ? walk(p, base) : [path.relative(base, p).replaceAll('\\', '/')];
  });
}

const site = render(fixtureInput());
const htmlFiles = walk(site.dir).filter((f) => f.endsWith('.html'));
const read = (rel) => readFileSync(path.join(site.dir, rel), 'utf8');
const pages = Object.fromEntries(htmlFiles.map((f) => [f, read(f)]));
const treePages = htmlFiles.filter((f) => f.startsWith('de/') || f.startsWith('en/'));
// Written out here on purpose instead of importing SEGMENTS from i18n.mjs:
// the test is an independent oracle for the URLs the plan prescribes.
const SEG = { de: { case: 'fall', misc: 'missverstaendnisse', meas: 'messung' }, en: { case: 'case', misc: 'misconceptions', meas: 'measurement' } };

test.after(() => rmSync(site.dir, { recursive: true, force: true }));

const attrs = (tag) => Object.fromEntries([...tag.matchAll(/([a-z-]+)(?:="([^"]*)")?/g)].slice(1).map((m) => [m[1], m[2] ?? '']));
const tags = (html, name) => [...html.matchAll(new RegExp(`<${name}\\b[^>]*>`, 'g'))].map((m) => attrs(m[0]));
const resolve = (from, href) => path.posix.normalize(path.posix.join(path.posix.dirname(from), href));

test('both trees are written', () => {
  for (const lang of ['de', 'en']) {
    const s = SEG[lang];
    for (const f of [`${lang}/index.html`, `${lang}/api/index.html`, `${lang}/${s.case}/index.html`, `${lang}/${s.misc}.html`, `${lang}/${s.meas}.html`]) {
      assert.ok(existsSync(path.join(site.dir, f)), `${f} missing`);
    }
    for (const api of site.casesJson.apis) {
      assert.ok(existsSync(path.join(site.dir, lang, 'api', `${api.id}.html`)), `${lang} api ${api.id} missing`);
    }
    for (const c of site.casesJson.cases) {
      assert.ok(existsSync(path.join(site.dir, lang, s.case, `${c.id}.html`)), `${lang} case ${c.id} missing`);
    }
  }
  assert.ok(existsSync(path.join(site.dir, 'index.html')));
  assert.ok(existsSync(path.join(site.dir, 'cases.json')));
  assert.ok(site.written.length >= htmlFiles.length);
});

test('hreflang alternates', () => {
  for (const f of htmlFiles) {
    const alt = Object.fromEntries(tags(pages[f], 'link').filter((a) => a.rel === 'alternate').map((a) => [a.hreflang, resolve(f, a.href)]));
    for (const l of ['de', 'en', 'x-default']) {
      assert.ok(alt[l], `${f}: hreflang ${l} missing`);
      assert.ok(pages[alt[l]], `${f}: hreflang ${l} points to missing ${alt[l]}`);
    }
    if (f.startsWith('de/') || f.startsWith('en/')) {
      assert.equal(alt[f.slice(0, 2)], f, `${f}: hreflang of its own language must point to itself`);
      const other = f.startsWith('de/') ? 'en' : 'de';
      const back = tags(pages[alt[other]], 'link').find((a) => a.rel === 'alternate' && a.hreflang === f.slice(0, 2));
      assert.equal(resolve(alt[other], back.href), f, `${f}: counterpart does not point back`);
    }
  }
});

test('a missing result reads as not measured', () => {
  // convert_utclong was measured only for winter and he-doppelt-2.
  for (const [lang, word] of [['de', 'nicht gemessen'], ['en', 'not measured']]) {
    const html = read(`${lang}/api/convert_utclong.html`);
    assert.ok(html.includes(word), `${lang}: "${word}" missing`);
    const caseHtml = read(`${lang}/${SEG[lang].case}/initial.html`);
    assert.ok(caseHtml.includes(word), `${lang}: case page lacks "${word}"`);
  }
  for (const f of htmlFiles) {
    assert.doesNotMatch(pages[f], /<td\b[^>]*>\s*<\/td>/, `${f}: empty cell`);
  }
});

test('differing runs are shown side by side and marked', () => {
  for (const lang of ['de', 'en']) {
    const html = read(`${lang}/api/ib_convert_into_timestamp.html`);
    const cols = [...html.matchAll(/<th scope="col"[^>]*>([\s\S]*?)<\/th>/g)].map((m) => m[1]);
    assert.ok(cols.some((c) => c.includes('R/3')), `${lang}: no R/3 column`);
    assert.ok(cols.some((c) => c.includes('S/4')), `${lang}: no S/4 column`);
    assert.match(html, /class="[^"]*\bdiffers\b/);
  }
  // Same results in both runs: one column.
  const input = fixtureInput();
  const [r3p2, s4] = [input.runs[1], input.runs[2]];
  const a = r3p2.results.filter((r) => r.api === 'ib_convert_into_timestamp');
  s4.results = s4.results.filter((r) => r.api !== 'ib_convert_into_timestamp').concat(structuredClone(a));
  const agree = render(input);
  try {
    for (const [lang, label] of [['de', 'beide Systeme'], ['en', 'both systems']]) {
      const html = readFileSync(path.join(agree.dir, lang, 'api', 'ib_convert_into_timestamp.html'), 'utf8');
      const cols = [...html.matchAll(/<th scope="col"[^>]*>([\s\S]*?)<\/th>/g)].map((m) => m[1]);
      assert.ok(cols.some((c) => c.includes(label)), `${lang}: no "${label}" column`);
      assert.ok(!cols.some((c) => c.includes('R/3')), `${lang}: unexpected R/3 column`);
      assert.doesNotMatch(html, /class="[^"]*\bdiffers\b/);
    }
  } finally {
    rmSync(agree.dir, { recursive: true, force: true });
  }
});

test('no system identifier reaches a page', () => {
  for (const f of htmlFiles) {
    for (const v of Object.values(SECRET)) {
      assert.ok(!pages[f].includes(v), `${f}: contains ${v}`);
    }
    assert.doesNotMatch(pages[f], /\b(sid|client|host)\b/i, `${f}: names a system identifier`);
  }
  const json = read('cases.json');
  for (const v of Object.values(SECRET)) {
    assert.ok(!json.includes(v), `cases.json contains ${v}`);
  }
  for (const f of treePages) {
    const lang = f.slice(0, 2);
    for (const field of SYSTEM_FIELDS) {
      assert.ok(pages[f].includes(field.value[lang] ?? field.value), `${f}: system field ${field.id} missing`);
    }
  }
});

test('the measurement page lists every run', () => {
  for (const lang of ['de', 'en']) {
    const html = read(`${lang}/${SEG[lang].meas}.html`);
    for (const m of site.casesJson.measured) {
      for (const k of ['release', 'kernel', 'db', 'date', 'tzone_system', 'user_tzone', 'dst_param']) {
        // Non-empty on purpose: includes('') would always pass.
        assert.ok(typeof m[k] === 'string' && m[k].length > 0, `fixture ${m.run}.${k} is empty`);
        assert.ok(html.includes(m[k]), `${lang}: ${m.run}.${k} missing`);
      }
    }
    assert.ok(html.includes('sy-zonlo'));
    assert.ok(html.includes('zdate/DSTswitch_contloctime'));
    assert.ok(html.includes('src/'));
    assert.ok(html.includes("DESTINATION 'NONE'") || html.includes('DESTINATION &#39;NONE&#39;'), `${lang}: DESTINATION NONE missing`);
    assert.ok(html.includes('SHA-256'), `${lang}: digest missing`);
    assert.ok(html.includes(TRADEMARK[lang]), `${lang}: full trademark notice missing on the measurement page`);
  }
});

test('every internal link resolves', () => {
  for (const f of htmlFiles) {
    const refs = [...pages[f].matchAll(/\s(?:href|src|data-href)="([^"]*)"/g)].map((m) => m[1]);
    assert.ok(refs.length > 0);
    for (const ref of refs) {
      if (/^[a-z][a-z0-9+.-]*:/i.test(ref)) continue;
      assert.ok(!ref.startsWith('/'), `${f}: absolute path ${ref}`);
      const [p, frag] = ref.split('#');
      const target = p === '' ? f : resolve(f, p.split('?')[0]);
      assert.ok(existsSync(path.join(site.dir, target)) && statSync(path.join(site.dir, target)).isFile(), `${f}: ${ref} -> ${target} missing`);
      if (frag) {
        assert.ok(read(target).includes(`id="${frag}"`), `${f}: ${ref} -> #${frag} missing`);
      }
    }
  }
});

test('every page declares its language', () => {
  for (const f of treePages) {
    assert.match(pages[f], new RegExp(`<html lang="${f.slice(0, 2)}"`), f);
  }
  for (const f of htmlFiles) {
    const title = /<title>([^<]*)<\/title>/.exec(pages[f]);
    assert.ok(title && title[1].trim().length > 0, `${f}: empty title`);
    assert.ok(!/^\s*SAP/i.test(title[1]), `${f}: title starts with SAP`);
  }
});

const MENU = {
  de: [['Zeitpunkt', 'de/fall/index.html'], ['Springen', 'de/api/index.html'], ['System', 'de/messung.html'], ['Hilfe', 'de/missverstaendnisse.html']],
  en: [['Instant', 'en/case/index.html'], ['Goto', 'en/api/index.html'], ['System', 'en/measurement.html'], ['Help', 'en/misconceptions.html']],
};

test('every page is a window', () => {
  const ids = [...site.casesJson.apis.map((a) => a.id), ...site.casesJson.cases.map((c) => c.id)];
  for (const f of treePages) {
    const html = pages[f];
    const lang = f.slice(0, 2);
    assert.match(html, /class="title-bar"/, `${f}: title bar`);
    const nav = /<nav\b([^>]*)>([\s\S]*?)<\/nav>/.exec(html);
    assert.ok(nav, `${f}: no nav`);
    assert.ok(attrs(`<nav${nav[1]}>`)['aria-label'], `${f}: nav without aria-label`);
    const links = [...nav[2].matchAll(/<a\b([^>]*)>([^<]*)<\/a>/g)].map((m) => [m[2].trim(), resolve(f, attrs(`<a${m[1]}>`).href)]);
    for (const [text, target] of MENU[lang]) {
      assert.ok(links.some(([t, h]) => t === text && h === target), `${f}: menu ${text} -> ${target} missing`);
    }
    const ok = tags(html, 'input').find((a) => a.id === 'ok-code');
    assert.ok(ok, `${f}: no ok-code field`);
    assert.match(html, /<label\b[^>]*for="ok-code"/, `${f}: ok-code without label`);
    const dl = new RegExp(`<datalist id="${ok.list}">([\\s\\S]*?)</datalist>`).exec(html);
    assert.ok(dl, `${f}: datalist ${ok.list} missing`);
    const opts = tags(dl[1], 'option');
    for (const id of ids) {
      const o = opts.find((x) => x.value === id);
      assert.ok(o && o['data-href'], `${f}: ok-code option ${id} missing`);
    }
    const statusCount = (html.match(/role="status"/g) || []).length;
    assert.equal(statusCount, 1, `${f}: role=status count`);
    const status = /role="status"[^>]*>([\s\S]*?)<\/div>/.exec(html)[1];
    for (const field of SYSTEM_FIELDS) {
      assert.ok(!status.includes(field.value[lang] ?? field.value), `${f}: system field inside message field`);
    }
    assert.ok(!status.includes('hreflang'), `${f}: language switch inside message field`);
    const footer = /<footer\b[^>]*>([\s\S]*?)<\/footer>/.exec(html);
    assert.ok(footer && footer[1].includes(FOOTER_NOTE[lang]), `${f}: footer note missing`);
    assert.ok(!footer[1].includes(TRADEMARK[lang]), `${f}: the full trademark sentence belongs on the measurement page only`);
  }
});

test('every function has a visible button', () => {
  for (const f of treePages) {
    const html = pages[f];
    const buttons = [...html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)].map((m) => ({ a: attrs(`<button${m[1]}>`), text: m[2].replace(/<[^>]*>/g, '') }));
    for (const b of buttons) assert.equal(b.a.type, 'button', `${f}: button without type=button`);
    const keys = ['F1', 'F3', 'Shift+F3', 'F12'];
    const home = /^(de|en)\/index\.html$/.test(f);
    if (home) keys.push('F4', 'F8');
    for (const k of keys) {
      const b = buttons.find((x) => x.a['data-fkey'] === k);
      assert.ok(b, `${f}: no button for ${k}`);
      const names = `${b.text} ${b.a['aria-label'] ?? ''}`;
      assert.ok(names.includes(k.replace('Shift+', '')) && (!k.startsWith('Shift') || /Shift|Umschalt/.test(names)), `${f}: button ${k} does not name its key`);
      // The picker keys work on the home page: their buttons are enabled.
      if (k === 'F4' || k === 'F8') assert.ok(!('disabled' in b.a), `${f}: ${k} must be enabled`);
    }
    if (!home) {
      assert.ok(!buttons.some((x) => x.a['data-fkey'] === 'F4' || x.a['data-fkey'] === 'F8'), `${f}: F4/F8 only on the home page`);
    }
    for (const fn of ['save', 'find']) {
      const b = buttons.find((x) => x.a['data-fn'] === fn);
      assert.ok(b && 'disabled' in b.a, `${f}: ${fn} must be disabled`);
    }
  }
});

test('the home page carries the picker and the value help', () => {
  for (const lang of ['de', 'en']) {
    const html = read(`${lang}/index.html`);
    const scripts = tags(html, 'script').map((a) => resolve(`${lang}/index.html`, a.src));
    assert.ok(scripts.includes('home.mjs'), `${lang}: home.mjs not loaded`);
    for (const f of ['home.mjs', 'picker.mjs', 'match-case.mjs', 'result-cells.mjs', 'window.mjs']) {
      assert.ok(existsSync(path.join(site.dir, f)), `${f} not copied`);
    }
    const result = tags(html, 'section').find((a) => a.id === 'ergebnis');
    assert.ok(result, `${lang}: no #ergebnis`);
    assert.equal(resolve(`${lang}/index.html`, result['data-cases']), 'cases.json');
    const time = tags(html, 'input').find((a) => a.id === 'zeitpunkt');
    assert.ok(time, `${lang}: no time field`);
    // F4 dialog: every named case; time cases fill the field, others link.
    const dialog = /<dialog\b[^>]*id="wertehilfe"[^>]*>([\s\S]*?)<\/dialog>/.exec(html);
    assert.ok(dialog, `${lang}: no value help dialog`);
    for (const c of site.casesJson.cases) {
      assert.ok(dialog[1].includes(`<code>${c.id}</code>`), `${lang}: value help lacks ${c.id}`);
    }
    const picks = tags(dialog[1], 'button').filter((a) => a['data-fn'] === 'pick');
    assert.ok(picks.some((a) => a['data-fill'] === '2024-10-27T02:30:00'), `${lang}: he-doppelt-1 does not fill its example`);
    assert.ok(!picks.some((a) => a['data-fill'] === ''), `${lang}: empty fill`);
  }
  // Other pages load no picker.
  for (const f of treePages.filter((x) => !/^(de|en)\/index\.html$/.test(x))) {
    assert.ok(!pages[f].includes('home.mjs'), `${f}: loads home.mjs`);
  }
});

test('differences are not colour-only', () => {
  for (const [lang, word] of [['de', 'weicht ab'], ['en', 'differs']]) {
    const html = read(`${lang}/api/ib_convert_into_timestamp.html`);
    const cells = [...html.matchAll(/<td class="[^"]*\bdiffers\b[^"]*">([\s\S]*?)<\/td>/g)];
    assert.ok(cells.length > 0);
    for (const c of cells) {
      assert.ok(c[1].includes('Δ') && c[1].includes(word), `${lang}: cell lacks symbol and text`);
    }
  }
  const words = ['empfohlen', 'mit Vorsicht', 'meiden', 'recommended', 'with care', 'avoid'];
  let seen = 0;
  for (const f of htmlFiles) {
    const lights = (pages[f].match(/class="traffic-light\b/g) || []).length;
    const verdicts = [...pages[f].matchAll(/<span class="verdict[^"]*">\s*<svg class="traffic-light[\s\S]*?<\/svg>\s*([^<]+)<\/span>/g)];
    assert.equal(verdicts.length, lights, `${f}: traffic light without word`);
    for (const v of verdicts) assert.ok(words.includes(v[1].trim()), `${f}: unknown verdict word ${v[1]}`);
    seen += lights;
  }
  assert.ok(seen > 0, 'no traffic light rendered at all');
  assert.ok(read('de/api/convert_time_stamp.html').includes('mit Vorsicht'));
  assert.ok(read('en/api/convert_time_stamp.html').includes('with care'));
});

test('no deprecated markup', () => {
  for (const f of htmlFiles) {
    const html = pages[f];
    assert.doesNotMatch(html, /<(font|center)\b/i, f);
    assert.doesNotMatch(html, /\sbgcolor=/i, f);
    assert.doesNotMatch(html, /<(table|td|th|tr)\b[^>]*\salign=/i, f);
    assert.doesNotMatch(html, /\sstyle=/i, `${f}: inline style`);
  }
});

test('the root page carries the footer note in both languages', () => {
  const footer = /<footer\b[^>]*>([\s\S]*?)<\/footer>/.exec(pages['index.html']);
  assert.ok(footer && footer[1].includes(FOOTER_NOTE.de) && footer[1].includes(FOOTER_NOTE.en));
});

test('the language switch names its visible text', () => {
  for (const f of treePages) {
    const m = /<a class="lang-switch"[^>]*aria-label="([^"]*)"[^>]*>([^<]*)<\/a>/.exec(pages[f]);
    assert.ok(m && m[1].startsWith(m[2]), `${f}: accessible name does not contain "${m && m[2]}"`);
  }
});

test('fmt: backtick pairs become code, a lone backtick stays literal', () => {
  assert.equal(fmt('a `b` c'), 'a <code>b</code> c');
  assert.equal(fmt('a `b` c `d'), 'a <code>b</code> c `d');
  assert.equal(fmt('x `<y>'), 'x `&lt;y&gt;');
  assert.equal(fmt('`a``b`'), '<code>a</code><code>b</code>');
});

test('the home page says first what the site is for', () => {
  for (const lang of ['de', 'en']) {
    const html = read(`${lang}/index.html`);
    const purpose = html.indexOf('id="h-zweck"');
    assert.ok(purpose > 0, `${lang}: purpose box missing`);
    assert.ok(purpose < html.indexOf('id="zeitpunkt"'), `${lang}: purpose box must come before the time field`);
    const box = html.slice(purpose, html.indexOf('</section>', purpose));
    for (const word of { de: ['Inhalt', 'März', 'Empfehlungen', 'F8'], en: ['Scope', 'March', 'Recommendations', 'F8'] }[lang]) {
      assert.ok(box.includes(word), `${lang}: purpose box lacks "${word}"`);
    }
    // the fixture has runs: the counts come from the data, the systems from the runs
    const apis = site.casesJson.apis.length;
    const variants = site.casesJson.cases.reduce((n, c) => n + c.variants.length, 0);
    assert.ok(box.includes(`${apis} APIs`), `${lang}: API count ${apis} missing`);
    assert.ok(box.includes(lang === 'de' ? `${apis} APIs, ${variants} Fälle und Varianten, auf R/3 und S/4HANA.` : `${apis} APIs, ${variants} cases and variants, on R/3 and S/4HANA.`), `${lang}: counts or system list wrong`);
  }
});

test('without runs the purpose box claims no measurement', () => {
  const input = fixtureInput();
  input.runs = [];
  const bare = render(input);
  try {
    for (const lang of ['de', 'en']) {
      const html = readFileSync(path.join(bare.dir, lang, 'index.html'), 'utf8');
      const purpose = html.indexOf('id="h-zweck"');
      const box = html.slice(purpose, html.indexOf('</section>', purpose));
      assert.match(box, lang === 'de' ? /Noch keine Messung\. Geplant: alle APIs, \d+ Fälle/ : /No measurement yet\. Planned: all APIs, \d+ cases/, `${lang}: future tense expected`);
      assert.doesNotMatch(box, lang === 'de' ? /\bwurden?\b|Gemessen:/ : /\bwas measured\b|\bwere measured\b|Measured:/, `${lang}: claims a measurement`);
      // outcomes are possibilities, not results: no "liefert"/"returns" in the present tense
      assert.doesNotMatch(box, lang === 'de' ? /\bliefert\b/ : /\breturns\b/, `${lang}: states a result as fact`);
      assert.match(box, lang === 'de' ? /Mögliche Ergebnisse: ein anderer Wert/ : /Possible outcomes: a different value/, `${lang}: outcomes must be hedged`);
    }
  } finally {
    rmSync(bare.dir, { recursive: true, force: true });
  }
});

test('an absent api renders "not on this system", not "not measured"', () => {
  const input = fixtureInput();
  input.runs[0].absent.push({ id: 'x', name: 'X_ONLY_ON_NEWER', kind: 'function', package: 'BASIS', released_cloud: false, direction: 'local-to-utc' });
  const out = render(input);
  try {
    for (const lang of ['de', 'en']) {
      const html = readFileSync(path.join(out.dir, lang, 'api', 'x.html'), 'utf8');
      assert.ok(html.includes(T.notOnSystem[lang]), `${lang}: not-on-system text missing`);
      assert.ok(!html.includes(T.notMeasured[lang]), `${lang}: must not say not measured`);
    }
    assert.ok(out.casesJson.absent.r3.includes('x'));
  } finally {
    rmSync(out.dir, { recursive: true, force: true });
  }
});

test('an unknown release state renders as unknown', () => {
  const input = fixtureInput();
  input.runs[0].absent.push({ id: 'x', name: 'X_UNKNOWN_RELEASE', kind: 'function', package: 'BASIS', released_cloud: null, direction: 'local-to-utc' });
  const out = render(input);
  try {
    for (const lang of ['de', 'en']) {
      const page = readFileSync(path.join(out.dir, lang, 'api', 'x.html'), 'utf8');
      assert.ok(page.includes(T.releaseUnknown[lang]), `${lang}: api page`);
      const overview = readFileSync(path.join(out.dir, lang, 'api', 'index.html'), 'utf8');
      const row = overview.split('\n').find((l) => l.includes('<code>X_UNKNOWN_RELEASE</code>') && l.startsWith('<tr>'));
      assert.ok(row.includes(T.releaseUnknown[lang]) && !row.includes(`>${T.notReleased[lang]}<`), `${lang}: overview row ${row}`);
    }
  } finally {
    rmSync(out.dir, { recursive: true, force: true });
  }
});

test('known, not measured: the heading does not promise a later measurement, skip entries are not listed', () => {
  assert.equal(T.notMeasuredHeading.de, 'Bekannt, nicht gemessen');
  assert.equal(T.notMeasuredHeading.en, 'Known, not measured');
  const input = fixtureInput();
  input.apis = load('apis.json');
  const out = render(input);
  try {
    for (const lang of ['de', 'en']) {
      const overview = readFileSync(path.join(out.dir, lang, 'api', 'index.html'), 'utf8');
      // Skipped catalogue entries have no result anywhere and are not listed.
      assert.ok(!overview.includes('TZON_SYS_DEFAULT'), `${lang}: skip entry not listed`);
      assert.ok(!overview.includes('tzon_sys_default'), `${lang}: skip id not listed`);
      // A hand-written entry without a catalogue entry keeps its id.
      assert.ok(overview.includes('<code>cl_abap_tstmp</code>'), `${lang}: id fallback`);
    }
  } finally {
    rmSync(out.dir, { recursive: true, force: true });
  }
});

test('fm_exception is shown next to sy-subrc, the message as keys', () => {
  const r = { outcome: 'sy-subrc', sy_subrc: 2, fm_exception: 'CONVERSION_ERROR', message: { id: 'TZ', number: '012', type: 'E' }, outputs: {} };
  const text = resultLines(r, 'de').map(lineText);
  assert.ok(text.includes('sy-subrc 2 (CONVERSION_ERROR)'), text.join('|'));
  assert.ok(text.includes('TZ 012 (E)'), text.join('|'));
  assert.equal(T.notOnSystem.de, 'auf diesem System nicht vorhanden');
  assert.equal(T.notOnSystem.en, 'not available on this system');
});

test('the note of an api is shown on its page in the language of the page', () => {
  const input = fixtureInput();
  input.apis = { apis: [{ id: 'convert_time_stamp', name: 'CONVERT TIME STAMP', note: { de: 'Fester Offset (Notiztext).', en: 'Fixed offset (note text).' } }] };
  const noted = render(input);
  try {
    for (const [lang, text] of [['de', 'Fester Offset (Notiztext).'], ['en', 'Fixed offset (note text).']]) {
      const html = readFileSync(path.join(noted.dir, lang, 'api', 'convert_time_stamp.html'), 'utf8');
      assert.ok(html.includes(text), `${lang}: note missing`);
    }
    assert.ok(!readFileSync(path.join(noted.dir, 'de', 'api', 'ib_convert_into_timestamp.html'), 'utf8').includes('Notiztext'));
  } finally {
    rmSync(noted.dir, { recursive: true, force: true });
  }
});
