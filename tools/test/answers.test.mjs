import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { loadData } from '../build.mjs';
import { merge } from '../merge.mjs';
import { renderSite, sitemapXml } from '../render.mjs';
import { ANSWERS } from '../answers.mjs';

const data = merge(loadData('data'));
const apiIds = new Set(data.apis.map((a) => a.id));

test('every answer box has both languages, a known api and a recommendation verdict', () => {
  assert.equal(ANSWERS.length, 5);
  for (const a of ANSWERS) {
    for (const lang of ['de', 'en']) {
      assert.ok(a.title[lang] && a.summary[lang] && a.snippet[lang], `${a.id} ${lang}`);
    }
    assert.ok(apiIds.has(a.api), `${a.id}: unknown api ${a.api}`);
    const rec = data.recommendations.find((r) => r.api === a.api);
    assert.ok(rec, `${a.id}: no recommendation for ${a.api}`);
    if (a.id !== 'now') assert.equal(rec.verdict, 'empfohlen', a.id);
    for (const x of a.avoid) assert.ok(apiIds.has(x.api), `${a.id}: unknown avoid api ${x.api}`);
  }
});

test('snippets: 8 to 15 lines, handle sy-subrc, no S/4-only syntax', () => {
  for (const a of ANSWERS) {
    for (const lang of ['de', 'en']) {
      const s = a.snippet[lang];
      const lines = s.split('\n').length;
      assert.ok(lines >= 8 && lines <= 15, `${a.id} ${lang}: ${lines} lines`);
      assert.match(s, /sy-subrc/, `${a.id} ${lang}`);
      assert.doesNotMatch(s, /DATA\(|FINAL\(|@DATA|utclong|CONV |COND |SWITCH /i, `${a.id} ${lang}: 7.50 only`);
    }
  }
});

test('proof: every referenced api, case and variant exists and the measurement shows what the snippet claims', () => {
  for (const a of ANSWERS) {
    assert.ok(a.proof.length > 0, a.id);
    for (const p of a.proof) {
      const [caseId, variantId] = p.at.split('/');
      const c = data.cases.find((x) => x.id === caseId);
      assert.ok(c?.variants.some((v) => v.id === variantId), `${a.id}: unknown ${p.at}`);
      assert.ok(apiIds.has(p.api), `${a.id}: unknown api ${p.api}`);
      const runs = Object.entries(data.matrix[p.api]?.[p.at]?.runs ?? {});
      assert.ok(runs.length > 0, `${a.id}: ${p.api} ${p.at} not measured`);
      for (const [run, r] of runs) {
        const where = `${a.id}: ${p.api} ${p.at} on ${run}`;
        if ('sy_subrc' in p.expect) assert.equal(r.sy_subrc, p.expect.sy_subrc, where);
        if (p.expect.outcome) assert.equal(r.outcome, p.expect.outcome, where);
        for (const [k, v] of Object.entries(p.expect.outputs ?? {})) assert.equal(r.outputs[k], v, `${where}: ${k}`);
        if (p.expect.unchanged) assert.deepEqual(r.unchanged, p.expect.unchanged, where);
      }
    }
  }
});

test('current time: UTC clock is one hour behind the user clock (CET, December), GET_SYSTEM_TIME is UTC', () => {
  const hour = (api, at, key, run) => Number(data.matrix[api][at].runs[run].outputs[key].slice(0, 2));
  for (const run of data.measured.map((m) => m.run)) {
    const utc = hour('tz_utc_systemclock', 'umgebung-jetzt/jetzt', 'UTC_TIME', run);
    const user = hour('tz_user_systemclock', 'umgebung-jetzt/jetzt', 'USER_TIME', run);
    assert.equal(user, (utc + 1) % 24, run);
  }
  const s4 = data.measured.find((m) => m.product === 'S/4HANA').run;
  assert.equal(hour('cl_abap_context_info_get_system_time', 'umgebung-jetzt/jetzt', 'RV_TIME', s4), hour('tz_utc_systemclock', 'umgebung-jetzt/jetzt', 'UTC_TIME', s4));
});

// ---- rendering

const dir = mkdtempSync(path.join(tmpdir(), 'answers-'));
test.after(() => rmSync(dir, { recursive: true, force: true }));
renderSite(data, dir, 'https://example.test/base');
const page = (f) => readFileSync(path.join(dir, f), 'utf8');

test('the start pages show all five answer boxes before the case table, with a copy button and links', () => {
  for (const lang of ['de', 'en']) {
    const html = page(`${lang}/index.html`);
    for (const a of ANSWERS) {
      const box = html.match(new RegExp(`<section class="answer-box" aria-labelledby="h-antwort-${a.id}">[\\s\\S]*?</section>`));
      assert.ok(box, `${lang} ${a.id}`);
      assert.ok(box[0].includes('data-fn="copy"'));
      assert.ok(box[0].includes('sy-subrc'));
      for (const m of box[0].matchAll(/href="([^"#]+\.html)(#[^"]*)?"/g)) {
        assert.ok(existsSync(path.join(dir, lang, m[1])), `${lang} ${a.id}: ${m[1]}`);
      }
    }
    assert.ok(html.indexOf('answer-grid') < html.indexOf('id="h-faelle"'));
    assert.ok(html.indexOf('answer-grid') < html.indexOf('id="zeitpunkt"'));
  }
});

test('sitemap and robots.txt list every page in both languages under the base URL', () => {
  const xml = page('sitemap.xml');
  assert.equal((xml.match(/<url>/g) ?? []).length, 1 + 2 * (5 + data.apis.length + data.cases.length));
  assert.ok(xml.includes('<loc>https://example.test/base/de/api/convert_time_stamp.html</loc>'));
  assert.ok(xml.includes('hreflang="en" href="https://example.test/base/en/case/winter.html"'));
  assert.equal(sitemapXml('https://x/', []).includes('<loc>https://x/</loc>'), true);
  assert.equal(page('robots.txt'), 'User-agent: *\nAllow: /\n\nSitemap: https://example.test/base/sitemap.xml\n');
});

test('meta descriptions: api pages from the recommendation or a fixed line, case pages from the case name', () => {
  const desc = (f) => page(f).match(/<meta name="description" content="([^"]*)"/)[1];
  assert.match(desc('de/api/convert_time_stamp.html'), /^CONVERT TIME STAMP: empfohlen\./);
  assert.ok(desc('de/api/convert_time_stamp.html').length <= 160);
  assert.match(desc('en/api/cl_abap_tstmp_systemtstmp_utc2syst.html'), /avoid|Avoid/i);
  const noRec = data.apis.find((a) => !data.recommendations.some((r) => r.api === a.id));
  assert.match(desc(`en/api/${noRec.id}.html`), /measured results for CET\/CEST &lt;-&gt; UTC at DST switches on R\/3 and S\/4$/);
  assert.ok(desc('de/case/winter.html'.replace('case', 'fall')).startsWith(data.cases.find((c) => c.id === 'winter').name.de));
});

test('api pages: the call example is a real call, not-applicable rows are hidden and counted, legend is shown', () => {
  const html = page('de/api/cl_abap_tstmp_systemtstmp_syst2utc.html');
  assert.doesNotMatch(html, /<pre class="code"><code>-<\/code>/);
  const ts = page('de/api/convert_time_stamp.html');
  assert.match(ts, /<pre class="code"><code>CONVERT TIME STAMP /);
  assert.doesNotMatch(ts, /id="r-fr-luecke-ortszeit"/);
  assert.match(ts, /\d+ von \d+ Fall-Varianten sind für diese API nicht anwendbar/);
  assert.ok(ts.includes('40404040404040'));
  const loc2syst = page('de/api/cl_abap_tstmp_systemtstmp_loc2syst.html');
  assert.match(loc2syst, /<pre class="code"><code>[^-<]/);
  assert.ok(page('en/api/convert_time_stamp.html').includes('case variants do not apply to this API'));
  assert.ok(page('de/fall/winter.html').includes('40404040404040'));
});
