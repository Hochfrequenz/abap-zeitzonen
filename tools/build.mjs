// Builds the site: validate DATA_DIR (default "data") -> merge ->
// build/cases.json -> render into SITE_DIR (default "site"), which also
// receives cases.json and the browser assets from site-src/.
// Fails (exit 1) on any validation error: a hand-edited run file never
// reaches the site.
import { readFileSync, readdirSync, existsSync, mkdirSync, writeFileSync, rmSync, lstatSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateDir, PART_FILE } from './validate.mjs';
import { merge } from './merge.mjs';
import { renderSite } from './render.mjs';

export const REPO_ROOT = fileURLToPath(new URL('..', import.meta.url));

const BOM = new RegExp(`^${String.fromCharCode(0xfeff)}`);
const readJson = (file) => JSON.parse(readFileSync(file, 'utf8').replace(BOM, ''));

export function loadData(dir) {
  // data/laeufe/<run>/<n>.json: every file is one part; merge joins them.
  const runDir = path.join(dir, 'laeufe');
  const runDirs = existsSync(runDir) ? readdirSync(runDir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort() : [];
  const parts = runDirs.flatMap((d) =>
    readdirSync(path.join(runDir, d)).filter((f) => PART_FILE.test(f)).sort((x, y) => parseInt(x, 10) - parseInt(y, 10)).map((f) => readJson(path.join(runDir, d, f))));
  return {
    cases: readJson(path.join(dir, 'faelle.json')),
    runs: parts,
    recommendations: readJson(path.join(dir, 'empfehlungen.json')),
    apis: readJson(path.join(dir, 'apis.json')),
  };
}

const lstat = (p) => {
  try {
    return lstatSync(p);
  } catch (e) {
    if (e.code === 'ENOENT') return null;
    throw e;
  }
};

// SITE_DIR is deleted before rendering, so it is checked against an allow
// list: relative to the repository root it must be exactly `site` or a path
// strictly below `build/` (compared case-insensitively). No segment may end
// in a dot or a blank (Windows drops those), no part of the path may be a
// symbolic link or junction, and an existing directory is only deleted when
// it is empty or holds index.html and cases.json from a previous build.
// Returns the absolute path or throws.
export function checkSiteDir(dir, root = REPO_ROOT) {
  const fail = (why) => {
    throw new Error(`build: refusing SITE_DIR ${JSON.stringify(dir)}: ${why}`);
  };
  if (typeof dir !== 'string' || dir.trim() === '') fail('empty');
  const rawSegments = dir.split(/[\\/]+/).filter((s) => s !== '');
  if (rawSegments.some((s) => s !== '.' && s !== '..' && /[. ]$/.test(s))) {
    fail('a path segment ends in a dot or a blank');
  }
  const abs = path.resolve(root, dir);
  const rel = path.relative(root, abs);
  if (rel === '' || path.isAbsolute(rel) || rel.split(path.sep)[0] === '..') {
    fail('must be site or a directory below build/ in the repository');
  }
  const segs = rel.split(path.sep);
  if (segs.some((s) => /[. ]$/.test(s))) fail('a path segment ends in a dot or a blank');
  const first = segs[0].toLowerCase();
  const allowed = (segs.length === 1 && first === 'site') || (segs.length >= 2 && first === 'build');
  if (!allowed) fail('must be site or a directory below build/ in the repository');

  let p = root;
  for (const s of segs) {
    p = path.join(p, s);
    const st = lstat(p);
    if (!st) break;
    if (st.isSymbolicLink()) fail(`${path.relative(root, p)} is a symbolic link`);
  }
  const st = lstat(abs);
  if (st) {
    if (!st.isDirectory()) fail('exists and is not a directory');
    const entries = readdirSync(abs);
    if (entries.length > 0 && !(entries.includes('index.html') && entries.includes('cases.json'))) {
      fail('exists but does not look like a previous build (index.html and cases.json missing)');
    }
  }
  // `SITE` and `Site` write site/; build/<sub> stays as given.
  return segs.length === 1 ? path.join(root, 'site') : abs;
}

function main() {
  const dataDir = process.env.DATA_DIR || 'data';
  let siteDir;
  try {
    siteDir = checkSiteDir(process.env.SITE_DIR || 'site');
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
  const errs = validateDir(dataDir);
  if (errs.length > 0) {
    errs.forEach((e) => console.error(e));
    console.error(`build: ${errs.length} validation error(s) in ${dataDir}`);
    process.exit(1);
  }
  const casesJson = merge(loadData(dataDir));
  const buildDir = path.join(REPO_ROOT, 'build');
  mkdirSync(buildDir, { recursive: true });
  writeFileSync(path.join(buildDir, 'cases.json'), `${JSON.stringify(casesJson, null, 2)}\n`, 'utf8');
  rmSync(siteDir, { recursive: true, force: true });
  const written = renderSite(casesJson, siteDir);
  console.log(`build: ${written.length} files written to ${path.relative(REPO_ROOT, siteDir)}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
