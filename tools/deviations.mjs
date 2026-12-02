// Finds results in which an API gives a different timestamp than comparable
// APIs for the same input. Computed from the measured results, never
// maintained by hand.
//
// Only conversion APIs (direction local-to-utc / utc-to-local) and only cases about
// real points in time and switches take part (not initial, ungueltig, zone, rand,
// vorrang, umgebung-*).
// A result with outcome `value` is reduced to a 14-digit timestamp
// (YYYYMMDDhhmmss); one that cannot be reduced is not compared. Results are
// grouped by direction, case, variant and run. Left out of the comparison:
//  - APIs that return the same value for every variant (they ignore the input),
//  - APIs with `ohne_zone` in the id (they take no time zone),
//  - APIs that already deviate from the majority in the plain winter or summer
//    case (different semantics, not an edge-case problem).
// The majority is the most frequent timestamp among the remaining APIs of a
// group. A result is a deviation when it differs from the majority. No unique
// majority (tie) or fewer than three compared APIs: no deviation.

const CONVERSIONS = new Set(['local-to-utc', 'utc-to-local']);
const PLAIN_CASES = new Set(['winter', 'sommer']);
// Cases about malformed input, zones, calendar edges and the environment: the
// results differ there by design (error handling), which says nothing about
// the conversion of a real point in time. Never marked.
const NOT_COMPARED = new Set(['initial', 'ungueltig', 'zone', 'rand', 'vorrang']);
const isCompared = (c) => !NOT_COMPARED.has(c) && !c.startsWith('umgebung-');
const MIN_APIS = 3;

// 14-digit timestamp of an outputs object, or null.
export function normalize(outputs) {
  const values = Object.values(outputs ?? {}).map((x) => String(x).trim());
  for (const x of values) {
    const m = x.match(/^(\d\d)[./](\d\d)[./](\d{4})\D+(\d\d):(\d\d):(\d\d)/);
    if (m) return m[3] + m[2] + m[1] + m[4] + m[5] + m[6];
  }
  for (const x of values) {
    const digits = x.replace(/[^0-9]/g, '');
    if (/^\d{14}/.test(digits) && (/^[\d\s.:T+-]+$/.test(x) || /^\d{4}-\d\d-\d\d/.test(x))) return digits.slice(0, 14);
  }
  const date = values.find((x) => /^\d{8}$/.test(x));
  const time = values.find((x) => /^\d{6}$/.test(x));
  return date && time ? date + time : null;
}

// "20261025023000" -> "2026-10-25 02:30:00"
export const formatTimestamp = (d) => `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)} ${d.slice(8, 10)}:${d.slice(10, 12)}:${d.slice(12, 14)}`;

// The most frequent value of `counts` (value -> n) when it is unique.
function majorityOf(counts) {
  const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  if (sorted.length === 0 || (sorted.length > 1 && sorted[0][1] === sorted[1][1])) return null;
  return sorted[0][0];
}

// results: merged results ({ api, case, variant, run, outcome, outputs });
// apis: merged api list ({ id, direction }). Returns a Map from
// `${api}|${case}/${variant}|${run}` to { majority (14 digits), apis (ids of
// the APIs that give the majority value, sorted) }.
export function findDeviations(results, apis) {
  const direction = new Map(apis.map((a) => [a.id, a.direction]));
  const groups = new Map(); // group key -> Map(api -> value)
  const perApi = new Map(); // api -> Set of values over all groups
  for (const r of results) {
    const d = direction.get(r.api);
    if (!CONVERSIONS.has(d) || r.outcome === 'not-applicable' || !isCompared(r.case)) continue;
    const value = r.outcome === 'value' ? normalize(r.outputs) ?? 'value?' : r.outcome;
    const key = JSON.stringify([d, r.case, r.variant, r.run]);
    if (!groups.has(key)) groups.set(key, { case: r.case, variant: r.variant, run: r.run, values: new Map() });
    groups.get(key).values.set(r.api, value);
    if (!perApi.has(r.api)) perApi.set(r.api, new Set());
    perApi.get(r.api).add(value);
  }
  const ignoresInput = new Set([...perApi].filter(([, s]) => s.size === 1).map(([a]) => a));
  const isTimestamp = (v) => /^\d{14}$/.test(v);
  const compare = (excluded) => {
    const found = [];
    for (const g of groups.values()) {
      const apiIds = [...g.values.keys()].filter((a) => !excluded.has(a) && isTimestamp(g.values.get(a)));
      if (apiIds.length < MIN_APIS) continue;
      const counts = {};
      for (const a of apiIds) counts[g.values.get(a)] = (counts[g.values.get(a)] ?? 0) + 1;
      const majority = majorityOf(counts);
      if (majority === null) continue;
      for (const a of apiIds) {
        if (g.values.get(a) !== majority) found.push({ api: a, g, majority, with: apiIds.filter((x) => g.values.get(x) === majority).sort() });
      }
    }
    return found;
  };

  const base = new Set([...ignoresInput, ...[...perApi.keys()].filter((a) => a.includes('ohne_zone'))]);
  const otherSemantics = new Set(compare(base).filter((f) => PLAIN_CASES.has(f.g.case)).map((f) => f.api));
  const excluded = new Set([...base, ...otherSemantics]);

  const out = new Map();
  for (const { api, g, majority, with: agreeing } of compare(excluded)) out.set(`${api}|${g.case}/${g.variant}|${g.run}`, { majority, apis: agreeing });
  return out;
}
