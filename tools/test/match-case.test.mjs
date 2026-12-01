import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { matchCase } from '../../site-src/match-case.mjs';

const faelle = JSON.parse(readFileSync(new URL('../../data/faelle.json', import.meta.url), 'utf8'));
const caseIds = new Set(faelle.cases.map((c) => c.id));
const m = (input) => matchCase(input, faelle);
const ids = (r) => r.candidates.map((c) => c.case);

function assertShape(r) {
  assert.equal(typeof r.reason.de, 'string');
  assert.equal(typeof r.reason.en, 'string');
  assert.ok(r.reason.de.length > 0 && r.reason.en.length > 0);
  assert.equal(typeof r.nonexistent, 'boolean');
  for (const c of r.candidates) assert.ok(caseIds.has(c.case), `unknown case ${c.case}`);
}

// Review focus 1: an offset-less local time in the repeated October hour shows
// BOTH readings; one in the missing March hour says it does not exist.

test('repeated October hour without an offset yields both candidates', () => {
  const r = m('2026-10-25T02:30:00');
  assertShape(r);
  assert.equal(r.nonexistent, false);
  assert.deepEqual(r.candidates, [
    { case: 'he-doppelt-1', variant: 'ohne-offset', instantUtc: '2026-10-25T00:30:00Z', reading: 'sommer' },
    { case: 'he-doppelt-2', variant: 'ohne-offset', instantUtc: '2026-10-25T01:30:00Z', reading: 'winter' },
  ]);
});

test('repeated October hour with +01:00 yields only he-doppelt-2', () => {
  const r = m('2026-10-25T02:30:00+01:00');
  assert.deepEqual(r.candidates, [
    { case: 'he-doppelt-2', variant: 'winterzeit', instantUtc: '2026-10-25T01:30:00Z', reading: 'winter' },
  ]);
});

test('repeated October hour with +02:00 yields only he-doppelt-1', () => {
  const r = m('2026-10-25T02:30:00+02:00');
  assert.deepEqual(r.candidates, [
    { case: 'he-doppelt-1', variant: 'sommerzeit', instantUtc: '2026-10-25T00:30:00Z', reading: 'sommer' },
  ]);
});

test('missing March hour without an offset does not exist', () => {
  const r = m('2026-03-29T02:30:00');
  assertShape(r);
  assert.equal(r.nonexistent, true);
  assert.equal(r.candidates.length, 1);
  assert.equal(r.candidates[0].case, 'fr-luecke');
  assert.equal(r.candidates[0].variant, 'ortszeit');
  assert.equal(r.candidates[0].instantUtc, undefined);
  assert.equal(r.candidates[0].reading, undefined);
  assert.match(r.reason.de, /gibt es .*nicht/);
  assert.match(r.reason.en, /does not exist/);
});

test('missing March hour 02:00 and 02:59:59 also do not exist', () => {
  assert.equal(m('2026-03-29T02:00:00').nonexistent, true);
  assert.equal(m('2026-03-29T02:59:59').nonexistent, true);
  assert.equal(m('2026-03-29T03:00:00').nonexistent, false);
});

test('spring switch day', () => {
  assert.deepEqual(m('2026-03-29T00:59:59Z').candidates, [
    { case: 'fr-umschalt', variant: 'vor', instantUtc: '2026-03-29T00:59:59Z', reading: 'winter' },
  ]);
  assert.deepEqual(m('2026-03-29T01:00:00Z').candidates, [
    { case: 'fr-umschalt', variant: 'nach', instantUtc: '2026-03-29T01:00:00Z', reading: 'sommer' },
  ]);
  assert.deepEqual(ids(m('2026-03-29T03:00:00+02:00')), ['fr-umschalt']);
  assert.deepEqual(ids(m('2026-03-29T01:59:59')), ['fr-umschalt']);
  const nach = m('2026-03-29T01:30:00Z');
  assert.deepEqual(nach.candidates, [
    { case: 'fr-nach-3', variant: 'zeitpunkt', instantUtc: '2026-03-29T01:30:00Z', reading: 'sommer' },
  ]);
  assert.deepEqual(m('2026-03-29T01:30:00').candidates[0].variant, 'zeitpunkt');
  assert.equal(m('2026-03-29T01:30:00').candidates[0].case, 'fr-vor-2');
  const early = m('2026-03-29T00:10:00');
  assert.deepEqual(ids(early), ['fr-vor-2']);
  assert.equal(early.candidates[0].variant, undefined);
  assert.deepEqual(ids(m('2026-03-29T12:00:00')), ['fr-nach-3']);
  assert.deepEqual(ids(m('2026-03-29T22:30:00Z')), ['fr-abend']);
  assert.equal(m('2026-03-29T22:30:00Z').candidates[0].variant, 'zeitpunkt');
});

