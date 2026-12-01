import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { merge } from '../merge.mjs';

const fx = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures');
const load = (...p) => JSON.parse(readFileSync(path.join(fx, ...p), 'utf8'));
const input = () => ({
  cases: load('faelle.json'),
  runs: [load('laeufe', 's4', '1.json'), load('laeufe', 'r3', '1.json'), load('laeufe', 'r3', '2.json')],
  recommendations: load('empfehlungen.json'),
});

test('two runs that agree are not marked', () => {
  const m = merge(input());
  const cell = m.matrix.convert_time_stamp['winter/mittag'];
  assert.deepEqual(Object.keys(cell.runs), ['r3', 's4']);
  assert.equal(cell.differs, false);
});

test('two runs that differ are marked', () => {
  const m = merge(input());
  const cell = m.matrix.ib_convert_into_timestamp['he-doppelt-1/ohne-offset'];
  assert.equal(cell.differs, true);
  assert.deepEqual(Object.keys(cell.runs), ['r3', 's4']);
  assert.notDeepEqual(cell.runs.r3.outputs, cell.runs.s4.outputs);
});

test('an api measured in one run only', () => {
  const m = merge(input());
  for (const cell of Object.values(m.matrix.convert_utclong)) {
    assert.deepEqual(Object.keys(cell.runs), ['s4']);
    assert.equal(cell.differs, false);
  }
  assert.ok(m.apis.some((a) => a.id === 'convert_utclong'));
});

test('has schema 1 and every result names a measured run', () => {
  const m = merge(input());
  assert.equal(m.schema, 1);
  assert.deepEqual(m.measured.map((x) => x.run), ['r3', 's4']);
  const runs = new Set(m.measured.map((x) => x.run));
  assert.ok(m.results.length > 0);
  for (const r of m.results) {
    assert.ok(runs.has(r.run));
  }
  assert.deepEqual(Object.keys(m.zones), ['r3', 's4']);
  assert.deepEqual(m.cases, load('faelle.json').cases);
});

test('the result does not depend on the order of the runs', () => {
  const a = input();
  const b = input();
  b.runs.reverse();
  assert.equal(JSON.stringify(merge(a)), JSON.stringify(merge(b)));
});

test('api metadata that differs between runs is kept under per_run', () => {
  const x = input();
  x.runs[0].apis[0].package = 'OTHER';
  const m = merge(x);
  const api = m.apis.find((a) => a.id === x.runs[0].apis[0].id);
  assert.equal(Object.keys(api.per_run).length, 1);
  assert.equal(Object.values(api.per_run)[0].package, 'OTHER');
});

function deepFreeze(o) {
  if (o && typeof o === 'object') {
    Object.values(o).forEach(deepFreeze);
    Object.freeze(o);
  }
  return o;
}

const apiOf = (m, id) => m.apis.find((a) => a.id === id);

test('a deep-frozen input merges and stays unchanged', () => {
  const x = input();
  const before = JSON.stringify(x);
  deepFreeze(x);
  assert.ok(merge(x).results.length > 0);
  assert.equal(JSON.stringify(x), before);
});

test('per_run lists only the differing fields, null for a removed one', () => {
  const x = input();
  const [s4, r3] = x.runs;
  const r2 = structuredClone(r3);
  r2.run = 'r2';
  apiOf({ apis: r3.apis }, 'convert_time_stamp').package = 'P3';
  delete apiOf({ apis: s4.apis }, 'convert_time_stamp').released_cloud;
  x.runs.push(r2);
  const api = apiOf(merge(x), 'convert_time_stamp');
  assert.deepEqual(api.per_run, { r3: { package: 'P3' }, s4: { released_cloud: null } });
  assert.equal(api.package, 'BASIS');
});

test('no per_run when the runs agree on an api', () => {
  assert.ok(!('per_run' in apiOf(merge(input()), 'convert_utclong')));
});

test('differs ignores key order in outputs', () => {
  const x = input();
  const [s4, r3] = x.runs;
  r3.results = [{ ...r3.results[0], outputs: { a: '1', b: '2' } }];
  s4.results = [{ ...r3.results[0], outputs: { b: '2', a: '1' } }];
  const cell = Object.values(merge(x).matrix.convert_time_stamp)[0];
  assert.equal(Object.keys(cell.runs).length, 2);
  assert.equal(cell.differs, false);
});

test('absent and explicit null sy_subrc and exception compare equal', () => {
  const x = input();
  const [s4, r3] = x.runs;
  r3.results = [{ ...r3.results[0], outcome: 'value' }];
  s4.results = [{ ...r3.results[0], sy_subrc: null, exception: null }];
  const cell = Object.values(merge(x).matrix.convert_time_stamp)[0];
  assert.equal(Object.keys(cell.runs).length, 2);
  assert.equal(cell.differs, false);
});

