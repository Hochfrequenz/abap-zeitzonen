import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync, cpSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { validateCases, validatePart, validateRecommendations } from '../schema.mjs';
import { resultsDigest, canonicalJson } from '../checksum.mjs';
import { validateDir, duplicateKeys } from '../validate.mjs';

const fx = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures');
const load = (...p) => JSON.parse(readFileSync(path.join(fx, ...p), 'utf8'));
const casesById = (c) => new Map(c.cases.map((x) => [x.id, x]));
const apiIds = (...runs) => new Set(runs.flatMap((r) => r.apis.map((a) => a.id)));
const has = (errs, ...parts) => errs.some((e) => parts.every((p) => e.includes(p)));

// Loads r3/1, applies `fn`, and (by default) recomputes the digest so only
// the mutation under test is wrong.
function mutatedRun(fn, { rehash = true } = {}) {
  const run = load('laeufe', 'r3', '1.json');
  fn(run);
  if (rehash) {
    run.digest = resultsDigest(run);
  }
  return run;
}

test('valid fixtures validate clean', () => {
  const cases = load('faelle.json');
  const a = load('laeufe', 'r3', '1.json');
  const b = load('laeufe', 's4', '1.json');
  const byId = casesById(cases);
  assert.deepEqual(validateCases(cases), []);
  assert.deepEqual(validatePart(a, null), []);
  assert.deepEqual(validatePart(a, byId), []);
  assert.deepEqual(validatePart(b, byId), []);
  assert.deepEqual(validateRecommendations(load('empfehlungen.json'), byId, apiIds(a, load('laeufe', 'r3', '2.json'), b)), []);
});

test('the fixtures directory validates as a data directory', () => {
  assert.deepEqual(validateDir(fx), []);
});

test('a case without an English name is refused', () => {
  const cases = load('faelle.json');
  delete cases.cases[0].name.en;
  assert.ok(has(validateCases(cases), 'cases[0].name.en'));
});

test('a variant with an empty English name is refused with its path', () => {
  const cases = load('faelle.json');
  cases.cases[1].variants[0].name.en = '';
  assert.ok(has(validateCases(cases), 'cases[1].variants[0].name.en'));
});

test('root problems use bare key names', () => {
  assert.deepEqual(validateCases({}), ['cases: missing']);
});

test('a duplicate case id is refused', () => {
  const cases = load('faelle.json');
  cases.cases[1].id = cases.cases[0].id;
  assert.ok(has(validateCases(cases), 'duplicate', cases.cases[0].id));
});

test('a duplicate variant id is refused', () => {
  const cases = load('faelle.json');
  cases.cases[0].variants.push({ ...cases.cases[0].variants[0] });
  assert.ok(has(validateCases(cases), 'duplicate variant'));
});

test('an unknown case key is refused', () => {
  const cases = load('faelle.json');
  cases.cases[0].extra = 1;
  assert.ok(has(validateCases(cases), 'cases[0].extra'));
});

test('a bad case kind is refused', () => {
  const cases = load('faelle.json');
  cases.cases[0].kind = 'foo';
  assert.ok(has(validateCases(cases), 'cases[0].kind'));
});

test('empty inputs are refused', () => {
  const cases = load('faelle.json');
  cases.cases[0].variants[0].inputs = {};
  assert.ok(has(validateCases(cases), 'cases[0].variants[0].inputs'));
});

test('malformed local and utc inputs are refused', () => {
  const cases = load('faelle.json');
  cases.cases[0].variants[0].inputs = { local: '2024-01-15 10:00', utc: '2024-01-15T09:00:00+01:00' };
  const errs = validateCases(cases);
  assert.ok(has(errs, 'inputs.local'));
  assert.ok(has(errs, 'inputs.utc'));
});

test('impossible calendar dates and times are refused', () => {
  const cases = load('faelle.json');
  cases.cases[0].variants[0].inputs = { local: '2024-02-30T10:00:00', utc: '2024-01-15T25:00:00Z' };
  const errs = validateCases(cases);
  assert.ok(has(errs, 'inputs.local', 'real'));
  assert.ok(has(errs, 'inputs.utc', 'real'));
});

test('non-existent and repeated local times stay allowed', () => {
  const cases = load('faelle.json');
  cases.cases[0].variants[0].inputs = { local: '2024-03-31T02:30:00' };
  cases.cases[1].variants[0].inputs = { local: '2024-10-27T02:30:00' };
  assert.deepEqual(validateCases(cases), []);
});