test('autumn switch day', () => {
  assert.deepEqual(m('2026-10-25T00:59:59Z').candidates, [
    { case: 'he-umschalt', variant: 'vor', instantUtc: '2026-10-25T00:59:59Z', reading: 'sommer' },
  ]);
  assert.deepEqual(m('2026-10-25T02:00:00+01:00').candidates, [
    { case: 'he-umschalt', variant: 'nach', instantUtc: '2026-10-25T01:00:00Z', reading: 'winter' },
  ]);
  assert.deepEqual(ids(m('2026-10-25T01:30:00+02:00')), ['he-vor-2']);
  assert.equal(m('2026-10-25T01:30:00+02:00').candidates[0].variant, 'zeitpunkt');
  assert.deepEqual(ids(m('2026-10-25T03:30:00')), ['he-nach-3']);
  assert.deepEqual(ids(m('2026-10-25T23:30:00Z')), ['he-abend']);
  // Without an offset the repeated hour is always both passes, never he-umschalt.
  for (const lt of ['02:00:00', '02:30:00', '02:59:59']) {
    assert.deepEqual(ids(m(`2026-10-25T${lt}`)), ['he-doppelt-1', 'he-doppelt-2'], lt);
  }
  assert.deepEqual(m('2026-10-25T02:59:59').candidates.map((c) => c.instantUtc),
    ['2026-10-25T00:59:59Z', '2026-10-25T01:59:59Z']);
  // With an offset the exact UTC seconds keep the umschalt rule.
  assert.deepEqual(ids(m('2026-10-25T02:59:59+02:00')), ['he-umschalt']);
  assert.equal(m('2026-10-25T02:59:59+02:00').candidates[0].variant, 'vor');
  assert.equal(m('2026-10-25T02:00:00+01:00').candidates[0].variant, 'nach');
  assert.deepEqual(ids(m('2026-10-25T01:59:59')), ['he-vor-2']);
  assert.deepEqual(ids(m('2026-10-25T03:00:00')), ['he-nach-3']);
});

// Offset-less boundary variants (added to data/faelle.json separately): an
// inline catalogue copy so these tests do not depend on that data change.
function withBoundaryVariants() {
  const local = (id, lt, de) => ({ id, name: { de, en: de }, inputs: { local: lt } });
  const extra = {
    'he-doppelt-1': [local('ohne-offset-0200', '2026-10-25T02:00:00', '02:00'), local('ohne-offset-0259', '2026-10-25T02:59:59', '02:59:59')],
    'he-doppelt-2': [local('ohne-offset-0200', '2026-10-25T02:00:00', '02:00'), local('ohne-offset-0259', '2026-10-25T02:59:59', '02:59:59')],
    'fr-luecke': [local('ortszeit-0200', '2026-03-29T02:00:00', '02:00'), local('ortszeit-0259', '2026-03-29T02:59:59', '02:59:59')],
  };
  return structuredClone(faelle.cases).map((c) => (extra[c.id] ? { ...c, variants: [...c.variants, ...extra[c.id]] } : c));
}

test('offset-less boundary variants of the repeated and the missing hour', () => {
  const cat = withBoundaryVariants();
  for (const [lt, v] of [['02:00:00', 'ohne-offset-0200'], ['02:30:00', 'ohne-offset'], ['02:59:59', 'ohne-offset-0259']]) {
    const r = matchCase(`2026-10-25T${lt}`, cat);
    assert.deepEqual(r.candidates.map((c) => [c.case, c.variant, c.reading]),
      [['he-doppelt-1', v, 'sommer'], ['he-doppelt-2', v, 'winter']], lt);
  }
  for (const [lt, v] of [['02:00:00', 'ortszeit-0200'], ['02:30:00', 'ortszeit'], ['02:59:59', 'ortszeit-0259']]) {
    const r = matchCase(`2026-03-29T${lt}`, cat);
    assert.equal(r.nonexistent, true);
    assert.deepEqual(r.candidates, [{ case: 'fr-luecke', variant: v }], lt);
  }
  // Inputs with an offset still go to he-umschalt.
  assert.deepEqual(matchCase('2026-10-25T02:00:00+01:00', cat).candidates[0],
    { case: 'he-umschalt', variant: 'nach', instantUtc: '2026-10-25T01:00:00Z', reading: 'winter' });
  assert.deepEqual(matchCase('2026-10-25T02:59:59+02:00', cat).candidates[0],
    { case: 'he-umschalt', variant: 'vor', instantUtc: '2026-10-25T00:59:59Z', reading: 'sommer' });
});

