import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateCases } from '../schema.mjs';

const faelle = JSON.parse(readFileSync(new URL('../../data/faelle.json', import.meta.url), 'utf8'));
const byId = new Map(faelle.cases.map((c) => [c.id, c]));
const allVariants = faelle.cases.flatMap((c) => c.variants.map((v) => ({ c, v, where: `${c.id}/${v.id}` })));

const SPEC_IDS = [
  'winter', 'sommer', 'fr-vor-2', 'fr-luecke', 'fr-nach-3', 'fr-umschalt', 'he-vor-2',
  'he-doppelt-1', 'he-doppelt-2', 'he-nach-3', 'he-umschalt', 'abend-sommer', 'abend-winter',
  'fr-abend', 'he-abend', 'silvester', 'schalttag', 'fr-2024-monatsende', 'historisch',
  'initial', 'ungueltig', 'zone', 'rand', 'daylight',
];
// Cases added after the spec, kept between the spec cases and the umgebung cases.
const EXTRA_IDS = ['mitternacht', 'zukunft', 'vorrang'];
const UMGEBUNG_IDS = ['umgebung-systemzone', 'umgebung-benutzerzone', 'umgebung-jetzt'];
const RAW_KEYS = ['timestamp', 'timestampl', 'utclong', 'date', 'time', 'tz', 'tz_type', 'dst', 'query'];
// Raw keys a zeitpunkt case may use: other representations of an instant in
// German time (long time stamp, date and time, summer time flag), never a zone.
const ZEITPUNKT_RAW_KEYS = ['timestampl', 'date', 'time', 'dst'];
const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;

// The EU rule (since 1996), implemented independently of the catalogue:
// summer time from the last Sunday of March 01:00 UTC to the last Sunday of
// October 01:00 UTC. lastSunday and euOffsetHours are only meant for years
// >= 1996; earlier rules differ (see the case historisch).
const HOUR = 3600 * 1000;
function lastSunday(year, month) {
  const d = new Date(Date.UTC(year, month + 1, 0)); // last day of the month
  d.setUTCDate(d.getUTCDate() - d.getUTCDay());
  return d;
}
const switchAt = (year, month) => lastSunday(year, month).getTime() + HOUR;
function euOffsetHours(utcMs) {
  const year = new Date(utcMs).getUTCFullYear();
  return utcMs >= switchAt(year, 2) && utcMs < switchAt(year, 9) ? 2 : 1;
}
// Parses a local time (offset or not) as if it were UTC wall-clock time.
const wallMs = (local) => Date.parse(`${local.slice(0, 19)}Z`);
// Offset in hours (signed), or null if the local time has none.
function offsetOf(local) {
  const m = /([+-])(\d\d):00$/.exec(local);
  return m ? (m[1] === '-' ? -1 : 1) * Number(m[2]) : null;
}
const yearOf = (iso) => Number(iso.slice(0, 4));

test('the catalogue validates', () => {
  assert.deepEqual(validateCases(faelle), []);
});

test('every case of the spec is there', () => {
  for (const id of SPEC_IDS) {
    assert.ok(byId.has(id), `missing case ${id}`);
  }
  // The catalogue keeps the order of the spec table, then the cases added
  // later, environment cases last.
  assert.deepEqual(faelle.cases.map((c) => c.id), [...SPEC_IDS, ...EXTRA_IDS, ...UMGEBUNG_IDS]);
  for (const id of UMGEBUNG_IDS) {
    assert.equal(byId.get(id)?.kind, 'umgebung', `${id} must be an umgebung case`);
  }
});

test('pinned inputs', () => {
  const has = (caseId, pred) => byId.get(caseId).variants.some((v) => pred(v.inputs));
  assert.ok(has('he-doppelt-1', (i) => i.utc === '2026-10-25T00:30:00Z' && i.local === '2026-10-25T02:30:00+02:00'),
    'he-doppelt-1: needs a variant with utc 2026-10-25T00:30:00Z and local 2026-10-25T02:30:00+02:00');
  assert.ok(has('he-doppelt-2', (i) => i.utc === '2026-10-25T01:30:00Z' && i.local === '2026-10-25T02:30:00+01:00'),
    'he-doppelt-2: needs a variant with utc 2026-10-25T01:30:00Z and local 2026-10-25T02:30:00+01:00');
  assert.ok(has('fr-luecke', (i) => i.local === '2026-03-29T02:30:00' && !('utc' in i)),
    'fr-luecke: needs a variant with local 2026-03-29T02:30:00 and no utc');
  assert.equal(byId.get('schalttag').variants.length, 4, 'schalttag: needs exactly four variants');
  assert.ok(has('schalttag', (i) => i.utc === '2000-02-29T12:00:00Z'), 'schalttag: needs a variant with utc 2000-02-29T12:00:00Z');
  assert.ok(has('schalttag', (i) => i.utc === '2024-02-29T23:30:00Z'), 'schalttag: needs a variant with utc 2024-02-29T23:30:00Z');
  assert.ok(has('historisch', (i) => i.utc === '1990-09-30T01:30:00Z'), 'historisch: needs a variant with utc 1990-09-30T01:30:00Z');
  assert.ok(has('historisch', (i) => i.utc === '1985-07-15T12:00:00Z'), 'historisch: needs a variant with utc 1985-07-15T12:00:00Z');
});

