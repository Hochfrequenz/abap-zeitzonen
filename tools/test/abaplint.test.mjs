// abaplint-s4.json is the core configuration (abaplint.json) for ABAP 7.57: same rules, same options.
// It may only differ in the version, the files and in the excludes of rules (core files are not
// checked again, a few S/4 files are excluded where the measurement needs dynamic code).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const read = (name) => JSON.parse(readFileSync(fileURLToPath(new URL(`../../${name}`, import.meta.url)), 'utf8'));
const core = read('abaplint.json');
const s4 = read('abaplint-s4.json');

test('the core configuration leaves out the S/4 part', () => {
  assert.ok(core.global.exclude.includes('/src/s4/'));
  assert.equal(core.syntax.version, 'v750');
});

test('the S/4 configuration targets 7.57 and reads all of src/', () => {
  assert.equal(s4.syntax.version, 'v757');
  assert.equal(s4.global.files, '/src/**/*.*');
  assert.equal(s4.syntax.errorNamespace, core.syntax.errorNamespace);
});

test('the S/4 configuration has the rules of the core configuration with the same options', () => {
  assert.deepEqual(Object.keys(s4.rules), Object.keys(core.rules));
  for (const [name, rule] of Object.entries(core.rules)) {
    const { exclude: coreExclude, ...options } = rule;
    const { exclude: s4Exclude, ...s4Options } = s4.rules[name];
    assert.deepEqual(s4Options, options, `rule ${name}: options differ`);
    for (const pattern of coreExclude ?? []) {
      assert.ok(s4Exclude.includes(pattern), `rule ${name}: exclude ${pattern} of the core configuration is missing`);
    }
  }
});

test('every rule of the S/4 configuration skips the core files', () => {
  for (const [name, rule] of Object.entries(s4.rules)) {
    if (typeof rule !== 'object') continue;
    assert.ok(rule.exclude.includes('(^|/)src/[^/]+$'), `rule ${name} does not skip core files`);
  }
});
