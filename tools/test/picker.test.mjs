import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { merge } from '../merge.mjs';
import { pickerModel, matchingApis, representativeInput } from '../../site-src/picker.mjs';
import { fill } from '../../site-src/result-cells.mjs';

const fx = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures');
const load = (...p) => JSON.parse(readFileSync(path.join(fx, ...p), 'utf8'));

function fixtureInput() {
  return { cases: load('faelle.json'), runs: [load('laeufe', 'r3', '1.json'), load('laeufe', 'r3', '2.json'), load('laeufe', 's4', '1.json')], recommendations: load('empfehlungen.json') };
}

const fixture = merge(fixtureInput());
const rowApis = (block) => block.rows.map((r) => r.api);
const cellOf = (block, api) => block.rows.find((r) => r.api === api).cells;

// The fixture plus an api of every other direction, to check the row rule.
function withDirections() {
  const c = structuredClone(fixture);
  c.apis.push(
    { id: 'utc_api', name: 'UTC_API', kind: 'method', package: 'X', direction: 'utc-to-local' },
    { id: 'lookup_api', name: 'LOOKUP_API', kind: 'method', package: 'X', direction: 'lookup' },
    { id: 'arith_api', name: 'ARITH_API', kind: 'method', package: 'X', direction: 'arithmetic' },
  );
  return c;
}

// The fixture plus the case fr-luecke with three variants, one of them measured.
function withGap() {
  const input = fixtureInput();
  input.cases.cases.push({
    id: 'fr-luecke',
    kind: 'zeitpunkt',
    name: { de: 'Frühjahr: fehlende Stunde', en: 'Spring: missing hour' },
    explanation: { de: 'x', en: 'x' },
    variants: [
      { id: 'ortszeit', name: { de: '02:30', en: '02:30' }, inputs: { local: '2026-03-29T02:30:00' } },
      { id: 'ortszeit-0200', name: { de: '02:00', en: '02:00' }, inputs: { local: '2026-03-29T02:00:00' } },
      { id: 'ortszeit-0259', name: { de: '02:59:59', en: '02:59:59' }, inputs: { local: '2026-03-29T02:59:59' } },
    ],
  });
  const r = structuredClone(input.runs[0].results[0]);
  Object.assign(r, { case: 'fr-luecke', variant: 'ortszeit-0200', outputs: { timestamp: '20260329010000' } });
  input.runs[0].results.push(r);
  return merge(input);
}

// Review focus 1: the repeated hour shows both readings, never picks one.
test('the repeated hour yields two blocks', () => {
  for (const lang of ['de', 'en']) {
    const m = pickerModel('2026-10-25T02:30:00', fixture, lang);
    assert.equal(m.status.type, 'W');
    assert.equal(m.nonexistent, false);
    assert.equal(m.blocks.length, 2);
    assert.deepEqual(m.blocks.map((b) => b.case), ['he-doppelt-1', 'he-doppelt-2']);
    assert.match(m.blocks[0].heading, lang === 'de' ? /erstes Mal/i : /first/i);
    assert.match(m.blocks[1].heading, lang === 'de' ? /zweites Mal/i : /second/i);
    assert.equal(m.blocks[0].instantUtc, '2026-10-25T00:30:00Z');
    assert.equal(m.blocks[1].instantUtc, '2026-10-25T01:30:00Z');
    for (const b of m.blocks) assert.equal(b.rows.length, 3, 'each block has its own rows');
    assert.notEqual(m.blocks[0].rows, m.blocks[1].rows);
    assert.equal(m.rows.length, 6);
  }
});

test('the same input accepts a blank instead of T', () => {
  const m = pickerModel('2026-10-25 02:30', fixture, 'de');
  assert.equal(m.status.type, 'W');
  assert.equal(m.blocks.length, 2);
});

