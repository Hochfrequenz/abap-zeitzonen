// Summarises probe parts (the files import-part writes with --out build/probe/<system>):
//
//   node tools/probe-summary.mjs [--dir build/probe] [system ...]
//
// For every system directory (default: all subdirectories of --dir) it prints, per API, the
// number of results by outcome, then lists the APIs that are present on the system but have
// only not-applicable results (or none): their descriptor does not fit any variant and is
// wrong. Exits with 1 if there is such an API ("FAILS").
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const readPart = (file) => JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, '').trim());

// parts: the parsed part files of one system. Returns the APIs in order of appearance:
// { id, absent, counts: { outcome: n }, failed }.
export function summarize(parts) {
  const byId = new Map();
  const entry = (id) => {
    if (!byId.has(id)) byId.set(id, { id, absent: false, counts: {} });
    return byId.get(id);
  };
  for (const part of parts) {
    for (const api of part.apis ?? []) entry(api.id);
    for (const api of part.absent ?? []) entry(api.id).absent = true;
    for (const r of part.results ?? []) {
      const e = entry(r.api);
      e.counts[r.outcome] = (e.counts[r.outcome] ?? 0) + 1;
    }
  }
  return [...byId.values()].map((e) => ({
    ...e,
    failed: !e.absent && Object.keys(e.counts).every((o) => o === 'not-applicable'),
  }));
}

export function readSystem(dir) {
  return readdirSync(dir)
    .filter((f) => /^\d+\.json$/.test(f))
    .sort((a, b) => parseInt(a, 10) - parseInt(b, 10))
    .map((f) => readPart(path.join(dir, f)));
}

// Text report for one system; failed is the list of failing API ids.
export function report(system, apis) {
  const lines = [`== ${system}: ${apis.length} APIs`];
  for (const a of apis) {
    const counts = a.absent ? 'absent' : Object.entries(a.counts).map(([o, n]) => `${o}=${n}`).join(' ') || 'no results';
    lines.push(`${a.id.padEnd(48)} ${counts}`);
  }
  const failed = apis.filter((a) => a.failed).map((a) => a.id);
  if (failed.length > 0) {
    lines.push(`FAILS (${failed.length}): only not-applicable on ${system}: ${failed.join(', ')}`);
  }
  return { text: lines.join('\n'), failed };
}

function main(argv) {
  let dir = 'build/probe';
  const systems = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--dir') dir = argv[++i];
    else systems.push(argv[i]);
  }
  if (!existsSync(dir)) throw new Error(`${dir}: no such directory`);
  const names = systems.length > 0 ? systems : readdirSync(dir).filter((f) => statSync(path.join(dir, f)).isDirectory());
  if (names.length === 0) throw new Error(`${dir}: no system directories`);
  let failures = 0;
  for (const system of names) {
    const parts = readSystem(path.join(dir, system));
    if (parts.length === 0) throw new Error(`${path.join(dir, system)}: no part files (<n>.json)`);
    const { text, failed } = report(system, summarize(parts));
    console.log(text);
    failures += failed.length;
  }
  return failures > 0 ? 1 : 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (e) {
    console.error(e.message);
    process.exitCode = 2;
  }
}
