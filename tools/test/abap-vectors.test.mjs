// Keeps the ABAP test class of ZCL_TZM_JSON in step with the Node side: it must
// carry every digest of the shared vectors, and its expected part( ) text must
// be a valid part file for validatePart and resultsDigest.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { canonicalJson, resultsDigest } from '../checksum.mjs';
import { validatePart } from '../schema.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const abap = readFileSync(path.join(root, 'src', 'zcl_tzm_json.clas.testclasses.abap'), 'utf8');
const vectors = JSON.parse(readFileSync(path.join(root, 'tools', 'test', 'fixtures', 'digest-vectors.json'), 'utf8'));

// The rows between "part-sample begin" and "part-sample end": backtick literals
// (`` is a backtick) and the variable newline, concatenated without separator.
function partSample(source) {
  const m = /" part-sample begin\r?\n([\s\S]*?)" part-sample end/.exec(source);
  if (!m) {
    throw new Error('part-sample markers not found');
  }
  const rows = [...m[1].matchAll(/\(\s*(`(?:[^`]|``)*`|newline)\s*\)/g)].map(([, row]) =>
    row === 'newline' ? '\n' : row.slice(1, -1).replaceAll('``', '`'));
  return rows.join('');
}

test('every digest of the shared vectors appears literally in the ABAP test class', () => {
  assert.ok(vectors.length > 0);
  for (const v of vectors) {
    assert.ok(abap.includes(`'${v.digest}'`) || abap.includes(`\`${v.digest}\``), `${v.name}: ${v.digest} missing`);
  }
});

test('the expected part( ) text of the ABAP test class is a valid part', () => {
  const text = partSample(abap);
  const part = JSON.parse(text);
  assert.deepEqual(validatePart(part, null), []);
  assert.equal(part.digest, resultsDigest(part));
  assert.ok(part.results.length >= 5);
});

test('each result of the part( ) text stands canonical on a line of its own', () => {
  const lines = partSample(abap).split('\n');
  const part = JSON.parse(lines.join('\n'));
  assert.equal(lines.length, part.results.length + 2);
  assert.ok(lines[0].endsWith('"results":['));
  part.results.forEach((r, i) => {
    assert.equal(lines[i + 1], canonicalJson(r) + (i < part.results.length - 1 ? ',' : ''));
  });
  assert.ok(lines.at(-1).startsWith('],"digest":"'));
});

test('partSample reads literals with doubled backticks and newlines', () => {
  const src = '" part-sample begin\n  ( `a``b` )\n  ( newline )\n  ( `c` )\n" part-sample end\n';
  assert.equal(partSample(src), 'a`b\nc');
});
