import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { findDeviations, normalize, formatTimestamp } from '../deviations.mjs';
import { loadData } from '../build.mjs';
import { merge } from '../merge.mjs';
import { renderSite } from '../render.mjs';

const val = (api, c, variant, outputs, run = 'r3') => ({ api, case: c, variant, run, outcome: 'value', outputs });

test('normalize reads the three output shapes and nothing else', () => {
  assert.equal(normalize({ x: '25.10.2026 02:30:00' }), '20261025023000');
  assert.equal(normalize({ x: '20261025023000' }), '20261025023000');
  assert.equal(normalize({ x: '2026-10-25T02:30:00' }), '20261025023000');
  assert.equal(normalize({ d: '20261025', t: '023000' }), '20261025023000');
  assert.equal(normalize({ x: 'abc' }), null);
  assert.equal(normalize({}), null);
});

// Four apis, a1..a3 agree in "edge", a4 gives another value; every api
// reacts to the input (two variants).
function sample(overrides = {}) {
  const apis = ['a1', 'a2', 'a3', 'a4'].map((id) => ({ id, direction: 'utc-to-local' }));
  const results = [];
  for (const a of apis) {
    results.push(val(a.id, 'winter', 'v', { t: '20260115130000' }));
    results.push(val(a.id, 'edge', 'v', { t: a.id === 'a4' ? '20261025021500' : '20261025023000' }));
  }
  return { apis, results: results.map((r) => ({ ...r, ...(overrides[`${r.api}|${r.case}`] ?? {}) })) };
}

test('a result that differs from the majority is a deviation, with the agreeing apis', () => {
  const { apis, results } = sample();
  const d = findDeviations(results, apis);
  assert.deepEqual([...d.keys()], ['a4|edge/v|r3']);
  assert.deepEqual(d.get('a4|edge/v|r3'), { majority: '20261025023000', apis: ['a1', 'a2', 'a3'] });
});

test('apis that ignore the input, ohne_zone apis and plain-case deviants are not compared', () => {
  const { apis, results } = sample();
  // a4 also deviates in winter: different semantics, not marked.
  const r = results.map((x) => (x.api === 'a4' && x.case === 'winter' ? { ...x, outputs: { t: '20260115140000' } } : x));
  assert.equal(findDeviations(r, apis).size, 0);
  // a4 constant: ignores the input.
  const c = results.map((x) => (x.api === 'a4' ? { ...x, outputs: { t: '20261025021500' } } : x));
  assert.equal(findDeviations(c, apis).size, 0);
  // ohne_zone: left out, so only three remain and a4 is not compared.
  const o = apis.map((a) => (a.id === 'a4' ? { ...a, id: 'a4_ohne_zone' } : a));
  assert.equal(findDeviations(results.map((x) => (x.api === 'a4' ? { ...x, api: 'a4_ohne_zone' } : x)), o).size, 0);
});

test('a tie and too few apis give no deviation', () => {
  const { apis, results } = sample();
  // 2 : 2 is a tie.
  const tie = results.map((x) => (x.api === 'a3' && x.case === 'edge' ? { ...x, outputs: { t: '20261025021500' } } : x));
  assert.equal(findDeviations(tie, apis).size, 0);
  // Two compared apis are not enough.
  const few = results.filter((x) => x.api !== 'a3' && x.api !== 'a2');
  assert.equal(findDeviations(few, apis.filter((a) => a.id === 'a1' || a.id === 'a4')).size, 0);
});

test('other directions are not compared', () => {
  const { apis, results } = sample();
  assert.equal(findDeviations(results, apis.map((a) => ({ ...a, direction: 'lookup' }))).size, 0);
});

test('formatTimestamp', () => assert.equal(formatTimestamp('20261025023000'), '2026-10-25 02:30:00'));

// ---- the real data

const data = merge(loadData('data'));
const cellOf = (api, at) => data.matrix[api][at];

test('real data: known edge deviations are found', () => {
  const a = cellOf('cl_abap_tstmp_systemtstmp_utc2syst', 'he-doppelt-1/sommerzeit').deviates.s4;
  assert.equal(a.majority, '2026-10-25 02:30:00');
  assert.equal(cellOf('cl_abap_tstmp_systemtstmp_utc2syst', 'he-doppelt-1/sommerzeit').runs.s4.outputs !== undefined, true);
  const b = cellOf('sapapo_timestamp_zone_to_utc', 'fr-luecke/ortszeit').deviates;
  assert.equal(b.s4.majority, '2026-03-29 01:30:00');
  assert.equal(b.r3, undefined);
});

test('real data: nothing is marked in the plain winter and summer cases', () => {
  for (const [api, row] of Object.entries(data.matrix)) {
    for (const [at, cell] of Object.entries(row)) {
      if (/^(winter|sommer)\//.test(at)) assert.equal(cell.deviates, undefined, `${api} ${at}`);
    }
  }
});

test('real data: a highlighted row links to a majority API page', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'dev-'));
  try {
    renderSite(data, dir);
    for (const lang of ['de', 'en']) {
      const html = readFileSync(path.join(dir, lang, 'api', 'cl_abap_tstmp_systemtstmp_utc2syst.html'), 'utf8');
      const row = html.match(/<tr id="r-he-doppelt-1-sommerzeit">[\s\S]*?<\/tr>/)[0];
      assert.match(row, /class="cell[^"]*\bdeviates\b/);
      assert.ok(row.includes('≠') && row.includes('2026-10-25 02:30:00'));
      const apis = cellOf('cl_abap_tstmp_systemtstmp_utc2syst', 'he-doppelt-1/sommerzeit').deviates.s4.apis;
      const link = row.match(/href="\.\.\/api\/([a-z0-9_]+)\.html#r-he-doppelt-1-sommerzeit"|href="([a-z0-9_]+)\.html#r-he-doppelt-1-sommerzeit"/);
      assert.ok(link, `${lang}: no link to an API page`);
      assert.ok(apis.includes(link[1] ?? link[2]));
      assert.match(row, lang === 'de' ? /\+\d+ weitere/ : /\+\d+ more/);
      // The target page has the row.
      const target = readFileSync(path.join(dir, lang, 'api', `${link[1] ?? link[2]}.html`), 'utf8');
      assert.ok(target.includes('id="r-he-doppelt-1-sommerzeit"'));
      assert.ok(html.includes(lang === 'de' ? 'Mehrheit vergleichbarer APIs' : 'majority of comparable APIs'));
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('cases about invalid input, zones, edges and the environment are never marked', () => {
  const skipped = /^(initial|ungueltig|zone|rand|vorrang|umgebung-[a-z]+)\//;
  for (const [api, row] of Object.entries(data.matrix)) {
    for (const [at, cell] of Object.entries(row)) {
      if (skipped.test(at)) assert.equal(cell.deviates, undefined, `${api} ${at}`);
    }
  }
});

test('the exclusion applies to the case, not to the api', () => {
  const { apis, results } = sample();
  const moved = results.map((r) => ({ ...r, case: 'ungueltig' }));
  assert.equal(findDeviations(moved, apis).size, 0);
  assert.ok(findDeviations(results, apis).size > 0);
});
