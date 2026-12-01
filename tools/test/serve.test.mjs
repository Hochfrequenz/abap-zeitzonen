import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { request, createServer } from 'node:http';
import { makeServer, sendFile } from '../serve.mjs';

const base = mkdtempSync(path.join(tmpdir(), 'zeitzonen-serve-'));
const root = path.join(base, 'site');
mkdirSync(path.join(root, 'de'), { recursive: true });
mkdirSync(path.join(root, 'leer'), { recursive: true });
writeFileSync(path.join(root, 'de', 'index.html'), '<!DOCTYPE html><title>x</title>');
writeFileSync(path.join(root, 'home.mjs'), 'export {};');
writeFileSync(path.join(root, 'style.css'), 'a{}');
writeFileSync(path.join(root, 'cases.json'), '{}');
writeFileSync(path.join(root, 'icon.svg'), '<svg/>');
writeFileSync(path.join(base, 'secret.txt'), 'secret');

const server = makeServer(root);
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const { port } = server.address();
test.after(() => {
  server.close();
  rmSync(base, { recursive: true, force: true });
});

// Raw request path: fetch() would normalise "..".
function get(p, method = 'GET') {
  return new Promise((resolve, reject) => {
    const req = request({ host: '127.0.0.1', port, path: p, method }, (res) => {
      let body = '';
      res.on('data', (c) => {
        body += c;
      });
      res.on('end', () => resolve({ status: res.statusCode, type: res.headers['content-type'], body }));
    });
    req.on('error', reject);
    req.end();
  });
}

test('serves files with their content types', async () => {
  for (const [p, type] of [
    ['/de/index.html', 'text/html'],
    ['/de/', 'text/html'],
    ['/home.mjs', 'text/javascript'],
    ['/style.css', 'text/css'],
    ['/cases.json', 'application/json'],
    ['/icon.svg', 'image/svg+xml'],
  ]) {
    const r = await get(p);
    assert.equal(r.status, 200, p);
    assert.ok(r.type.startsWith(type), `${p}: ${r.type}`);
  }
});

test('refuses paths outside the served directory', async () => {
  for (const p of ['/../secret.txt', '/de/../../secret.txt', '/..%2fsecret.txt', '/%2e%2e/secret.txt', '/..%5csecret.txt', '/de/%00', '/C:/Windows/win.ini']) {
    const r = await get(p);
    assert.equal(r.status, 404, p);
    assert.ok(!r.body.includes('secret'), p);
  }
});

test('missing files and other methods', async () => {
  assert.equal((await get('/nope.html')).status, 404);
  assert.equal((await get('/de/index.html', 'POST')).status, 405);
  const head = await get('/de/index.html', 'HEAD');
  assert.equal(head.status, 200);
  assert.ok(head.type.startsWith('text/html'));
  assert.equal(head.body, '');
});

test('a directory without index.html is not found', async () => {
  assert.equal((await get('/leer/')).status, 404);
  assert.equal((await get('/leer')).status, 404);
});

test('encoded dot segments are refused', async () => {
  for (const p of ['/de/%2e%2e/%2e%2e/secret.txt', '/%2E%2E%2Fsecret.txt', '/de/..%2F..%2Fsecret.txt', '/%2e/de/index.html']) {
    assert.equal((await get(p)).status, 404, p);
  }
});

test('an overlong URL is refused and the server keeps running', async () => {
  const r = await get(`/${'a'.repeat(20000)}`);
  assert.equal(r.status, 431);
  assert.equal((await get('/de/index.html')).status, 200);
});

test('a file that cannot be read answers 404 and does not crash', async () => {
  // As if the file vanished between the check and the read.
  const s = createServer((req, res) => sendFile(path.join(root, req.url === '/ok' ? 'style.css' : 'vanished.css'), 'GET', res));
  await new Promise((resolve) => s.listen(0, '127.0.0.1', resolve));
  try {
    const at = (p) => new Promise((resolve, reject) => {
      request({ host: '127.0.0.1', port: s.address().port, path: p }, (res) => {
        res.resume();
        res.on('end', () => resolve(res.statusCode));
      }).on('error', reject).end();
    });
    assert.equal(await at('/gone'), 404);
    assert.equal(await at('/ok'), 200);
  } finally {
    s.close();
  }
});
