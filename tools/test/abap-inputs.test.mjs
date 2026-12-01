import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { rolesOf, applies, needsOf } from '../abap-inputs.mjs';

const cases = JSON.parse(readFileSync(fileURLToPath(new URL('../../data/faelle.json', import.meta.url)), 'utf8')).cases;
const caseOf = (id) => cases.find((c) => c.id === id);
const variant = (ref) => {
  const [c, v] = ref.split('/');
  const found = caseOf(c)?.variants.find((x) => x.id === v);
  assert.ok(found, `variant ${ref} exists`);
  return found;
};
const roles = (ref) => rolesOf(variant(ref));
const keysWith = (o, prefix) => Object.keys(o).filter((k) => k.startsWith(prefix));

test('a local time gives local date, time and time stamp, no utc and no dst', () => {
  const r = roles('he-doppelt-1/ohne-offset');
  assert.equal(r.local_date, '20261025');
  assert.equal(r.local_time, '023000');
  assert.equal(r.local_timestamp, '20261025023000');
  assert.deepEqual(keysWith(r, 'utc'), []);
  assert.ok(!('dst' in r));
});

test('the offset of a local time is dropped, never passed as dst', () => {
  const r = roles('sommer/zeitpunkt');
  assert.equal(r.local_time, '120000');
  assert.ok(!('dst' in r));
});

test('a utc time gives every utc role', () => {
  const r = roles('winter/zeitpunkt');
  assert.equal(r.utc_date, '20260115');
  assert.equal(r.utc_time, '110000');
  assert.equal(r.utc_timestamp, '20260115110000');
  assert.equal(r.utc_timestampl, '20260115110000.0000000');
  assert.equal(r.utclong, '2026-01-15T11:00:00.0000000');
});

test('year 1 in utc keeps its leading zeros', () => {
  assert.equal(roles('rand/jahr-1-utc').utc_timestamp, '00010101000000');
});

test('tz defaults to CET and tz_type to tznzone', () => {
  const r = roles('winter/zeitpunkt');
  assert.equal(r.tz, 'CET');
  assert.equal(r.tz_type, 'tznzone');
});

test('raw tz and tz_type win, an empty tz included', () => {
  assert.equal(roles('zone/klein').tz, 'cet');
  assert.equal(roles('initial/zone-leer').tz, '');
  assert.equal(roles('zone/als-string').tz_type, 'string');
});

test('dst comes only from raw', () => {
  assert.equal(roles('daylight/doppelt-x').dst, 'X');
  assert.equal(roles('daylight/doppelt-leer').dst, ' ');
});

test('query comes only from raw', () => {
  const r = roles('umgebung-jetzt/jetzt');
  assert.equal(r.query, 'now');
  assert.ok(!('query' in roles('winter/zeitpunkt')));
});

test('raw date and time set the local and the utc date and time', () => {
  const r = roles('historisch/1990-09-23-ortszeit');
  assert.equal(r.local_date, '19900923');
  assert.equal(r.local_time, '023000');
  assert.equal(r.utc_date, '19900923');
  assert.equal(r.utc_time, '023000');
  assert.ok(!('local_timestamp' in r));
  assert.ok(!('utc_timestamp' in r));
});

test('a raw time stamp sets the local and the utc time stamp, and no date', () => {
  const r = roles('initial/ts-0');
  assert.equal(r.utc_timestamp, '0');
  assert.equal(r.local_timestamp, '0');
  assert.ok(!('local_date' in r));
  assert.ok(!('utc_timestampl' in r));
});

test('raw timestampl and utclong set only their own role', () => {
  const l = roles('fr-umschalt/vor-bruchteil');
  assert.deepEqual(Object.keys(l).sort(), ['tz', 'tz_type', 'utc_timestampl']);
  assert.equal(l.utc_timestampl, '20260329005959.9999999');
  const u = roles('initial/utclong-initial');
  assert.deepEqual(Object.keys(u).sort(), ['tz', 'tz_type', 'utclong']);
  assert.equal(u.utclong, '');
});

test('raw never mixes with local or utc in the same group', () => {
  const v = { id: 'x', name: {}, inputs: { local: '2026-01-15T12:00:00+01:00', utc: '2026-01-15T11:00:00Z', raw: { date: '20260230' } } };
  const r = rolesOf(v);
  assert.equal(r.local_date, '20260230');
  assert.equal(r.utc_date, '20260230');
  assert.ok(!('local_time' in r));
  assert.ok(!('utc_time' in r));
  // The time stamp group is untouched by raw date.
  assert.equal(r.local_timestamp, '20260115120000');
  const t = rolesOf({ ...v, inputs: { ...v.inputs, raw: { utclong: '' } } });
  assert.equal(t.utclong, '');
  assert.ok(!('utc_timestamp' in t));
  assert.ok(!('utc_timestampl' in t));
  assert.ok(!('local_timestamp' in t));
  assert.equal(t.local_date, '20260115');
});

