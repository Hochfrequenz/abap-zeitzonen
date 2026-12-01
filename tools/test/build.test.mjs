import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, symlinkSync, cpSync } from 'node:fs';
import { tmpdir, homedir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkSiteDir, loadData } from '../build.mjs';
import { merge } from '../merge.mjs';

// A throw-away "repository" so that existing directories are under control.
const root = mkdtempSync(path.join(tmpdir(), 'zeitzonen-build-'));
for (const d of ['data', 'docs', '.git', 'src']) mkdirSync(path.join(root, d));
writeFileSync(path.join(root, 'README.md'), '# x\n');
test.after(() => rmSync(root, { recursive: true, force: true }));

const refused = (dir) => assert.throws(() => checkSiteDir(dir, root), /refusing SITE_DIR/, `${dir} must be refused`);

test('SITE_DIR outside the allow list is refused', () => {
  for (const dir of ['Data', 'DOCS', '.GIT', 'README.md', '../x', 'build/../src', 'C:\\', homedir(), 'site.', 'site ', 'build', 'build/x.', 'src', '', '.', 'site/x']) {
    refused(dir);
  }
  refused(root);
  refused(path.join(root, '..'));
});

test('site and directories below build/ are accepted', () => {
  assert.equal(checkSiteDir('site', root), path.join(root, 'site'));
  assert.equal(checkSiteDir('build/x', root), path.join(root, 'build', 'x'));
  assert.equal(checkSiteDir('build/site-fixture', root), path.join(root, 'build', 'site-fixture'));
  assert.equal(checkSiteDir('BUILD/y', root), path.join(root, 'BUILD', 'y'));
  assert.equal(checkSiteDir('SITE', root), path.join(root, 'site'));
  assert.equal(checkSiteDir('Site', root), path.join(root, 'site'));
  assert.equal(checkSiteDir(path.join(root, 'site'), root), path.join(root, 'site'));
});

test('an existing directory is only replaced when it is a previous build', () => {
  const dir = path.join(root, 'build', 'old');
  mkdirSync(dir, { recursive: true });
  assert.equal(checkSiteDir('build/old', root), dir); // empty
  writeFileSync(path.join(dir, 'notes.txt'), 'keep me');
  refused('build/old');
  writeFileSync(path.join(dir, 'index.html'), '');
  refused('build/old');
  writeFileSync(path.join(dir, 'cases.json'), '{}');
  assert.equal(checkSiteDir('build/old', root), dir);
  writeFileSync(path.join(root, 'build', 'file'), '');
  refused('build/file');
});

test('a symbolic link on the path is refused', (t) => {
  const target = path.join(root, 'docs');
  try {
    symlinkSync(target, path.join(root, 'build', 'link'), 'junction');
  } catch {
    t.skip('cannot create a link here');
    return;
  }
  refused('build/link');
  refused('build/link/x');
});

test('loadData reads every part file of every run directory, and nothing else', () => {
  const fx = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures');
  const data = loadData(fx);
  assert.deepEqual(data.runs.map((p) => `${p.run}/${p.part}`), ['r3/1', 'r3/2', 's4/1']);
  assert.deepEqual(merge(data).absent, { r3: ['convert_utclong'], s4: [] });
  assert.ok(!merge(data).not_measured.some((n) => n.api === 'tzon_sys_default'), 'skipped catalogue entries stay out of not_measured');
  const dir = mkdtempSync(path.join(tmpdir(), 'zeitzonen-load-'));
  try {
    cpSync(fx, dir, { recursive: true });
    writeFileSync(path.join(dir, 'laeufe', 'r3', 'notes.json'), '{ not json');
    assert.equal(loadData(dir).runs.length, 3);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
