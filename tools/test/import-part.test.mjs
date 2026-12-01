import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync, mkdirSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { importPart } from '../import-part.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const script = path.join(root, 'tools', 'import-part.mjs');
const fixtures = path.join(root, 'tools', 'test', 'fixtures');
const partText = readFileSync(path.join(fixtures, 'laeufe', 's4', '1.json'), 'utf8').replace(/^\uFEFF/, '').trim();

// A project directory with the cases file only; the run goes to data/laeufe/s4/1.json.
function project() {
  const dir = mkdtempSync(path.join(tmpdir(), 'import-part-'));
  mkdirSync(path.join(dir, 'data'));
  writeFileSync(path.join(dir, 'data', 'faelle.json'), readFileSync(path.join(fixtures, 'faelle.json')));
  return dir;
}

// Input file: JSON with class_name and console_output of the class run.
// R/3 appends empty lines to the output.
function runClassFile(dir, text, { leading = '\n', trailing = '\n\n\n' } = {}) {
  const file = path.join(dir, 'run_class.txt');
  writeFileSync(file, JSON.stringify({ class_name: 'ZCL_TZM_RUN_1', console_output: leading + text + trailing }));
  return file;
}

const cli = (args) => spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' });

test('imports the part unchanged, without the blank lines around it', () => {
  const dir = project();
  try {
    const target = importPart({ input: runClassFile(dir, partText), run: 's4', root: dir });
    assert.equal(target, path.join(dir, 'data', 'laeufe', 's4', '1.json'));
    assert.equal(readFileSync(target, 'utf8'), partText + '\n');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('keeps the lines inside the text as they are', () => {
  const dir = project();
  try {
    const target = importPart({ input: runClassFile(dir, partText, { leading: '', trailing: '' }), run: 's4', root: dir });
    assert.equal(readFileSync(target, 'utf8').trimEnd(), partText);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('refuses a part whose digest does not match its results', () => {
  const dir = project();
  try {
    const wrong = partText.replace(/"digest": "[0-9a-f]{64}"/, `"digest": "${'0'.repeat(64)}"`);
    assert.notEqual(wrong, partText);
    assert.throws(() => importPart({ input: runClassFile(dir, wrong), run: 's4', root: dir }), /digest/);
    assert.equal(existsSync(path.join(dir, 'data', 'laeufe')), false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('refuses to overwrite an existing file, --force overwrites it', () => {
  const dir = project();
  try {
    const input = runClassFile(dir, partText);
    importPart({ input, run: 's4', root: dir });
    assert.throws(() => importPart({ input, run: 's4', root: dir }), /exists/);
    assert.doesNotThrow(() => importPart({ input, run: 's4', root: dir, force: true }));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('refuses a part of another run', () => {
  const dir = project();
  try {
    assert.throws(() => importPart({ input: runClassFile(dir, partText), run: 'r3', root: dir }), /run/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('refuses output that is not a part (an error text of the runner)', () => {
  const dir = project();
  try {
    assert.throws(() => importPart({ input: runClassFile(dir, 'ERROR: boom'), run: 's4', root: dir }), /not JSON|boom/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('--out writes <part>.json into that directory, not into data', () => {
  const dir = project();
  try {
    const out = path.join(dir, 'build', 'probe', 'x');
    const target = importPart({ input: runClassFile(dir, partText), run: 's4', root: dir, out });
    assert.equal(target, path.join(out, '1.json'));
    assert.equal(existsSync(path.join(dir, 'data', 'laeufe')), false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('command line: exit 0 on success, 1 with a message on failure', () => {
  const dir = project();
  try {
    const input = runClassFile(dir, partText);
    const ok = cli([input, 's4', '--root', dir]);
    assert.equal(ok.status, 0, ok.stderr);
    const again = cli([input, 's4', '--root', dir]);
    assert.equal(again.status, 1);
    assert.match(again.stderr, /exists/);
    assert.equal(cli([]).status, 1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