test('a case shown at another instant names its example variant', () => {
  // The fixture measures he-doppelt-1 only in 2024: 2026 shows that example.
  const m = pickerModel('2026-10-25T02:30:00', fixture, 'de');
  const [first, second] = m.blocks;
  assert.equal(first.representative, true);
  assert.equal(first.variant, 'ohne-offset', 'an offset-less input prefers the offset-less example');
  // Said once, in the note; the heading stays short.
  assert.match(first.note, /Beispiel der Variante „Ohne Offset“ \(2024-10-27T02:30:00\)/);
  assert.doesNotMatch(first.heading, /Beispiel/);
  assert.match(first.heading, /^Erstes Mal .*00:30:00 UTC: Fall „Doppelte Stunde im Herbst“$/);
  assert.equal(second.representative, true);
  assert.equal(second.variant, 'normalzeit');
  const en = pickerModel('2026-10-25T02:30:00', fixture, 'en');
  assert.match(en.blocks[0].note, /example of variant/i);
  assert.doesNotMatch(en.blocks[0].heading, /example/i);
  // An exact catalogue input has no example note.
  assert.equal(pickerModel('2024-10-27T02:30:00', fixture, 'de').blocks[0].note, '');
});

test('placeholders are filled literally in one pass', () => {
  assert.equal(fill('a {0} b {1}', '{1}', 'x'), 'a {1} b x');
  assert.equal(fill('{0}|{1}', "$&$'$`$$", '{0}'), "$&$'$`$$|{0}");
  assert.equal(fill('{0} {2}', 'a'), 'a ');
  for (const lang of ['de', 'en']) {
    const m = pickerModel('2026-01-15 12:00 $&', fixture, lang);
    assert.equal(m.status.type, 'E');
    assert.ok(m.title.includes('2026-01-15 12:00 $&'), m.title);
    const braces = pickerModel('{1} {0}', fixture, lang);
    assert.ok(braces.title.includes('{1} {0}'), braces.title);
  }
});

// Review focus 3: the same column rule as the api pages.
test('differing runs get one column per run and are marked', () => {
  const m = pickerModel('2024-10-27T02:30:00', fixture, 'de');
  const b = m.blocks[0];
  assert.equal(b.case, 'he-doppelt-1');
  assert.equal(b.variant, 'ohne-offset');
  assert.equal(b.representative, false);
  assert.deepEqual(b.columns.map((c) => c.label), ['R/3', 'S/4HANA']);
  const ib = cellOf(b, 'ib_convert_into_timestamp');
  assert.deepEqual(ib.map((c) => c.run), ['r3', 's4']);
  assert.ok(ib.every((c) => c.differs));
  assert.match(ib[0].text, /20241027013000/);
  assert.match(ib[1].text, /20241027003000/);
  const utclong = cellOf(b, 'convert_utclong');
  // The api does not exist on R/3; S/4HANA just has no result for this variant.
  assert.deepEqual(utclong.map((c) => [c.run, c.absent === true, c.notMeasured]), [['r3', true, false], ['s4', false, true]]);
  assert.deepEqual(utclong.map((c) => c.text), ['auf diesem System nicht vorhanden', 'nicht gemessen']);
});

test('equal runs share one column', () => {
  for (const [lang, label, only] of [['de', 'beide Systeme', 'nur auf S/4HANA gemessen'], ['en', 'both systems', 'measured on S/4HANA only']]) {
    const m = pickerModel('2024-01-15T10:00:00', fixture, lang);
    assert.equal(m.status.type, 'S');
    assert.equal(m.blocks.length, 1);
    const b = m.blocks[0];
    assert.equal(b.variant, 'mittag');
    assert.deepEqual(b.columns.map((c) => c.label), [label]);
    const cts = cellOf(b, 'convert_time_stamp');
    assert.equal(cts.length, 1);
    assert.equal(cts[0].differs, false);
    assert.match(cts[0].text, /timestamp = 20240115090000/);
    assert.ok(cellOf(b, 'convert_utclong')[0].text.includes(only));
  }
});

test('a nonexistent local time says so', () => {
  for (const [lang, words] of [['de', 'gibt es nicht'], ['en', 'does not exist']]) {
    const m = pickerModel('2026-03-29T02:30:00', fixture, lang);
    assert.equal(m.nonexistent, true);
    assert.equal(m.status.type, 'E');
    assert.ok(m.title.includes(words), m.title);
    assert.equal(m.status.text, m.title);
    assert.equal(m.blocks.length, 1);
    assert.equal(m.blocks[0].case, 'fr-luecke');
    assert.equal(m.blocks[0].instantUtc, undefined);
    // Still one row per api: what each answers (here: not measured).
    assert.equal(m.blocks[0].rows.length, 3);
    for (const r of m.blocks[0].rows) assert.ok(r.cells.every((c) => c.text.length > 0));
  }
});

