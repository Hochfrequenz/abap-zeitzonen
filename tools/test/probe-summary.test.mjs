import { test } from 'node:test';
import assert from 'node:assert/strict';
import { writeFileSync, mkdtempSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { summarize, report } from '../probe-summary.mjs';

const script = fileURLToPath(new URL('../probe-summary.mjs', import.meta.url));
const result = (api, outcome) => ({ api, case: 'winter', variant: 'v', outcome });
const part = {
  apis: [{ id: 'good' }, { id: 'wrong' }, { id: 'silent' }],
  absent: [{ id: 'gone' }],
  results: [result('good', 'value'), result('good', 'not-applicable'), result('good', 'value'), result('wrong', 'not-applicable')],
};

test('summarize counts outcomes per API and marks absent APIs', () => {
  const apis = summarize([part]);
  assert.deepEqual(apis.map((a) => a.id), ['good', 'wrong', 'silent', 'gone']);
  assert.deepEqual(apis[0].counts, { value: 2, 'not-applicable': 1 });
  assert.equal(apis[3].absent, true);
});

test('only not-applicable or no results fails; absent APIs never do', () => {
  const failed = summarize([part]).filter((a) => a.failed).map((a) => a.id);
  assert.deepEqual(failed, ['wrong', 'silent']);
});

test('results of several parts add up', () => {
  const apis = summarize([{ apis: [{ id: 'x' }], results: [result('x', 'not-applicable')] }, { apis: [], results: [result('x', 'dump')] }]);
  assert.equal(apis[0].failed, false);
  assert.deepEqual(apis[0].counts, { 'not-applicable': 1, dump: 1 });
});

test('report lists FAILS with the system name', () => {
  const { text, failed } = report('r3', summarize([part]));
  assert.deepEqual(failed, ['wrong', 'silent']);
  assert.match(text, /FAILS \(2\): only not-applicable on r3: wrong, silent/);
  assert.match(text, /good\s+value=2 not-applicable=1/);
  assert.match(text, /gone\s+absent/);
});

test('command line: exit 1 on a failing API, 0 otherwise, parts read in numeric order', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'probe-summary-'));
  const sys = path.join(dir, 's4');
  mkdirSync(sys);
  writeFileSync(path.join(sys, '2.json'), `\uFEFF${JSON.stringify({ apis: [{ id: 'b' }], results: [result('b', 'value')] })}\n\n`);
  writeFileSync(path.join(sys, '10.json'), JSON.stringify({ apis: [{ id: 'c' }], results: [result('c', 'value')] }));
  writeFileSync(path.join(sys, '1.json'), JSON.stringify({ apis: [{ id: 'a' }], results: [result('a', 'not-applicable')] }));
  let run = spawnSync(process.execPath, [script, '--dir', dir], { encoding: 'utf8' });
  assert.equal(run.status, 1);
  assert.match(run.stdout, /a\s+not-applicable=1\nb\s+value=1\nc\s+value=1/);
  assert.match(run.stdout, /FAILS \(1\): only not-applicable on s4: a/);
  writeFileSync(path.join(sys, '1.json'), JSON.stringify({ apis: [{ id: 'a' }], results: [result('a', 'value')] }));
  run = spawnSync(process.execPath, [script, '--dir', dir, 's4'], { encoding: 'utf8' });
  assert.equal(run.status, 0);
  run = spawnSync(process.execPath, [script, '--dir', path.join(dir, 'missing')], { encoding: 'utf8' });
  assert.equal(run.status, 2);
});
