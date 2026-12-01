// Minimal static server for checking the built site locally. No dependencies.
//
//   node tools/serve.mjs [dir] [port]      (defaults: site, PORT or 8080)
//
// Binds to 127.0.0.1 only, serves GET and HEAD, answers a directory with its
// index.html and refuses every path that leaves the served directory.
import { createServer } from 'node:http';
import { createReadStream, realpathSync, statSync } from 'node:fs';
import { pipeline } from 'node:stream/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.ico': 'image/x-icon',
  '.png': 'image/png',
};

const stat = (p) => {
  try {
    return statSync(p);
  } catch {
    return null;
  }
};

// The file for a URL path inside root, or null when it does not exist or
// would leave root (.., encoded separators, symbolic links pointing out).
export function resolveFile(root, urlPath) {
  let decoded;
  try {
    decoded = decodeURIComponent(urlPath.split('?')[0].split('#')[0]);
  } catch {
    return null;
  }
  if (decoded.includes('\0') || decoded.includes('\\')) return null;
  const segments = decoded.split('/').filter((s) => s !== '');
  if (segments.some((s) => s === '..' || s === '.' || /[:]/.test(s))) return null;
  let file = path.join(root, ...segments);
  let st = stat(file);
  if (st && st.isDirectory()) {
    file = path.join(file, 'index.html');
    st = stat(file);
  }
  if (!st || !st.isFile()) return null;
  let real;
  try {
    real = realpathSync(file);
  } catch {
    return null; // vanished or not accessible since the stat
  }
  const rel = path.relative(root, real);
  if (rel === '' || rel.split(path.sep)[0] === '..' || path.isAbsolute(rel)) return null;
  return real;
}

export function makeServer(dir) {
  const root = realpathSync(path.resolve(dir));
  return createServer((req, res) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { Allow: 'GET, HEAD', 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('method not allowed\n');
      return;
    }
    const file = resolveFile(root, req.url ?? '/');
    if (!file) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('not found\n');
      return;
    }
    sendFile(file, req.method, res);
  });
}

// Sends one file. The status line is written only once the file is open, so
// a file that cannot be read (EACCES, vanished since the check) answers 404;
// pipeline() handles later errors of either stream (also a client that went
// away). Nothing here can crash the server.
export function sendFile(file, method, res) {
  const stream = createReadStream(file);
  stream.once('error', () => {
    if (res.headersSent) return; // pipeline below cleans up
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('not found\n');
  });
  stream.once('open', () => {
    res.writeHead(200, {
      'Content-Type': TYPES[path.extname(file).toLowerCase()] ?? 'application/octet-stream',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    });
    if (method === 'HEAD') {
      stream.destroy();
      res.end();
      return;
    }
    pipeline(stream, res).catch(() => {
      if (!res.destroyed) res.destroy();
    });
  });
}

function main() {
  const dir = process.argv[2] || 'site';
  const port = Number(process.argv[3] || process.env.PORT || 8080);
  if (!stat(dir)?.isDirectory()) {
    console.error(`serve: directory "${dir}" does not exist; build the site first (npm run build).`);
    process.exit(1);
  }
  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    console.error(`serve: invalid port ${port}`);
    process.exit(1);
  }
  const server = makeServer(dir);
  server.listen(port, '127.0.0.1', () => {
    console.log(`serve: ${path.resolve(dir)} on http://127.0.0.1:${server.address().port}/`);
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