test('every variant yields at least one role besides tz and tz_type', () => {
  for (const c of cases) {
    for (const v of c.variants) {
      const own = Object.keys(rolesOf(v)).filter((k) => k !== 'tz' && k !== 'tz_type');
      assert.ok(own.length > 0, `${c.id}/${v.id}`);
    }
  }
});

test('needs come from the in mapping without tz, tz_type, dst and constants', () => {
  const api = { call: { type: 'function', in: { A: 'local_date', B: 'tz', C: 'dst', D: { const: '1' }, E: 'local_time', F: 'tz_type' }, out: ['X'] } };
  assert.deepEqual(needsOf(api), ['local_date', 'local_time']);
  assert.deepEqual(needsOf({ call: { type: 'adapter', class: 'X', needs: ['utc_timestamp'] } }), ['utc_timestamp']);
  assert.deepEqual(needsOf({ skip: { de: 'x', en: 'x' } }), []);
});

test('a role marked required counts as a need, dst included', () => {
  const api = { call: { type: 'method', class: 'C', method: 'M', in: { LOC_DATE: 'local_date', LOC_TIME: 'local_time', LOC_DST: 'dst' }, required: ['dst'], out: ['X'] } };
  assert.deepEqual(needsOf(api), ['local_date', 'local_time', 'dst']);
  assert.equal(applies(api, caseOf('daylight'), variant('daylight/doppelt-x')), true);
  assert.equal(applies(api, caseOf('he-doppelt-1'), variant('he-doppelt-1/ohne-offset')), false);
});

test('a malformed local or utc value is refused with a clear message', () => {
  assert.throws(() => rolesOf({ id: 'x', inputs: { local: '2026-01-15 12:00' } }), /local.*2026-01-15 12:00/);
  assert.throws(() => rolesOf({ id: 'x', inputs: { utc: 42 } }), /utc/);
});

const l2u = { id: 'l2u', call: { type: 'function', in: { I_DATLO: 'local_date', I_TIMLO: 'local_time', I_TZONE: 'tz' }, out: ['E'] } };

test('a local-to-utc api does not apply to a utc-only variant', () => {
  assert.equal(applies(l2u, caseOf('historisch'), variant('historisch/1985-sommer')), false);
  assert.equal(applies(l2u, caseOf('winter'), variant('winter/zeitpunkt')), true);
});

test('an explicit needs list is used as given', () => {
  assert.equal(applies({ needs: ['utc_timestamp'] }, caseOf('winter'), variant('winter/zeitpunkt')), true);
  assert.equal(applies({ needs: ['utc_timestamp'] }, caseOf('he-doppelt-1'), variant('he-doppelt-1/ohne-offset')), false);
});

test('a query api applies only to its query', () => {
  const api = { id: 'q', query: 'now', call: { type: 'adapter', class: 'X', needs: [] } };
  assert.equal(applies(api, caseOf('umgebung-jetzt'), variant('umgebung-jetzt/jetzt')), true);
  assert.equal(applies(api, caseOf('umgebung-systemzone'), variant('umgebung-systemzone/systemzone')), false);
  assert.equal(applies(api, caseOf('winter'), variant('winter/zeitpunkt')), false);
});

test('a query variant applies only to apis with a query', () => {
  const api = { id: 'tz', cases: ['umgebung-jetzt', 'zone'], call: { type: 'function', in: { TZ: 'tz' }, out: ['X'] } };
  assert.equal(applies(api, caseOf('umgebung-jetzt'), variant('umgebung-jetzt/jetzt')), false);
});

test('cases limit an api to those cases', () => {
  const api = { id: 'c', cases: ['zone'], call: { type: 'function', in: { TZ: 'tz' }, out: ['X'] } };
  assert.equal(applies(api, caseOf('zone'), variant('zone/klein')), true);
  assert.equal(applies(api, caseOf('winter'), variant('winter/zeitpunkt')), false);
});

test('a skipped api applies to nothing', () => {
  assert.equal(applies({ id: 's', skip: { de: 'x', en: 'x' } }, caseOf('winter'), variant('winter/zeitpunkt')), false);
});
