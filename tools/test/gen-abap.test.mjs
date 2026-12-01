import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync, mkdirSync, cpSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { generate, abapLiteral, appliesSamples, SAMPLE_APIS } from '../gen-abap.mjs';
import { applies, needsOf } from '../abap-inputs.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const script = path.join(root, 'tools', 'gen-abap.mjs');
const read = (f) => JSON.parse(readFileSync(path.join(root, 'data', f), 'utf8').replace(/^\uFEFF/, ''));
const faelle = read('faelle.json');
const catalogue = read('apis.json');
const files = generate(faelle, catalogue);
const clone = (o) => JSON.parse(JSON.stringify(o));

const FILES = [
  'zcl_tzm_cases.clas.abap', 'zcl_tzm_cases.clas.testclasses.abap', 'zcl_tzm_cases.clas.xml',
  'zcl_tzm_catalog.clas.abap', 'zcl_tzm_catalog.clas.testclasses.abap', 'zcl_tzm_catalog.clas.xml',
];

test('generate writes the two classes with their test classes and XML', () => {
  assert.deepEqual(Object.keys(files).sort(), [...FILES].sort());
});

test('every case/variant id appears in the generated class', () => {
  const main = files['zcl_tzm_cases.clas.abap'];
  const tests = files['zcl_tzm_cases.clas.testclasses.abap'];
  let count = 0;
  for (const c of faelle.cases) {
    for (const v of c.variants) {
      count++;
      assert.ok(main.includes(`case_id = ${abapLiteral(c.id)} variant_id = ${abapLiteral(v.id)}`), `${c.id}/${v.id} in class`);
      assert.ok(tests.includes(`( ${abapLiteral(`${c.id}/${v.id}`)} )`), `${c.id}/${v.id} in test class`);
    }
  }
  assert.match(tests, new RegExp(`exp = ${count} \\)`));
});

test('the id list of the test is written separately from the data table', () => {
  const tests = files['zcl_tzm_cases.clas.testclasses.abap'];
  assert.ok(!tests.includes('case_id ='));
});

test('role rows are sorted by name and carry the rolesOf values', () => {
  const main = files['zcl_tzm_cases.clas.abap'];
  const block = main.slice(main.indexOf('case_id = `winter`'), main.indexOf('case_id = `sommer`'));
  const names = [...block.matchAll(/name = `([a-z_]+)`/g)].map((m) => m[1]);
  assert.deepEqual(names, [...names].sort());
  assert.ok(block.includes('( name = `utclong` value = `2026-01-15T11:00:00.0000000` )'));
  assert.ok(block.includes('( name = `tz` value = `CET` )'));
});

test('the generated files are byte-stable', () => {
  assert.deepEqual(generate(clone(faelle), clone(catalogue)), files);
});

test('the committed files match the data (gen:check)', () => {
  for (const f of FILES) {
    assert.equal(readFileSync(path.join(root, 'src', f), 'utf8'), files[f], f);
  }
});