test('variants whose local input carries an offset are not matched by the offset-less spelling', () => {
  const cat = structuredClone(faelle.cases).map((c) => (c.id !== 'winter' ? c : {
    ...c,
    variants: [
      { id: 'hh', name: { de: 'x', en: 'x' }, inputs: { local: '2026-01-20T12:00:00+01' } },
      { id: 'hhmm', name: { de: 'x', en: 'x' }, inputs: { local: '2026-01-20T12:00:00+0100' } },
    ],
  }));
  assert.equal(matchCase('2026-01-20T12:00:00', cat).candidates[0].variant, undefined);
});

test('date-change cases', () => {
  assert.deepEqual(m('2026-12-31T23:30:00Z').candidates, [
    { case: 'silvester', variant: 'zeitpunkt', instantUtc: '2026-12-31T23:30:00Z', reading: 'winter' },
  ]);
  assert.deepEqual(m('2024-02-28T23:30:00Z').candidates, [
    { case: 'schalttag', variant: 'utc-28-23-30', instantUtc: '2024-02-28T23:30:00Z', reading: 'winter' },
  ]);
  assert.equal(m('2024-02-29T23:30:00Z').candidates[0].variant, 'utc-29-23-30');
  assert.equal(m('2024-02-29T12:00:00+01:00').candidates[0].variant, 'mittag');
  const leapOther = m('2024-02-29T13:00:00Z');
  assert.deepEqual(ids(leapOther), ['schalttag']);
  assert.equal(leapOther.candidates[0].variant, undefined);
  // 28 Feb of a non-leap year is an ordinary evening.
  assert.deepEqual(ids(m('2026-02-28T23:30:00Z')), ['abend-winter']);
  assert.deepEqual(m('2026-07-15T22:30:00Z').candidates, [
    { case: 'abend-sommer', variant: 'zeitpunkt', instantUtc: '2026-07-15T22:30:00Z', reading: 'sommer' },
  ]);
  assert.deepEqual(ids(m('2026-01-15T23:30:00Z')), ['abend-winter']);
});

test('ordinary days', () => {
  assert.deepEqual(m('2026-01-15T12:00:00').candidates, [
    { case: 'winter', variant: 'zeitpunkt', instantUtc: '2026-01-15T11:00:00Z', reading: 'winter' },
  ]);
  assert.deepEqual(m('2026-07-15T12:00:00+02:00').candidates, [
    { case: 'sommer', variant: 'zeitpunkt', instantUtc: '2026-07-15T10:00:00Z', reading: 'sommer' },
  ]);
  const other = m('2026-01-20T12:00:00');
  assert.deepEqual(ids(other), ['winter']);
  assert.equal(other.candidates[0].variant, undefined);
});

test('other years map to the same kind of case and say so', () => {
  const r = m('2031-10-26T02:30:00');
  assertShape(r);
  assert.deepEqual(ids(r), ['he-doppelt-1', 'he-doppelt-2']);
  assert.deepEqual(r.candidates.map((c) => c.instantUtc), ['2031-10-26T00:30:00Z', '2031-10-26T01:30:00Z']);
  assert.ok(r.candidates.every((c) => c.variant === undefined));
  assert.match(r.reason.de, /2026/);
  assert.match(r.reason.de, /gleichartig/);
  assert.match(r.reason.en, /2026/);

  const gap = m('2031-03-30T02:30:00');
  assert.equal(gap.nonexistent, true);
  assert.equal(gap.candidates[0].case, 'fr-luecke');
  assert.equal(gap.candidates[0].variant, undefined);

  const winter = m('2027-01-15T12:00:00');
  assert.deepEqual(ids(winter), ['winter']);
  assert.equal(winter.candidates[0].variant, undefined);
  assert.match(winter.reason.de, /2026/);
});

test('2024 spring switch: the catalogue pins these instants in fr-2024-monatsende', () => {
  const gap = m('2024-03-31T02:30:00');
  assert.equal(gap.nonexistent, true);
  assert.deepEqual(gap.candidates, [{ case: 'fr-2024-monatsende', variant: 'luecke' }]);
  assert.deepEqual(m('2024-03-31T00:59:59Z').candidates, [
    { case: 'fr-2024-monatsende', variant: 'vor', instantUtc: '2024-03-31T00:59:59Z', reading: 'winter' },
  ]);
  // Other times that day match the kind only.
  assert.deepEqual(ids(m('2024-03-31T12:00:00')), ['fr-nach-3']);
});