test('a nonexistent local time shows the matching gap variant', () => {
  const gap = withGap();
  const exact = pickerModel('2026-03-29T02:00:00', gap, 'de');
  assert.equal(exact.status.type, 'E');
  assert.equal(exact.blocks[0].variant, 'ortszeit-0200');
  assert.equal(exact.blocks[0].representative, false);
  assert.match(cellOf(exact.blocks[0], 'convert_time_stamp')[0].text, /20260329010000/);
  // Another minute of the gap: the representative variant, said so.
  const other = pickerModel('2026-03-29T02:15:00', gap, 'de');
  assert.equal(other.blocks[0].variant, 'ortszeit');
  assert.equal(other.blocks[0].representative, true);
});

test('an unambiguous instant is S', () => {
  for (const lang of ['de', 'en']) {
    const m = pickerModel('2026-01-15T12:00:00', fixture, lang);
    assert.equal(m.status.type, 'S');
    assert.equal(m.status.text, m.title);
    assert.equal(m.blocks.length, 1);
    assert.equal(m.blocks[0].case, 'winter');
    assert.equal(typeof m.reason, 'string');
    assert.ok(m.reason.length > 0);
  }
});

test('rows cover every api of the data whose direction matches the input', () => {
  const c = withDirections();
  const want = (dirs) => c.apis.filter((a) => dirs.includes(a.direction)).map((a) => a.id);
  // Local time without an offset: local -> UTC.
  const local = pickerModel('2024-01-15T10:00:00', c, 'de');
  assert.deepEqual(rowApis(local.blocks[0]), want(['local-to-utc']));
  assert.equal(rowApis(local.blocks[0]).length, 3);
  // UTC: UTC -> local.
  const utc = pickerModel('2024-01-15T09:00:00Z', c, 'de');
  assert.deepEqual(rowApis(utc.blocks[0]), want(['utc-to-local']));
  // An offset names both the local time and the instant: both directions.
  const off = pickerModel('2024-01-15T10:00:00+01:00', c, 'de');
  assert.deepEqual(rowApis(off.blocks[0]), want(['local-to-utc', 'utc-to-local']));
  assert.equal(rowApis(off.blocks[0]).length, 4);
  assert.deepEqual(matchingApis(c.apis, '2024-01-15T10:00:00').map((a) => a.id), want(['local-to-utc']));
});

test('invalid and empty inputs are E without blocks', () => {
  for (const input of ['', '   ', 'morgen', '2026-02-30 12:00']) {
    const m = pickerModel(input, fixture, 'de');
    assert.equal(m.status.type, 'E', input);
    assert.equal(m.blocks.length, 0);
    assert.deepEqual(m.rows, []);
    assert.ok(m.title.length > 0);
  }
});

test('instants outside 1996-2099 are W', () => {
  assert.equal(pickerModel('1985-07-15T12:00:00Z', fixture, 'de').status.type, 'W');
  assert.equal(pickerModel('2100-07-15T12:00:00Z', fixture, 'en').status.type, 'W');
});

test('no measurement yet: no rows, said so', () => {
  const empty = merge({ cases: load('faelle.json'), runs: [], recommendations: load('empfehlungen.json') });
  const m = pickerModel('2026-01-15T12:00:00', empty, 'de');
  assert.equal(m.status.type, 'S');
  assert.equal(m.blocks[0].rows.length, 0);
  assert.equal(m.noApis, true);
  assert.ok(m.noApisText.length > 0);
});

test('representative input of a case for the value help', () => {
  const c = fixture.cases.find((x) => x.id === 'he-doppelt-1');
  assert.equal(representativeInput(c), '2024-10-27T02:30:00');
  assert.equal(representativeInput(fixture.cases.find((x) => x.id === 'initial')), null);
});
