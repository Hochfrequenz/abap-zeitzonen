// Validates the data directory (DATA_DIR, default "data"): faelle.json,
// laeufe/<run>/<n>.json (the parts of the runs), empfehlungen.json, apis.json, including cross-references.
// Files are read as UTF-8 (a BOM is stripped); duplicate object keys are
// rejected.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateCases, validatePart, validateRecommendations, validateApis } from './schema.mjs';
import { canonicalJson } from './checksum.mjs';

// Returns the duplicate keys in syntactically valid JSON text. JSON.parse
// silently keeps the last one, which would hide a copy/paste mistake.
export function duplicateKeys(text) {
  const dups = [];
  const stack = [];
  const top = () => stack[stack.length - 1];
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"') {
      let j = i + 1;
      while (text[j] !== '"') {
        j += text[j] === '\\' ? 2 : 1;
      }
      const frame = top();
      if (frame && frame.expectKey) {
        const key = JSON.parse(text.slice(i, j + 1));
        if (frame.keys.has(key)) {
          dups.push(key);
        }
        frame.keys.add(key);
        frame.expectKey = false;
      }
      i = j;
    } else if (ch === '{') {
      stack.push({ keys: new Set(), expectKey: true });
    } else if (ch === '[') {
      stack.push(null);
    } else if (ch === '}' || ch === ']') {
      stack.pop();
    } else if (ch === ',' && top()) {
      top().expectKey = true;
    }
  }
  return dups;
}

// Returns { ok: true, value } or { ok: false } after pushing errors.
function readJson(file, errs) {
  let text;
  try {
    text = readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
  } catch (e) {
    errs.push(`${file}: ${e.code === 'ENOENT' ? 'file not found' : `cannot read (${e.message})`}`);
    return { ok: false };
  }
  let value;
  try {
    value = JSON.parse(text);
  } catch (e) {
    errs.push(`${file}: invalid JSON (${e.message})`);
    return { ok: false };
  }
  const dups = duplicateKeys(text);
  if (dups.length > 0) {
    errs.push(`${file}: duplicate key(s) ${dups.map((k) => JSON.stringify(k)).join(', ')}`);
    return { ok: false };
  }
  return { ok: true, value };
}

const prefixed = (file, msgs) => msgs.map((m) => `${file}: ${m}`);

// The file name of a part: <n>.json. Shared with the loader in build.mjs.
export const PART_FILE = /^([1-9]\d*)\.json$/;

// Reads and checks the parts of one run (a directory named after the run).
// Adds the api ids of the run (measured and absent) to apiIds; returns false
// when a file could not be read.
function readRun(dir, run, casesById, apiIds, errs) {
  let readable = true;
  const parts = [];
  for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
    const f = entry.name;
    const file = path.join(dir, f);
    const m = PART_FILE.exec(f);
    if (!m) {
      // Only *.json names are reported; other files (e.g. a .gitkeep) are skipped on purpose.
      if (f.endsWith('.json')) errs.push(`${file}: part files are named <n>.json (n = 1, 2, …)`);
      continue;
    }
    if (!entry.isFile()) {
      errs.push(`${file}: not a regular file`);
      readable = false;
      continue;
    }
    const json = readJson(file, errs);
    if (!json.ok) {
      readable = false;
      continue;
    }
    const part = json.value;
    errs.push(...prefixed(file, validatePart(part, casesById)));
    if (typeof part?.run === 'string' && part.run !== run) {
      errs.push(`${file}: run ${part.run} does not match the directory ${run}`);
    }
    if (Number.isSafeInteger(part?.part) && part.part !== Number(m[1])) {
      errs.push(`${file}: part ${part.part} does not match the file name`);
    }
    for (const a of [...(Array.isArray(part?.apis) ? part.apis : []), ...(Array.isArray(part?.absent) ? part.absent : [])]) {
      if (typeof a?.id === 'string') apiIds.add(a.id);
    }
    parts.push({ file, n: Number(m[1]), part });
  }
  if (!readable) return false;
  if (parts.length === 0) {
    errs.push(`${dir}: no parts (expected 1.json, …)`);
    return true;
  }
  const where = `${dir}: `;
  const of = parts.map((x) => x.part?.of).find((v) => Number.isSafeInteger(v));
  if (parts.some((x) => Number.isSafeInteger(x.part?.of) && x.part.of !== of)) {
    errs.push(`${where}parts disagree on "of"`);
  }
  for (let n = 1; n <= (of ?? 0); n++) {
    if (!parts.some((x) => x.n === n)) errs.push(`${where}part ${n} is missing (of ${of})`);
  }
  const sys = (x) => canonicalJson(x.part?.system ?? null);
  for (const x of parts) {
    if (sys(x) !== sys(parts[0])) errs.push(`${x.file}: system differs from part ${parts[0].n} of the run`);
  }
  // An api is in exactly one apis, or in absent.
  const where1 = new Map();
  for (const x of parts) {
    const ids = [
      ...(Array.isArray(x.part?.apis) ? x.part.apis : []).map((a) => [a?.id, 'apis']),
      ...(Array.isArray(x.part?.absent) ? x.part.absent : []).map((a) => [a?.id, 'absent']),
    ];
    for (const [id, list] of ids) {
      if (typeof id !== 'string') continue;
      const prev = where1.get(id);
      if (prev && prev.n !== x.n) {
        errs.push(`${x.file}: api ${id} is also in ${prev.list} of part ${prev.n} (an api is in exactly one apis or in absent)`);
      } else if (prev && prev.list !== list) {
        errs.push(`${x.file}: api ${id} is both in apis and in absent`);
      }
      if (!prev) where1.set(id, { n: x.n, list });
    }
  }
  const p1 = parts.find((x) => x.n === 1);
  if (p1 && isPlain(p1.part.zones) && Object.keys(p1.part.zones).length === 0) {
    errs.push(`${p1.file}: zones must not be empty in part 1`);
  }
  return true;
}