test('--check fails when data changed and names the file', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'zeitzonen-gen-'));
  try {
    cpSync(path.join(root, 'data'), path.join(dir, 'data'), { recursive: true });
    mkdirSync(path.join(dir, 'src'));
    const run = (...args) => spawnSync(process.execPath, [script, '--root', dir, ...args], { encoding: 'utf8' });
    assert.equal(run().status, 0);
    const ok = run('--check');
    assert.equal(ok.status, 0, ok.stderr);
    const changed = clone(faelle);
    changed.cases[0].variants[0].inputs.utc = '2026-01-15T11:00:01Z';
    writeFileSync(path.join(dir, 'data', 'faelle.json'), JSON.stringify(changed, null, 2));
    const bad = run('--check');
    assert.equal(bad.status, 1);
    assert.match(bad.stderr, /src\/zcl_tzm_cases\.clas\.abap/);
    assert.doesNotMatch(bad.stderr, /zcl_tzm_catalog/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('ABAP literals are string literals with ` doubled; quote, | and { are plain text', () => {
  // String literals (type string), never '...' (type c): a row of a string_table
  // must be compatible with string, and a c literal would also lose trailing blanks.
  assert.equal(abapLiteral("it's"), "`it's`");
  assert.equal(abapLiteral('a|b{c}'), '`a|b{c}`');
  assert.equal(abapLiteral(''), '``');
  assert.equal(abapLiteral(' CET'), '` CET`');
});

test('a value with trailing blanks keeps them', () => {
  assert.equal(abapLiteral('CET   '), '`CET   `');
  assert.equal(abapLiteral(' '), '` `');
  assert.equal(abapLiteral('a` '), '`a`` `');
});

test('non-ASCII text is refused with a clear message', () => {
  assert.throws(() => abapLiteral('Zürich'), /non-ASCII.*Zürich/);
  const bad = clone(faelle);
  bad.cases[0].variants[0].inputs.raw = { tz: 'MEZ ' };
  assert.throws(() => generate(bad, catalogue), /winter\/zeitpunkt/);
});

test('every generated line has at most 120 characters', () => {
  for (const [f, text] of Object.entries(files)) {
    text.split('\n').forEach((line, i) => assert.ok(line.length <= 120, `${f}:${i + 1} has ${line.length} characters`));
  }
});

test('long tables are split into several VALUE blocks', () => {
  const big = clone(faelle);
  const c = big.cases[0];
  c.variants = Array.from({ length: 95 }, (_, i) => ({ ...c.variants[0], id: `v${i}` }));
  const main = generate(big, catalogue)['zcl_tzm_cases.clas.abap'];
  const blocks = main.split('VALUE #( BASE result').length - 1;
  assert.ok(blocks >= 5, `${blocks} blocks`);
  assert.ok(main.split('\n').every((l) => l.length <= 120));
});

test('the header of a global class is the first line of its PUBLIC SECTION', () => {
  // SAP keeps no plain comment before CLASS ... DEFINITION; it would break the round trip.
  for (const [name, source] of [['zcl_tzm_cases', 'data/faelle.json'], ['zcl_tzm_catalog', 'data/apis.json']]) {
    const lines = files[`${name}.clas.abap`].split('\n');
    assert.match(lines[0], new RegExp(`^CLASS ${name} DEFINITION`));
    assert.equal(lines[1], '  PUBLIC SECTION.');
    assert.equal(lines[2], `    " Generated by tools/gen-abap.mjs from ${source} - do not edit.`);
  }
  const appliesClass = readFileSync(path.join(root, 'src', 'zcl_tzm_applies.clas.abap'), 'utf8');
  assert.match(appliesClass, /^CLASS zcl_tzm_applies DEFINITION/);
});

test('generated ABAP is 7-bit ASCII', () => {
  for (const [f, text] of Object.entries(files)) {
    assert.match(text.replace(/^\uFEFF/, ''), /^[\x20-\x7e\n]*$/, f);
  }
});

test('class XML follows abapGit with a BOM and unit tests flag', () => {
  for (const name of ['zcl_tzm_cases', 'zcl_tzm_catalog']) {
    const xml = files[`${name}.clas.xml`];
    assert.ok(xml.startsWith('\uFEFF<?xml version="1.0" encoding="utf-8"?>'));
    assert.ok(xml.includes(`<CLSNAME>${name.toUpperCase()}</CLSNAME>`));
    for (const tag of ['<LANGU>E</LANGU>', '<STATE>1</STATE>', '<CLSCCINCL>X</CLSCCINCL>', '<FIXPT>X</FIXPT>',
      '<UNICODE>X</UNICODE>', '<WITH_UNIT_TESTS>X</WITH_UNIT_TESTS>']) {
      assert.ok(xml.includes(tag), `${name}: ${tag}`);
    }
    const descript = /<DESCRIPT>(.*)<\/DESCRIPT>/.exec(xml)[1];
    assert.ok(descript.length > 0 && descript.length <= 60);
  }
});

test('the catalogue leaves out skipped apis and is sorted by id', () => {
  const main = files['zcl_tzm_catalog.clas.abap'];
  const ids = [...main.matchAll(/\( id = `([^`]+)`/g)].map((m) => m[1]);
  const expected = catalogue.apis.filter((a) => !a.skip).map((a) => a.id).sort();
  assert.deepEqual(ids, expected);
  assert.deepEqual(ids, [...ids].sort(), 'ids are in code point order, as ABAP SORT checks');
});

const entry = (id) => {
  const main = files['zcl_tzm_catalog.clas.abap'];
  const start = main.indexOf(`( id = \`${id}\``);
  const end = main.indexOf('( id = ', start + 1);
  return main.slice(start, end === -1 ? undefined : end).replace(/\s+/g, ' ');
};

test('a method entry maps class, method, sorted parameters, out and needs', () => {
  const e = entry('cl_abap_tstmp_add');
  assert.match(e, /released_cloud = `true`/);
  assert.match(e, /call_type = `method` object = `CL_ABAP_TSTMP` member = `ADD`/);
  assert.ok(e.indexOf('name = `SECS` const = `3600`') < e.indexOf('name = `TSTMP` role = `utc_timestamp`'));
  assert.match(e, /out = VALUE #\( \( `R_TSTMP` \) \)/);
  assert.match(e, /needs = VALUE #\( \( `utc_timestamp` \) \)/);
  assert.match(e, /on_r3 = abap_true on_s4 = abap_true/);
});

test('types of an entry are written as rows of name and type', () => {
  assert.ok(entry('cl_abap_tstmp_add').includes('types = VALUE #( ( name = `TSTMP` type = `TIMESTAMP` ) )'));
  assert.doesNotMatch(entry('cl_abap_tstmp_subtract'), /types = /);
});

test('an adapter entry names the adapter class and needsOf as needs', () => {
  const api = catalogue.apis.find((a) => a.id === 'convert_date_into_time_stamp');
  const e = entry(api.id);
  assert.match(e, /released_cloud = `true`/);
  assert.match(e, /call_type = `adapter` object = `ZCL_TZM_A_CONVERT_DATE`/);
  assert.doesNotMatch(e, /member =/);
  for (const n of needsOf(api)) assert.ok(e.includes(`( \`${n}\` )`));
});

test('query and cases are written only when the catalogue sets them', () => {
  assert.match(entry('get_time_stamp'), /query = `now`/);
  assert.doesNotMatch(entry('convert_time_stamp'), /query =|cases =/);
  assert.match(entry('tzon_check_timezone'), /cases = VALUE #\( \( `zone` \) \( `initial` \) \( `vorrang` \) \)/);
});

test('applies samples are pinned to applies() in the catalogue test class', () => {
  const samples = appliesSamples(faelle, catalogue);
  const tests = files['zcl_tzm_catalog.clas.testclasses.abap'].replace(/\s+/g, ' ');
  const byId = new Map(faelle.cases.map((c) => [c.id, c]));
  for (const s of samples) {
    const c = byId.get(s.case);
    const v = c.variants.find((x) => x.id === s.variant);
    const api = catalogue.apis.find((a) => a.id === s.api);
    assert.equal(s.expected, applies(api, c, v), `${s.api} ${s.case}/${s.variant}`);
    const line = `( api = \`${s.api}\` case_id = \`${s.case}\` variant_id = \`${s.variant}\` exp = ${s.expected ? 'abap_true' : 'abap_false'} )`;
    assert.ok(tests.includes(line), line);
  }
  assert.deepEqual([...new Set(samples.map((s) => s.api))], SAMPLE_APIS);
  for (const id of SAMPLE_APIS) {
    const own = samples.filter((s) => s.api === id);
    assert.ok(own.some((s) => s.expected), `${id} has a true sample`);
    assert.ok(own.some((s) => !s.expected), `${id} has a false sample`);
  }
});

test('the catalogue test class stays small and does not list catalogue entries', () => {
  const tests = files['zcl_tzm_catalog.clas.testclasses.abap'];
  assert.ok(tests.split('\n').length < 120);
  const ids = catalogue.apis.filter((a) => !a.skip && !SAMPLE_APIS.includes(a.id)).map((a) => a.id);
  for (const id of ids) assert.ok(!tests.includes(`\`${id}\``), id);
});

test('test classes are harmless and short', () => {
  for (const f of ['zcl_tzm_cases.clas.testclasses.abap', 'zcl_tzm_catalog.clas.testclasses.abap']) {
    assert.match(files[f], /FOR TESTING RISK LEVEL HARMLESS DURATION SHORT/);
  }
});

test('the generator refuses a catalogue or case table that does not validate', () => {
  const emptyCases = clone(catalogue);
  emptyCases.apis.find((a) => a.cases).cases = [];
  assert.throws(() => generate(faelle, emptyCases), /data\/apis\.json[\s\S]*cases[\s\S]*non-empty/);
  const topNeeds = clone(catalogue);
  topNeeds.apis[0].needs = ['utc_timestamp'];
  assert.throws(() => generate(faelle, topNeeds), /data\/apis\.json[\s\S]*needs: unknown key/);
  const badCases = clone(faelle);
  badCases.cases[0].kind = 'nope';
  assert.throws(() => generate(badCases, catalogue), /data\/faelle\.json[\s\S]*kind/);
});

test('--root without a value is refused with exit code 2', () => {
  const run = spawnSync(process.execPath, [script, '--root'], { encoding: 'utf8' });
  assert.equal(run.status, 2);
  assert.match(run.stderr, /--root needs a directory/);
  const flag = spawnSync(process.execPath, [script, '--root', '--check'], { encoding: 'utf8' });
  assert.equal(flag.status, 2);
});
