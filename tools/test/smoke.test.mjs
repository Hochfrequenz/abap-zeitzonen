import { test } from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';

const root = new URL('../../', import.meta.url);
const pkg = JSON.parse(await readFile(new URL('package.json', root), 'utf8'));

const ALLOWED_DEV_DEPENDENCIES = [
  '@playwright/test',
  'eslint',
  '@eslint/js',
  'globals',
  'stylelint',
  'stylelint-config-standard',
  'html-validate',
];

test('package.json declares no runtime dependencies', () => {
  assert.deepEqual(pkg.dependencies ?? {}, {});
});

test('package.json declares ES modules', () => {
  assert.equal(pkg.type, 'module');
});

test('devDependencies are allow-listed and pinned to exact versions', () => {
  for (const [name, version] of Object.entries(pkg.devDependencies ?? {})) {
    assert.ok(ALLOWED_DEV_DEPENDENCIES.includes(name), `${name} is not in the allow-list`);
    assert.match(version, /^\d+\.\d+\.\d+$/, `${name} must be an exact x.y.z version, got "${version}"`);
  }
});

test('package-lock.json exists', async () => {
  await access(new URL('package-lock.json', root));
});

test('lint:css no longer allows empty input (site-src/style.css exists)', async () => {
  assert.ok(!pkg.scripts['lint:css'].includes('--allow-empty-input'));
  await access(new URL('site-src/style.css', root));
});

test('lint scripts exist', () => {
  for (const script of ['lint', 'lint:js', 'lint:css', 'lint:html']) {
    assert.equal(typeof pkg.scripts?.[script], 'string', `script ${script} missing`);
  }
});