test('a recommendation without English text is refused', () => {
  const rec = load('empfehlungen.json');
  delete rec.recommendations[0].text.en;
  assert.ok(has(validateRecommendations(rec, null, null), 'recommendations[0].text.en'));
});

test('a recommendation for an unknown api is refused', () => {
  const rec = load('empfehlungen.json');
  rec.recommendations[0].api = 'nope_api';
  assert.ok(has(validateRecommendations(rec, null, new Set(['convert_time_stamp'])), 'nope_api'));
});

test('a recommendation with unknown evidence is refused', () => {
  const rec = load('empfehlungen.json');
  rec.recommendations[0].because = [{ case: 'winter', variant: 'nope-var' }];
  assert.ok(has(validateRecommendations(rec, casesById(load('faelle.json')), null), 'nope-var'));
});

test('empty or mistyped evidence is refused', () => {
  const rec = load('empfehlungen.json');
  rec.recommendations[0].because = [];
  assert.ok(has(validateRecommendations(rec, null, null), 'because', 'non-empty'));
  rec.recommendations[0].because = [{ case: 5, variant: 'x' }];
  assert.ok(has(validateRecommendations(rec, casesById(load('faelle.json')), null), 'because[0].case'));
});

test('a run whose results were edited by hand is refused', () => {
  const run = mutatedRun((r) => {
    const key = Object.keys(r.results[0].outputs)[0];
    r.results[0].outputs[key] = 'tampered';
  }, { rehash: false });
  assert.ok(has(validatePart(run, null), 'digest'));
});

test('a run naming a system id is refused at its path', () => {
  for (const key of ['sid', 'client', 'host']) {
    const run = mutatedRun((r) => {
      r.system[key] = 'x';
    });
    assert.ok(has(validatePart(run, null), `system.${key}`, 'unknown key'), key);
  }
});

test('empty tzone_system, user_tzone and dst_param are valid', () => {
  for (const key of ['tzone_system', 'user_tzone', 'dst_param']) {
    const run = mutatedRun((r) => {
      r.system[key] = '';
    });
    assert.deepEqual(validatePart(run, null), [], key);
  }
});

test('other system fields and non-strings are refused', () => {
  const kernel = mutatedRun((r) => {
    r.system.kernel = '';
  });
  assert.ok(has(validatePart(kernel, null), 'system.kernel'));
  const tz = mutatedRun((r) => {
    r.system.user_tzone = 5;
  });
  assert.ok(has(validatePart(tz, null), 'system.user_tzone', 'string'));
});

test('a result for an unknown case is refused', () => {
  const run = mutatedRun((r) => {
    r.results[0].case = 'no-such-case';
  });
  assert.ok(has(validatePart(run, casesById(load('faelle.json'))), 'no-such-case'));
});

test('a result for an unknown variant is refused', () => {
  const run = mutatedRun((r) => {
    r.results[0].variant = 'no-such-variant';
  });
  assert.ok(has(validatePart(run, casesById(load('faelle.json'))), 'no-such-variant'));
});

test('with null cases the case cross-check is skipped', () => {
  const run = mutatedRun((r) => {
    r.results[0].case = 'no-such-case';
  });
  assert.deepEqual(validatePart(run, null), []);
});

test('a result for an api the run does not list is refused', () => {
  const run = mutatedRun((r) => {
    r.results[0].api = 'ghost_api';
  });
  assert.ok(has(validatePart(run, null), 'ghost_api'));
});

test('duplicate result keys are refused', () => {
  const run = mutatedRun((r) => r.results.push(structuredClone(r.results[0])));
  assert.ok(has(validatePart(run, null), 'duplicate result'));
});

test('an outcome outside the five is refused', () => {
  const run = mutatedRun((r) => {
    r.results[0].outcome = 'maybe';
  });
  assert.ok(has(validatePart(run, null), 'results[0].outcome'));
});

test('outcome-specific fields are required', () => {
  for (const [outcome, field] of [['sy-subrc', 'sy_subrc'], ['exception', 'exception'], ['dump', 'dump']]) {
    const run = mutatedRun((r) => {
      r.results[0].outcome = outcome;
      delete r.results[0][field];
    });
    assert.ok(has(validatePart(run, null), field, 'required'), outcome);
  }
});