test('only the published system fields reach measured', () => {
  const x = input();
  for (const r of x.runs) Object.assign(r.system, { sid: 'QX7Z', client: '8159', host: 'qx7z.example.internal' });
  const m = merge(x);
  for (const s of m.measured) {
    assert.deepEqual(Object.keys(s).sort(), ['date', 'db', 'dst_param', 'kernel', 'product', 'release', 'run', 'tzone_system', 'user_tzone']);
  }
  assert.ok(!JSON.stringify(m).includes('QX7Z'));
});

test('recommendations may be missing or an array', () => {
  const x = input();
  x.recommendations = undefined;
  assert.deepEqual(merge(x).recommendations, []);
  x.recommendations = [{ api: 'a' }];
  assert.equal(merge(x).recommendations.length, 1);
});

test('a run is read from its parts', () => {
  const m = merge(input());
  const apisOfR3 = new Set(m.results.filter((r) => r.run === 'r3').map((r) => r.api));
  assert.deepEqual([...apisOfR3].sort(), ['convert_time_stamp', 'ib_convert_into_timestamp']);
  assert.deepEqual(m.measured.map((x) => x.run), ['r3', 's4']);
  assert.deepEqual(Object.keys(m.zones.r3), ['CET']);
});

test('absent apis are listed per run and apis only absent appear in apis', () => {
  const x = input();
  assert.deepEqual(merge(x).absent, { r3: ['convert_utclong'], s4: [] });
  x.runs[0].absent = [{ id: 'only_absent', name: 'ONLY ABSENT', kind: 'function', package: 'BASIS', released_cloud: false, direction: 'lookup' }];
  const m = merge(x);
  assert.ok(m.apis.some((a) => a.id === 'only_absent'));
  assert.equal(m.matrix.only_absent, undefined);
});

test('measured api metadata beats absent metadata, whatever the run order', () => {
  for (const order of [[0, 1, 2], [2, 1, 0]]) {
    const x = input();
    const [s4, r3] = [x.runs[0], x.runs[1]];
    const utc = s4.apis.find((a) => a.id === 'convert_utclong');
    // r3 sorts before s4 and lists the api as absent, with different metadata.
    r3.absent[0] = { ...r3.absent[0], package: 'OTHER', released_cloud: !utc.released_cloud };
    x.runs = order.map((i) => x.runs[i]);
    const api = merge(x).apis.find((a) => a.id === 'convert_utclong');
    assert.equal(api.package, utc.package);
    assert.equal(api.released_cloud, utc.released_cloud);
  }
});

test('skipped catalogue entries stay out of not_measured; hand-written ones get the SAP name', () => {
  const x = input();
  const entry = { kind: 'function', package: 'P', released_cloud: false, direction: 'lookup', systems: ['r3'] };
  x.apis = {
    apis: [
      { ...entry, id: 'zz_skip', name: 'ZZ', skip: { de: 'z', en: 'z' } },
      { ...entry, id: 'measured', name: 'M', query: 'now', call: { type: 'function', function: 'M', in: {}, out: ['X'] } },
      { ...entry, id: 'a_skip', name: 'A_NAME', skip: { de: 'a', en: 'a' } },
      { ...entry, id: 'cl_abap_tstmp', name: 'CL_ABAP_TSTMP', query: 'now', call: { type: 'adapter', class: 'ZCL_TZM_X', needs: [] } },
    ],
  };
  const hand = load('empfehlungen.json').not_measured;
  assert.deepEqual(hand.map((n) => n.api), ['cl_abap_tstmp']);
  assert.deepEqual(merge(x).not_measured, [{ ...hand[0], name: 'CL_ABAP_TSTMP' }]);
});

test('merge works without a catalogue', () => {
  assert.deepEqual(merge(input()).not_measured, load('empfehlungen.json').not_measured);
});

test('the note of a catalogue entry is added to the measured api', () => {
  const x = input();
  const entry = { kind: 'function', package: 'P', released_cloud: false, direction: 'lookup', systems: ['r3'] };
  const note = { de: 'Fester Offset.', en: 'Fixed offset.' };
  x.apis = { apis: [{ ...entry, id: 'convert_time_stamp', name: 'CONVERT TIME STAMP', query: 'now', note, call: { type: 'adapter', class: 'ZCL_TZM_X', needs: [] } }] };
  const apis = merge(x).apis;
  assert.deepEqual(apis.find((a) => a.id === 'convert_time_stamp').note, note);
  assert.ok(apis.filter((a) => a.id !== 'convert_time_stamp').every((a) => !('note' in a)));
});

test('real data: clock readers are not marked as differing between R/3 and S/4, real differences are', async () => {
  const { loadData } = await import('../build.mjs');
  const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'data');
  const m = merge(loadData(root));
  const differs = (api) => Object.values(m.matrix[api] ?? {}).some((c) => c.differs);
  // Ignores the input and returns the current time: differs only by time of measurement.
  assert.equal(differs('cl_swf_utl_timecalc_input_local_to_utc'), false);
  assert.equal(differs('tz_location_systemclock'), false);
  // Real difference at the autumn switch.
  assert.equal(m.matrix.cl_abap_tstmp_systemtstmp_utc2syst['he-umschalt/vor'].differs, true);
});