test('ids are lowercase kebab-case', () => {
  for (const { c, v, where } of allVariants) {
    assert.match(c.id, ID, c.id);
    assert.match(v.id, ID, where);
  }
});

test('local inputs are 1996 or later', () => {
  for (const { v, where } of allVariants) {
    const { local } = v.inputs;
    if (local !== undefined) {
      assert.ok(yearOf(local) >= 1996, `${where}: local inputs before 1996 are not allowed (use utc or raw)`);
    }
  }
});

test('every utc input agrees with its local input under the EU rule', () => {
  for (const { v, where } of allVariants) {
    const { local, utc } = v.inputs;
    if (local === undefined || offsetOf(local) === null || yearOf(local) < 1996) {
      continue;
    }
    const instant = wallMs(local) - offsetOf(local) * HOUR;
    assert.equal(offsetOf(local), euOffsetHours(instant), `${where}: wrong offset for ${local}`);
    if (utc !== undefined) {
      assert.equal(new Date(instant).toISOString().replace('.000Z', 'Z'), utc, `${where}: local and utc differ`);
    }
  }
});

test('local times without offset lie in the spring gap or the repeated autumn hour', () => {
  for (const { v, where } of allVariants) {
    const { local } = v.inputs;
    if (local === undefined || offsetOf(local) !== null) {
      continue;
    }
    const year = yearOf(local);
    const wall = wallMs(local);
    // Both happen on the switching Sunday between 02:00 and 03:00 local time.
    const inHour = (month) => {
      const twoOClock = lastSunday(year, month).getTime() + 2 * HOUR;
      return wall >= twoOClock && wall < twoOClock + HOUR;
    };
    assert.ok(inHour(2) || inHour(9), `${where}: ${local} has no offset but is not ambiguous or nonexistent`);
    assert.equal(v.inputs.utc, undefined, `${where}: an ambiguous or nonexistent local time cannot have a utc`);
  }
});

test('raw inputs use only the agreed vocabulary, with string values', () => {
  for (const { v, where } of allVariants) {
    for (const [k, val] of Object.entries(v.inputs.raw ?? {})) {
      assert.ok(RAW_KEYS.includes(k), `${where}: unknown raw key ${k}`);
      assert.equal(typeof val, 'string', `${where}: raw.${k} must be a string`);
    }
  }
});

test('case kinds fit their inputs', () => {
  for (const { c, v, where } of allVariants) {
    if (c.kind === 'umgebung') {
      assert.deepEqual(Object.keys(v.inputs), ['raw'], `${where}: umgebung takes only raw`);
      assert.ok(v.inputs.raw.query, `${where}: umgebung needs raw.query`);
    }
    if (c.kind === 'zeitpunkt') {
      for (const k of Object.keys(v.inputs.raw ?? {})) {
        assert.ok(ZEITPUNKT_RAW_KEYS.includes(k), `${where}: zeitpunkt cases take local/utc and raw ${ZEITPUNKT_RAW_KEYS.join('/')} only`);
      }
    }
  }
});

test('raw time stamps have the agreed shape', () => {
  for (const { v, where } of allVariants) {
    const { utclong, timestampl } = v.inputs.raw ?? {};
    if (utclong !== undefined) {
      assert.match(utclong, /^(|\d{4}-\d\d-\d\d \d\d:\d\d:\d\d(\.\d{7})?)$/, `${where}: raw.utclong`);
    }
    if (timestampl !== undefined) {
      assert.match(timestampl, /^-?\d{1,15}\.\d{7}$/, `${where}: raw.timestampl`);
    }
  }
});

test('no two variants in the catalogue have the same inputs', () => {
  // Canonical form: keys sorted at every level, so key order does not matter.
  const canon = (o) => (o !== null && typeof o === 'object'
    ? `{${Object.keys(o).sort().map((k) => `${JSON.stringify(k)}:${canon(o[k])}`).join(',')}}`
    : JSON.stringify(o));
  // The one deliberate repeat: an offset-less local time in the repeated
  // autumn hour is one input with two readings, so it belongs to both
  // he-doppelt cases, under the same variant id.
  const DOPPELT = ['he-doppelt-1', 'he-doppelt-2'];
  const repeatedHourOnly = (inputs) => {
    const keys = Object.keys(inputs);
    if (keys.length !== 1 || keys[0] !== 'local' || offsetOf(inputs.local) !== null) {
      return false;
    }
    const twoOClock = lastSunday(yearOf(inputs.local), 9).getTime() + 2 * HOUR;
    const wall = wallMs(inputs.local);
    return wall >= twoOClock && wall < twoOClock + HOUR;
  };
  const allowedRepeat = (a, b) =>
    DOPPELT.includes(a.c.id) && DOPPELT.includes(b.c.id) && a.c.id !== b.c.id &&
    a.v.id === b.v.id && repeatedHourOnly(a.v.inputs);
  const seen = new Map();
  for (const entry of allVariants) {
    const key = canon(entry.v.inputs);
    const others = seen.get(key) ?? [];
    for (const other of others) {
      assert.ok(allowedRepeat(other, entry), `${other.where} and ${entry.where} have the same inputs`);
    }
    seen.set(key, [...others, entry]);
  }
});