test('outcome-specific fields are refused for other outcomes', () => {
  const cases = [
    ['dump', 'value', 'x'],
    ['exception', 'value', { class: 'CX_X', textid: '' }],
    ['sy_subrc', 'dump', 4],
    ['sy_subrc', 'not-applicable', 4],
  ];
  for (const [field, outcome, value] of cases) {
    const run = mutatedRun((r) => {
      r.results[0].outcome = outcome;
      r.results[0][field] = value;
      if (outcome === 'dump') {
        r.results[0].dump = 'CONVT_NO_NUMBER';
      }
    });
    assert.ok(has(validatePart(run, null), `results[0].${field}`, 'only allowed') || has(validatePart(run, null), `results[0].${field}`, 'not allowed'), `${field} with ${outcome}`);
  }
});

test('sy_subrc next to a value is allowed', () => {
  const run = mutatedRun((r) => {
    r.results[0].sy_subrc = 0;
  });
  assert.deepEqual(validatePart(run, null), []);
});

test('empty unchanged entries are refused', () => {
  const run = mutatedRun((r) => {
    r.results[0].unchanged = [''];
  });
  assert.ok(has(validatePart(run, null), 'results[0].unchanged'));
});

test('non-integer numbers in results are refused', () => {
  const run = mutatedRun((r) => {
    r.results[0].outputs.x = 1.5;
  }, { rehash: false });
  assert.ok(has(validatePart(run, null), 'results[0].outputs.x', 'integer'));
});

test('negative zero in results is refused', () => {
  const run = mutatedRun((r) => {
    r.results[0].outputs.x = -0;
  }, { rehash: false });
  assert.ok(has(validatePart(run, null), 'results[0].outputs.x', 'negative zero'));
});

test('lone surrogates in results are refused, in values and keys', () => {
  const value = mutatedRun((r) => {
    r.results[0].outputs.x = '\ud800';
  }, { rehash: false });
  assert.ok(has(validatePart(value, null), 'results[0].outputs.x', 'lone surrogate'));
  const key = mutatedRun((r) => {
    r.results[0].outputs['\udc00'] = 'x';
  }, { rehash: false });
  assert.ok(has(validatePart(key, null), 'results[0].outputs', 'lone surrogate'));
});

test('canonical JSON and digests match the shared vectors', () => {
  const vectors = load('digest-vectors.json');
  assert.ok(vectors.length >= 9);
  for (const v of vectors) {
    assert.equal(canonicalJson(v.input), v.canonical, v.name);
    assert.equal(resultsDigest({ results: v.input }), v.digest, v.name);
  }
});

test('canonicalJson rejects what it cannot represent', () => {
  assert.throws(() => canonicalJson([1.5]), /integer/);
  assert.throws(() => canonicalJson([-0]), /negative zero/);
  assert.throws(() => canonicalJson(['\ud800']), /surrogate/);
  assert.throws(() => canonicalJson([{ '\udc00': 1 }]), /surrogate/);
  assert.throws(() => canonicalJson([2 ** 53]), /integer/);
  assert.throws(() => canonicalJson([undefined]), /unsupported/);
});

test('duplicateKeys finds repeated keys per object only', () => {
  assert.deepEqual(duplicateKeys('{"a":1,"a":2}'), ['a']);
  assert.deepEqual(duplicateKeys('{"a":{"a":1},"b":[{"a":1},{"a":2}],"c":"a"}'), []);
  assert.deepEqual(duplicateKeys('{"a":"x\\"y","b":{"c":1,"c":2}}'), ['c']);
});