test('before 1996: historisch', () => {
  const r = m('1985-07-15T12:00:00Z');
  assertShape(r);
  assert.deepEqual(ids(r), ['historisch']);
  assert.equal(r.candidates[0].variant, '1985-sommer');
  assert.equal(r.candidates[0].instantUtc, '1985-07-15T12:00:00Z');
  assert.match(r.reason.de, /abweichen/);

  const sep = m('1990-09-30T01:30:00Z');
  assert.deepEqual(sep.candidates[0], { case: 'historisch', variant: '1990-september', instantUtc: '1990-09-30T01:30:00Z' });

  const local = m('1990-09-30T03:30:00');
  assert.deepEqual(local.candidates, [{ case: 'historisch' }]);
  assert.equal(local.nonexistent, false);

  const pinned = m('1970-01-01T00:00:00Z');
  assert.deepEqual(pinned.candidates, [{ case: 'historisch', variant: '1970-epoche', instantUtc: '1970-01-01T00:00:00Z' }]);

  const other = m('1970-01-01T00:00:01Z');
  assert.deepEqual(other.candidates, [{ case: 'historisch', instantUtc: '1970-01-01T00:00:01Z' }]);
});

test('after 2099: kind match with a warning pointing to historisch', () => {
  const r = m('2100-07-15T12:00:00');
  assertShape(r);
  assert.deepEqual(r.candidates, [{ case: 'sommer', instantUtc: '2100-07-15T10:00:00Z', reading: 'sommer' }]);
  assert.match(r.reason.de, /2099/);
  assert.match(r.reason.de, /historisch/);
  assert.match(r.reason.en, /historisch/);
});

test('exact catalogue inputs of other cases are shown with that case', () => {
  assert.deepEqual(m('9999-12-31T23:59:59Z').candidates, [
    { case: 'rand', variant: 'jahr-9999-utc', instantUtc: '9999-12-31T23:59:59Z', reading: 'winter' },
  ]);
  assert.deepEqual(m('0001-01-01T00:00:00Z').candidates, [
    { case: 'rand', variant: 'jahr-1-utc', instantUtc: '0001-01-01T00:00:00Z' },
  ]);
});

test('two candidates of the same kind of year share one note', () => {
  const r = m('2031-10-26T02:30:00');
  assert.equal(r.reason.de.split('2026').length - 1, 1);
});

test('accepted input forms', () => {
  const want = '2026-01-15T11:00:00Z';
  for (const input of [
    '2026-01-15T12:00:00', '2026-01-15 12:00:00', '2026-01-15T12:00', '2026-01-15T12:00:00+01:00',
    '2026-01-15T12:00:00+0100', '2026-01-15T11:00:00Z', '2026-01-15T11:00:00z', ' 2026-01-15T12:00 ',
    '2026-01-15T12:00:00.000',
  ]) {
    const r = m(input);
    assert.equal(r.candidates.length, 1, input);
    assert.equal(r.candidates[0].instantUtc, want, input);
    assert.equal(r.candidates[0].case, 'winter', input);
  }
});

test('the catalogue may be passed as the cases array', () => {
  assert.deepEqual(matchCase('2026-01-15T12:00:00', faelle.cases), m('2026-01-15T12:00:00'));
});

test('invalid input yields no candidates and an explanation, never an exception', () => {
  for (const input of [
    '', 'abc', '2026-02-30T12:00:00', '2026-13-01T12:00:00', '2026-01-15T24:00:00', '2026-01-15T12:60:00',
    '2026-01-15', '2026-01-15T12:00:00+25:00', '2025-02-29T12:00:00', undefined, null, 42,
  ]) {
    const r = m(input);
    assertShape(r);
    assert.deepEqual(r.candidates, [], String(input));
    assert.equal(r.nonexistent, false);
    assert.match(r.reason.en, /not understood/);
  }
});

test('an offset that is not the German one is used, and the reason says so', () => {
  const r = m('2026-07-15T12:00:00+01:00');
  assert.deepEqual(r.candidates, [{ case: 'sommer', instantUtc: '2026-07-15T11:00:00Z', reading: 'sommer' }]);
  assert.match(r.reason.de, /\+01:00/);
  assert.match(r.reason.de, /\+02:00/);
  assert.match(r.reason.en, /not the German offset/);

  const ny = m('2026-07-15T12:00:00-04:00');
  assert.deepEqual(ids(ny), ['sommer']);
  assert.equal(ny.candidates[0].instantUtc, '2026-07-15T16:00:00Z');
  assert.match(ny.reason.en, /-04:00/);

  assert.doesNotMatch(m('2026-07-15T12:00:00+02:00').reason.en, /not the German offset/);
  assert.doesNotMatch(m('2026-07-15T10:00:00Z').reason.en, /not the German offset/);
});