const isPlain = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

export function validateDir(dir) {
  if (!existsSync(dir)) {
    return [`${dir}: data directory does not exist`];
  }
  const errs = [];

  // Cases: cross-checks only make sense against a usable cases file.
  const casesFile = path.join(dir, 'faelle.json');
  const cases = readJson(casesFile, errs);
  let casesById = null;
  if (cases.ok) {
    const caseErrs = validateCases(cases.value);
    errs.push(...prefixed(casesFile, caseErrs));
    if (caseErrs.length === 0) {
      casesById = new Map(cases.value.cases.map((c) => [c.id, c]));
    }
  }

  const apiIds = new Set();
  let allRunsReadable = true;
  const runDir = path.join(dir, 'laeufe');
  const entries = existsSync(runDir) ? readdirSync(runDir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1)) : [];
  for (const e of entries) {
    if (e.isFile() && e.name.endsWith('.json')) {
      errs.push(`${path.join(runDir, e.name)}: a run belongs in laeufe/<run>/<n>.json`);
    }
    if (!e.isDirectory()) continue;
    if (!readRun(path.join(runDir, e.name), e.name, casesById, apiIds, errs)) allRunsReadable = false;
  }

  const recFile = path.join(dir, 'empfehlungen.json');
  const rec = readJson(recFile, errs);
  if (rec.ok) {
    if (!allRunsReadable) {
      errs.push(`${recFile}: api cross-check skipped because a run file is unreadable`);
    }
    errs.push(...prefixed(recFile, validateRecommendations(rec.value, casesById, allRunsReadable ? apiIds : null)));
  }

  // The catalogue: a skipped api is listed as not measured from here, so it
  // must not also be in not_measured of empfehlungen.json.
  const apisFile = path.join(dir, 'apis.json');
  const apis = readJson(apisFile, errs);
  if (apis.ok) {
    const apiErrs = validateApis(apis.value, casesById);
    errs.push(...prefixed(apisFile, apiErrs));
    const notMeasured = rec.ok && Array.isArray(rec.value?.not_measured) ? rec.value.not_measured.map((n) => n?.api) : [];
    if (apiErrs.length === 0) {
      for (const a of apis.value.apis) {
        if (a.skip && notMeasured.includes(a.id)) {
          errs.push(`${apisFile}: api ${a.id} has skip and is also in not_measured of ${recFile}`);
        }
      }
    }
  }
  return errs;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dir = process.env.DATA_DIR || 'data';
  const errs = validateDir(dir);
  if (errs.length > 0) {
    errs.forEach((e) => console.error(e));
    console.error(`validate: ${errs.length} error(s)`);
    process.exit(1);
  }
  console.log(`validate: ${dir} is valid`);
}