// validateDir failure paths, on a temporary copy of the fixtures.
function withTempData(fn) {
  const dir = mkdtempSync(path.join(tmpdir(), 'zeitzonen-'));
  try {
    cpSync(fx, dir, { recursive: true });
    return fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test('validateDir reports a missing data directory', () => {
  assert.ok(has(validateDir(path.join(fx, 'does-not-exist')), 'does not exist'));
});

test('validateDir reports invalid JSON once and skips dependent checks', () => {
  withTempData((dir) => {
    writeFileSync(path.join(dir, 'faelle.json'), '{ not json');
    const errs = validateDir(dir);
    assert.ok(has(errs, 'faelle.json', 'invalid JSON'));
    assert.equal(errs.length, 1);
  });
});

test('validateDir reports a missing faelle.json once', () => {
  withTempData((dir) => {
    rmSync(path.join(dir, 'faelle.json'));
    const errs = validateDir(dir);
    assert.equal(errs.length, 1);
    assert.ok(has(errs, 'faelle.json', 'not found'));
  });
});

test('validateDir skips the api cross-check when a run is unreadable', () => {
  withTempData((dir) => {
    writeFileSync(path.join(dir, 'laeufe', 's4', '1.json'), '[');
    const errs = validateDir(dir);
    assert.ok(has(errs, '1.json', 'invalid JSON'));
    assert.ok(has(errs, 'empfehlungen.json', 'skipped'));
    assert.ok(!has(errs, 'unknown api'));
  });
});

test('validateDir refuses duplicate keys and strips a BOM', () => {
  withTempData((dir) => {
    const file = path.join(dir, 'empfehlungen.json');
    const text = readFileSync(file, 'utf8');
    writeFileSync(file, `\uFEFF${text}`);
    assert.deepEqual(validateDir(dir), []);
    writeFileSync(file, text.replace('{', '{"not_measured":[],'));
    assert.ok(has(validateDir(dir), 'duplicate key', 'not_measured'));
  });
});

test('validateDir refuses a run id that differs from its directory', () => {
  withTempData((dir) => {
    const b = JSON.parse(readFileSync(path.join(dir, 'laeufe', 's4', '1.json'), 'utf8'));
    b.run = 'r3';
    writeFileSync(path.join(dir, 'laeufe', 's4', '1.json'), JSON.stringify(b));
    assert.ok(has(validateDir(dir), 's4', 'run r3'));
  });
});

test('validateDir does not report every result when the cases are unusable', () => {
  withTempData((dir) => {
    writeFileSync(path.join(dir, 'faelle.json'), '{"cases":[{"id":"x"}]}');
    const errs = validateDir(dir);
    assert.ok(has(errs, 'faelle.json'));
    assert.ok(!has(errs, 'unknown case'));
  });
});

test('validateDir accepts an empty laeufe directory', () => {
  withTempData((dir) => {
    rmSync(path.join(dir, 'laeufe'), { recursive: true });
    mkdirSync(path.join(dir, 'laeufe'));
    // No runs yet is the normal state today: nothing to cross-check, no error.
    writeFileSync(path.join(dir, 'empfehlungen.json'), JSON.stringify({ recommendations: [], not_measured: [] }));
    assert.deepEqual(validateDir(dir), []);
  });
});

// Runs in parts, absent apis, exception names and messages.
const partPath = (dir, run, n) => path.join(dir, 'laeufe', run, `${n}.json`);
const readPart = (dir, run, n) => JSON.parse(readFileSync(partPath(dir, run, n), 'utf8'));
function writePart(dir, run, n, obj, { rehash = true } = {}) {
  if (rehash) obj.digest = resultsDigest(obj);
  writeFileSync(partPath(dir, run, n), JSON.stringify(obj));
}

test('a run is read from its parts', () => {
  assert.deepEqual(validateDir(fx), []);
});

test('parts of one run must agree on system', () => {
  withTempData((dir) => {
    const p2 = readPart(dir, 'r3', 2);
    p2.system.kernel = '999 PL 1';
    writePart(dir, 'r3', 2, p2);
    assert.ok(has(validateDir(dir), '2.json', 'system differs from part 1'));
  });
});

test('a missing part is refused', () => {
  withTempData((dir) => {
    rmSync(partPath(dir, 'r3', 2));
    assert.ok(has(validateDir(dir), 'part 2'));
  });
});

test('an api in two parts is refused', () => {
  withTempData((dir) => {
    const p1 = readPart(dir, 'r3', 1);
    const p2 = readPart(dir, 'r3', 2);
    p2.apis.push(p1.apis[0]);
    writePart(dir, 'r3', 2, p2);
    assert.ok(has(validateDir(dir), p1.apis[0].id));
  });
});

test('an api both measured and absent in one run is refused', () => {
  withTempData((dir) => {
    const p1 = readPart(dir, 'r3', 1);
    p1.absent.push(p1.apis[0]);
    writePart(dir, 'r3', 1, p1);
    assert.ok(has(validateDir(dir), p1.apis[0].id, 'absent'));
    const p2 = readPart(dir, 'r3', 2);
    p1.absent = [p2.apis[0]];
    writePart(dir, 'r3', 1, p1);
    assert.ok(has(validateDir(dir), p2.apis[0].id, 'absent'));
  });
});

test('absent is required and only part 1 fills it', () => {
  const noAbsent = mutatedRun((r) => {
    delete r.absent;
  });
  assert.ok(has(validatePart(noAbsent, null), 'absent', 'missing'));
  const p2 = load('laeufe', 'r3', '2.json');
  p2.absent = [load('laeufe', 'r3', '1.json').absent[0]];
  p2.digest = resultsDigest(p2);
  assert.ok(has(validatePart(p2, null), 'absent', 'part 1'));
});

test('zones only in part 1', () => {
  const p2 = load('laeufe', 'r3', '2.json');
  p2.zones = load('laeufe', 'r3', '1.json').zones;
  assert.ok(has(validatePart(p2, null), 'zones', 'part 1'));
  withTempData((dir) => {
    const p1 = readPart(dir, 'r3', 1);
    p1.zones = {};
    writePart(dir, 'r3', 1, p1);
    assert.ok(has(validateDir(dir), 'zones', 'part 1'));
  });
});

test('the shape of zones is checked', () => {
  for (const mutate of [
    (z) => delete z.CET.ttzz,
    (z) => {
      z.CET.ttzd = {};
    },
    (z) => {
      z.CET.ttzz.tzone = 1;
    },
    (z) => {
      z.CET.extra = {};
    },
  ]) {
    const run = mutatedRun((r) => mutate(r.zones));
    assert.ok(has(validatePart(run, null), 'zones'));
  }
});

test('part and of are checked', () => {
  for (const [part, of] of [[0, 1], [3, 2], ['1', 2], [1, 0]]) {
    const run = mutatedRun((r) => {
      r.part = part;
      r.of = of;
    });
    assert.ok(validatePart(run, null).length > 0, `${part}/${of}`);
  }
});

test('fm_exception only with sy-subrc', () => {
  const ok = mutatedRun((r) => {
    Object.assign(r.results[0], { outcome: 'sy-subrc', sy_subrc: 2, fm_exception: 'CONVERSION_ERROR' });
  });
  assert.deepEqual(validatePart(ok, null), []);
  const bad = mutatedRun((r) => {
    r.results[0].fm_exception = 'CONVERSION_ERROR';
  });
  assert.ok(has(validatePart(bad, null), 'results[0].fm_exception', 'sy-subrc'));
});

test('message keys only, no text', () => {
  const msg = { id: 'TZ', number: '012', type: 'E' };
  const ok = mutatedRun((r) => {
    Object.assign(r.results[0], { outcome: 'sy-subrc', sy_subrc: 2, message: msg });
  });
  assert.deepEqual(validatePart(ok, null), []);
  const text = mutatedRun((r) => {
    Object.assign(r.results[0], { outcome: 'sy-subrc', sy_subrc: 2, message: { ...msg, text: 'Fehler' } });
  });
  assert.ok(has(validatePart(text, null), 'message.text', 'unknown key'));
  const onValue = mutatedRun((r) => {
    r.results[0].message = msg;
  });
  assert.ok(has(validatePart(onValue, null), 'results[0].message'));
});

test('validateDir refuses a run file directly in laeufe', () => {
  withTempData((dir) => {
    writeFileSync(path.join(dir, 'laeufe', 'x.json'), '{}');
    assert.ok(has(validateDir(dir), 'x.json'));
  });
});

test('fm_exception is an upper-case name and message.number three digits', () => {
  for (const name of ['conversion_error', '1X', 'A B', '']) {
    const run = mutatedRun((r) => {
      Object.assign(r.results[0], { outcome: 'sy-subrc', sy_subrc: 2, fm_exception: name });
    });
    assert.ok(has(validatePart(run, null), 'fm_exception'), name);
  }
  for (const number of ['12', '0123', 'abc']) {
    const run = mutatedRun((r) => {
      Object.assign(r.results[0], { outcome: 'sy-subrc', sy_subrc: 2, message: { id: 'TZ', number, type: 'E' } });
    });
    assert.ok(has(validatePart(run, null), 'message.number'), number);
  }
  const ok = mutatedRun((r) => {
    Object.assign(r.results[0], { outcome: 'sy-subrc', sy_subrc: 2, fm_exception: 'ERROR_MESSAGE', message: { id: 'TZ', number: '012', type: 'E' } });
  });
  assert.deepEqual(validatePart(ok, null), []);
});

test('validateDir reports a directory named like a part, and skips a .gitkeep', () => {
  withTempData((dir) => {
    writeFileSync(path.join(dir, 'laeufe', 'r3', '.gitkeep'), '');
    assert.deepEqual(validateDir(dir), []);
    mkdirSync(path.join(dir, 'laeufe', 'r3', '3.json'));
    assert.ok(has(validateDir(dir), '3.json', 'not a regular file'));
  });
});