test('a computed variant id missing from the catalogue is omitted', () => {
  const stripped = faelle.cases.map((c) => (c.id === 'he-doppelt-1' ? { ...c, variants: [] } : c));
  const r = matchCase('2026-10-25T02:30:00', stripped);
  assert.deepEqual(r.candidates[0], { case: 'he-doppelt-1', instantUtc: '2026-10-25T00:30:00Z', reading: 'sommer' });
  assert.equal(r.candidates[1].variant, 'ohne-offset');
});

// Independent reference: Intl with the IANA zone Europe/Berlin.
const berlin = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Europe/Berlin', hourCycle: 'h23', timeZoneName: 'shortOffset',
  year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
});
function berlinOf(t) {
  const p = Object.fromEntries(berlin.formatToParts(new Date(t)).map((x) => [x.type, x.value]));
  return {
    local: `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}`,
    reading: p.timeZoneName === 'GMT+2' ? 'sommer' : 'winter',
  };
}
const isoOf = (t) => new Date(t).toISOString().replace('.000Z', 'Z');
function lastSundayUtc(year, month0) {
  const d = new Date(Date.UTC(year, month0 + 1, 0));
  return d.getUTCDate() - d.getUTCDay();
}

test('instants and readings agree with Intl Europe/Berlin around every switch 1996-2099', () => {
  for (let y = 1996; y <= 2099; y += 1) {
    for (const month0 of [2, 9]) {
      const day = lastSundayUtc(y, month0);
      const date = `${y}-${String(month0 + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      // Instants given in UTC.
      for (const hms of ['00:59:59', '01:00:00']) {
        const iso = `${date}T${hms}Z`;
        const r = m(iso);
        assert.equal(r.candidates.length, 1, iso);
        assert.equal(r.candidates[0].instantUtc, iso);
        assert.equal(r.candidates[0].reading, berlinOf(Date.parse(iso)).reading, iso);
        // Some years are pinned by other cases of the catalogue
        // (fr-2024-monatsende, historisch for 1996, zukunft for 2099).
        const spring = y === 2024 ? 'fr-2024-monatsende' : 'fr-umschalt';
        const expected = { 1996: 'historisch', 2099: 'zukunft' }[y] ?? (month0 === 2 ? spring : 'he-umschalt');
        assert.equal(r.candidates[0].case, expected, iso);
      }
      // Offset-less local times: every instant Intl renders as that wall time.
      for (const hms of ['01:59:59', '02:00:00', '02:30:00', '02:59:59', '03:00:00']) {
        const local = `${date}T${hms}`;
        const wall = Date.parse(`${local}Z`);
        const want = [wall - 2 * 3600000, wall - 3600000].filter((t) => berlinOf(t).local === local);
        const r = m(local);
        assert.equal(r.nonexistent, want.length === 0, local);
        if (want.length === 0) {
          assert.equal(r.candidates.length, 1, local);
          assert.equal(r.candidates[0].instantUtc, undefined, local);
          continue;
        }
        assert.deepEqual(r.candidates.map((c) => c.instantUtc), want.map(isoOf), local);
        assert.deepEqual(r.candidates.map((c) => c.reading), want.map((t) => berlinOf(t).reading), local);
        if (want.length === 2) assert.deepEqual(ids(r), ['he-doppelt-1', 'he-doppelt-2'], local);
      }
    }
  }
});

test('readings and instants agree with Intl Europe/Berlin for 1996-2099', () => {
  const fmt = new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Berlin', timeZoneName: 'shortOffset' });
  for (let y = 1996; y <= 2099; y += 1) {
    for (const [mo, d, h] of [[3, 25, 0], [3, 31, 3], [10, 25, 0], [10, 31, 3], [7, 1, 12], [1, 1, 12]]) {
      const t = Date.UTC(y, mo - 1, d, h, 30);
      const iso = new Date(t).toISOString().replace('.000Z', 'Z');
      const r = m(iso);
      const summer = fmt.format(new Date(t)).endsWith('GMT+2');
      assert.equal(r.candidates.length, 1, iso);
      assert.equal(r.candidates[0].instantUtc, iso);
      assert.equal(r.candidates[0].reading, summer ? 'sommer' : 'winter', iso);
    }
  }
});
