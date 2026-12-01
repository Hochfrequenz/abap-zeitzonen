// Merges the hand-written cases, the measurement runs (given as their parts), the recommendations
// and the skipped entries of the API catalogue
// into one cases.json object. Assumes validated input and is deterministic:
// the output does not depend on the order of the runs array.
// The output shares references with the input (cases, results, zones): callers
// must not mutate it. `unchanged` is compared order-sensitively (the lists come
// from the measurement in a fixed order).
import { canonicalJson } from './checksum.mjs';
import { findDeviations, formatTimestamp } from './deviations.mjs';

const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const FIELDS = ['outcome', 'outputs', 'sy_subrc', 'fm_exception', 'message', 'exception', 'unchanged'];
// The only system fields that are published; anything else a run file might
// carry (system ids, clients, host names) never reaches cases.json.
export const PUBLISHED_SYSTEM_FIELDS = ['product', 'release', 'kernel', 'db', 'date', 'tzone_system', 'user_tzone', 'dst_param'];

function comparable(r) {
  const o = {};
  for (const f of FIELDS) {
    o[f] = r[f] ?? null;
  }
  return canonicalJson(o);
}

// Puts the parts of each run together: one object per run id with the apis,
// absent apis and results of all parts, and the zones of part 1. Entries
// without `part` are whole runs. Parts are taken in the order of `part`, so the
// outcome does not depend on the order of the input.
function joinParts(parts) {
  const byRun = new Map();
  for (const p of parts) {
    byRun.set(p.run, [...(byRun.get(p.run) ?? []), p]);
  }
  return [...byRun.values()].map((list) => {
    const sorted = [...list].sort((a, b) => (a.part ?? 1) - (b.part ?? 1));
    const [first] = sorted;
    return {
      run: first.run,
      system: first.system,
      zones: first.zones,
      apis: sorted.flatMap((p) => p.apis),
      absent: sorted.flatMap((p) => p.absent ?? []),
      results: sorted.flatMap((p) => p.results),
    };
  });
}

// Union of the apis over the runs (measured or absent). The first run (by id)
// wins; fields that differ in later runs are listed under per_run.
function unionApis(runs) {
  const byId = new Map();
  // Measured entries come first, so their metadata beats that of an absent
  // entry whatever the order of the runs.
  const entries = [
    ...runs.flatMap((run) => run.apis.map((api) => [run, api])),
    ...runs.flatMap((run) => run.absent.map((api) => [run, api])),
  ];
  for (const [run, api] of entries) {
    const first = byId.get(api.id);
    if (!first) {
      byId.set(api.id, { ...api });
      continue;
    }
    const diff = {};
    for (const k of new Set([...Object.keys(first), ...Object.keys(api)])) {
      if (k !== 'per_run' && canonicalJson(first[k] ?? null) !== canonicalJson(api[k] ?? null)) {
        diff[k] = api[k] ?? null;
      }
    }
    if (Object.keys(diff).length > 0) {
      first.per_run = { ...first.per_run, [run.run]: diff };
    }
  }
  return [...byId.values()].sort((a, b) => cmp(a.name, b.name) || cmp(a.id, b.id));
}

// The measured apis with the note (de/en) of their catalogue entry, where it has one.
function withNotes(list, apis) {
  const catalogue = Array.isArray(apis) ? apis : apis?.apis ?? [];
  const noteOf = new Map(catalogue.filter((a) => a.note).map((a) => [a.id, a.note]));
  return list.map((a) => (noteOf.has(a.id) ? { ...a, note: noteOf.get(a.id) } : a));
}

// The not_measured list: the hand-written entries of empfehlungen.json as
// { api, reason }, sorted by api id. Catalogue entries with `skip` (never
// called, so no result on any system) are not published. Where the catalogue
// knows the api, its SAP name is added as `name` for display.
function notMeasured(handWritten, apis) {
  const catalogue = Array.isArray(apis) ? apis : apis?.apis ?? [];
  const nameOf = new Map(catalogue.map((a) => [a.id, a.name]));
  return [...handWritten]
    .map((n) => (nameOf.has(n.api) ? { api: n.api, name: nameOf.get(n.api), reason: n.reason } : n))
    .sort((a, b) => cmp(a.api, b.api));
}

export function merge({ cases, runs, recommendations, apis }) {
  const sortedRuns = joinParts(runs).sort((a, b) => cmp(a.run, b.run));
  const recs = Array.isArray(recommendations) ? { recommendations } : recommendations ?? {};
  const caseList = Array.isArray(cases) ? cases : cases.cases;

  const results = sortedRuns
    .flatMap((run) => run.results.map((r) => ({ ...r, run: run.run })))
    .sort((a, b) =>
      cmp(a.run, b.run) || cmp(a.api, b.api) || cmp(a.case, b.case) || cmp(a.variant, b.variant));

  // results is sorted by run first; the matrix wants api, case, variant first.
  const matrix = {};
  const ordered = [...results].sort((a, b) =>
    cmp(a.api, b.api) || cmp(a.case, b.case) || cmp(a.variant, b.variant) || cmp(a.run, b.run));
  for (const r of ordered) {
    const row = (matrix[r.api] ??= {});
    const cell = (row[`${r.case}/${r.variant}`] ??= { runs: {}, differs: false });
    cell.runs[r.run] = r;
  }
  // A result that contains the date of its own run reads the clock (no case uses
  // that date as input); such results differ between runs only by the time of
  // measurement, so they are not marked as differing.
  const runDate = new Map(sortedRuns.map((run) => [run.run, String(run.system?.date ?? '')]));
  const readsClock = (r) => {
    const d = runDate.get(r.run);
    if (!/^\d{4}-\d\d-\d\d$/.test(d)) return false;
    const [y, m, day] = d.split('-');
    const forms = [`${y}${m}${day}`, `${day}.${m}.${y}`, d];
    return Object.values(r.outputs ?? {}).some((v) => forms.some((f) => String(v).includes(f)));
  };
  for (const row of Object.values(matrix)) {
    for (const cell of Object.values(row)) {
      const runsOf = Object.values(cell.runs);
      cell.differs = !runsOf.every(readsClock) && new Set(runsOf.map(comparable)).size > 1;
    }
  }

  const apiList = withNotes(unionApis(sortedRuns), apis);
  // cell.deviates: run -> { majority, apis }, where an api gives another
  // timestamp than the apis that agree with each other (see deviations.mjs).
  for (const [key, d] of findDeviations(results, apiList)) {
    const [api, at, run] = key.split('|');
    (matrix[api][at].deviates ??= {})[run] = { majority: formatTimestamp(d.majority), apis: d.apis };
  }

  return {
    schema: 1,
    measured: sortedRuns.map((run) => ({
      ...Object.fromEntries(PUBLISHED_SYSTEM_FIELDS.filter((k) => k in run.system).map((k) => [k, run.system[k]])),
      run: run.run,
    })),
    zones: Object.fromEntries(sortedRuns.map((run) => [run.run, run.zones])),
    cases: [...caseList],
    apis: apiList,
    results,
    recommendations: recs.recommendations ?? [],
    not_measured: notMeasured(recs.not_measured ?? [], apis),
    matrix,
    absent: Object.fromEntries(sortedRuns.map((run) => [run.run, run.absent.map((a) => a.id).sort(cmp)])),
  };
}
