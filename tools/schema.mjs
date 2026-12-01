// Hand-written validation of the data formats. Each validator returns a list
// of error messages (empty = valid). Messages start with a path such as
// cases[3].variants[1].name.en; problems at the root use the bare key
// (`cases: missing`).
import { resultsDigest } from './checksum.mjs';
import { INPUT_ROLES, needsOf } from './abap-inputs.mjs';

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isStr = (v) => typeof v === 'string' && v.length > 0;
const at = (p, k) => (p ? `${p}.${k}` : k);

const CASE_KINDS = ['zeitpunkt', 'umgebung', 'eingabe'];
const API_KINDS = ['statement', 'builtin', 'method', 'function', 'sql', 'cds', 'hana'];
const DIRECTIONS = ['local-to-utc', 'utc-to-local', 'lookup', 'arithmetic'];
const OUTCOMES = ['value', 'sy-subrc', 'exception', 'dump', 'not-applicable'];
const MESSAGE_TYPES = ['S', 'I', 'W', 'E', 'A', 'X'];
const VERDICTS = ['empfohlen', 'mit-vorsicht', 'meiden'];
const RUN_ID = /^[a-z0-9-]+$/;
const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const LOCAL = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(\+0[12]:00)?$/;
const UTC = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})Z$/;

// Checks that `o` is an object with exactly the given keys (required and
// optional); reports missing and unknown keys. Returns false if not an object.
function keys(o, path, required, optional, errs) {
  if (!isObj(o)) {
    errs.push(`${path || 'root'}: must be an object`);
    return false;
  }
  for (const k of required) {
    if (!(k in o)) {
      errs.push(`${at(path, k)}: missing`);
    }
  }
  for (const k of Object.keys(o)) {
    if (!required.includes(k) && !optional.includes(k)) {
      errs.push(`${at(path, k)}: unknown key`);
    }
  }
  return true;
}

function str(o, k, path, errs) {
  if (k in o && !isStr(o[k])) {
    errs.push(`${at(path, k)}: must be a non-empty string`);
  }
}

function oneOf(o, k, path, list, errs) {
  if (k in o && !list.includes(o[k])) {
    errs.push(`${at(path, k)}: must be one of ${list.join(', ')} (got ${JSON.stringify(o[k])})`);
  }
}

function bilingual(o, k, path, errs) {
  if (!(k in o)) {
    return;
  }
  const p = at(path, k);
  if (!isObj(o[k])) {
    errs.push(`${p}: must be an object with de and en`);
    return;
  }
  for (const lang of ['de', 'en']) {
    if (!isStr(o[k][lang])) {
      errs.push(`${p}.${lang}: missing or empty`);
    }
  }
  for (const key of Object.keys(o[k])) {
    if (key !== 'de' && key !== 'en') {
      errs.push(`${p}.${key}: unknown key`);
    }
  }
}

function lookup(map, id) {
  return map instanceof Map ? map.get(id) : Object.hasOwn(map, id) ? map[id] : undefined;
}

// True if the match groups (y, m, d, h, mi, s) form a real calendar date/time.
function realDateTime(parts) {
  const [Y, M, D, H = 0, MI = 0, S = 0] = parts.map(Number);
  const t = new Date(0);
  t.setUTCFullYear(Y, M - 1, D);
  t.setUTCHours(H, MI, S, 0);
  return (
    t.getUTCFullYear() === Y && t.getUTCMonth() === M - 1 && t.getUTCDate() === D &&
    t.getUTCHours() === H && t.getUTCMinutes() === MI && t.getUTCSeconds() === S
  );
}

function checkInputs(inputs, p, errs) {
  if (!keys(inputs, p, [], ['local', 'utc', 'raw'], errs)) {
    return;
  }
  if (!('local' in inputs || 'utc' in inputs || 'raw' in inputs)) {
    errs.push(`${p}: needs at least one of local, utc, raw`);
  }
  if ('local' in inputs) {
    const m = typeof inputs.local === 'string' && LOCAL.exec(inputs.local);
    if (!m) {
      errs.push(`${p}.local: must be YYYY-MM-DDTHH:MM:SS with optional +01:00 or +02:00`);
    } else if (!realDateTime(m.slice(1, 7))) {
      errs.push(`${p}.local: not a real date and time (${inputs.local})`);
    }
  }
  if ('utc' in inputs) {
    const m = typeof inputs.utc === 'string' && UTC.exec(inputs.utc);
    if (!m) {
      errs.push(`${p}.utc: must be YYYY-MM-DDTHH:MM:SSZ`);
    } else if (!realDateTime(m.slice(1, 7))) {
      errs.push(`${p}.utc: not a real date and time (${inputs.utc})`);
    }
  }
  if ('raw' in inputs && !isObj(inputs.raw)) {
    errs.push(`${p}.raw: must be an object`);
  }
}

function checkVariant(v, p, caseId, seen, errs) {
  if (!keys(v, p, ['id', 'name', 'inputs'], [], errs)) {
    return;
  }
  str(v, 'id', p, errs);
  if (isStr(v.id)) {
    if (seen.has(v.id)) {
      errs.push(`${p}.id: duplicate variant id ${v.id} in case ${caseId}`);
    }
    seen.add(v.id);
  }
  bilingual(v, 'name', p, errs);
  if ('inputs' in v) {
    checkInputs(v.inputs, `${p}.inputs`, errs);
  }
}

function checkCase(c, p, seen, errs) {
  if (!keys(c, p, ['id', 'name', 'explanation', 'kind', 'variants'], [], errs)) {
    return;
  }
  str(c, 'id', p, errs);
  if (isStr(c.id)) {
    if (seen.has(c.id)) {
      errs.push(`${p}.id: duplicate case id ${c.id}`);
    }
    seen.add(c.id);
  }
  bilingual(c, 'name', p, errs);
  bilingual(c, 'explanation', p, errs);
  oneOf(c, 'kind', p, CASE_KINDS, errs);
  if ('variants' in c && (!Array.isArray(c.variants) || c.variants.length === 0)) {
    errs.push(`${p}.variants: must be a non-empty array`);
  } else if ('variants' in c) {
    const seenVariants = new Set();
    c.variants.forEach((v, j) => checkVariant(v, `${p}.variants[${j}]`, c.id, seenVariants, errs));
  }
}

export function validateCases(obj) {
  const errs = [];
  if (!keys(obj, '', ['cases'], [], errs)) {
    return errs;
  }
  if ('cases' in obj && !Array.isArray(obj.cases)) {
    errs.push('cases: must be an array');
    return errs;
  }
  const seen = new Set();
  (obj.cases ?? []).forEach((c, i) => checkCase(c, `cases[${i}]`, seen, errs));
  return errs;
}

// Reports values the canonical serialisation cannot represent: non-integer
// numbers, -0, lone surrogates (in strings and keys), other types.
function findUnrepresentable(v, path, errs) {
  if (typeof v === 'number') {
    if (!Number.isSafeInteger(v)) {
      errs.push(`${path}: numbers must be integers (got ${v}); store other values as strings`);
    } else if (Object.is(v, -0)) {
      errs.push(`${path}: negative zero is not allowed`);
    }
  } else if (typeof v === 'string') {
    if (!v.isWellFormed()) {
      errs.push(`${path}: string contains a lone surrogate`);
    }
  } else if (Array.isArray(v)) {
    v.forEach((x, i) => findUnrepresentable(x, `${path}[${i}]`, errs));
  } else if (isObj(v)) {
    for (const [k, x] of Object.entries(v)) {
      if (!k.isWellFormed()) {
        errs.push(`${path}: key contains a lone surrogate`);
      }
      findUnrepresentable(x, `${path}.${k}`, errs);
    }
  } else if (v !== null && typeof v !== 'boolean') {
    errs.push(`${path}: unsupported value type ${typeof v}`);
  }
}

function checkSystem(system, errs) {
  const sysKeys = ['product', 'release', 'kernel', 'db', 'date', 'tzone_system', 'user_tzone', 'dst_param'];
  if (!keys(system, 'system', sysKeys, [], errs)) {
    return;
  }
  // These may be empty: a user without a time zone, a profile parameter not set.
  const mayBeEmpty = ['tzone_system', 'user_tzone', 'dst_param'];
  for (const k of sysKeys) {
    if (mayBeEmpty.includes(k)) {
      if (k in system && typeof system[k] !== 'string') {
        errs.push(`system.${k}: must be a string`);
      }
    } else {
      str(system, k, 'system', errs);
    }
  }
  oneOf(system, 'product', 'system', ['S/4HANA', 'ERP'], errs);
  if (isStr(system.date)) {
    const m = DATE.exec(system.date);
    if (!m || !realDateTime(m.slice(1, 4))) {
      errs.push('system.date: must be a real date, YYYY-MM-DD');
    }
  }
}

// Validates apis[] and returns the set of their ids.
function checkApis(apis, errs, name = 'apis') {
  const ids = new Set();
  if (!Array.isArray(apis)) {
    errs.push(`${name}: must be an array`);
    return ids;
  }
  apis.forEach((a, i) => {
    const p = `${name}[${i}]`;
    if (!keys(a, p, ['id', 'name', 'kind', 'package', 'released_cloud', 'direction'], [], errs)) {
      return;
    }
    for (const k of ['id', 'name', 'package']) {
      str(a, k, p, errs);
    }
    oneOf(a, 'kind', p, API_KINDS, errs);
    oneOf(a, 'direction', p, DIRECTIONS, errs);
    if ('released_cloud' in a && typeof a.released_cloud !== 'boolean' && a.released_cloud !== null) {
      errs.push(`${p}.released_cloud: must be true, false or null (unknown)`);
    }
    if (isStr(a.id)) {
      if (ids.has(a.id)) {
        errs.push(`${p}.id: duplicate api id ${a.id}`);
      }
      ids.add(a.id);
    }
  });
  return ids;
}

function checkOutcomeFields(r, p, errs) {
  const { outcome } = r;
  if (outcome === 'sy-subrc' && !('sy_subrc' in r)) {
    errs.push(`${p}.sy_subrc: required for outcome sy-subrc`);
  }
  if (outcome === 'exception' && !('exception' in r)) {
    errs.push(`${p}.exception: required for outcome exception`);
  }
  if (outcome === 'dump' && !('dump' in r)) {
    errs.push(`${p}.dump: required for outcome dump`);
  }
  // Statements set sy-subrc next to a value, so sy_subrc is allowed for every
  // outcome except dump and not-applicable.
  if ('sy_subrc' in r && (outcome === 'dump' || outcome === 'not-applicable')) {
    errs.push(`${p}.sy_subrc: not allowed for outcome ${outcome}`);
  }
  if ('fm_exception' in r && outcome !== 'sy-subrc') {
    errs.push(`${p}.fm_exception: only allowed for outcome sy-subrc`);
  }
  if ('message' in r && outcome !== 'sy-subrc' && outcome !== 'exception') {
    errs.push(`${p}.message: only allowed for outcome sy-subrc or exception`);
  }
  if ('exception' in r && outcome !== 'exception') {
    errs.push(`${p}.exception: only allowed for outcome exception`);
  }
  if ('dump' in r && outcome !== 'dump') {
    errs.push(`${p}.dump: only allowed for outcome dump`);
  }
}

function checkResult(r, p, apiIds, casesById, errs) {
  if (!keys(r, p, ['api', 'case', 'variant', 'call', 'outcome', 'outputs', 'unchanged'], ['sy_subrc', 'fm_exception', 'message', 'exception', 'dump'], errs)) {
    return;
  }
  for (const k of ['api', 'case', 'variant', 'call']) {
    str(r, k, p, errs);
  }
  oneOf(r, 'outcome', p, OUTCOMES, errs);
  if ('outputs' in r && !isObj(r.outputs)) {
    errs.push(`${p}.outputs: must be an object`);
  }
  if ('unchanged' in r && !(Array.isArray(r.unchanged) && r.unchanged.every(isStr))) {
    errs.push(`${p}.unchanged: must be an array of non-empty strings`);
  }
  if ('sy_subrc' in r && !Number.isSafeInteger(r.sy_subrc)) {
    errs.push(`${p}.sy_subrc: must be an integer`);
  }
  if ('fm_exception' in r && !(typeof r.fm_exception === 'string' && /^[A-Z][A-Z0-9_]*$/.test(r.fm_exception))) {
    errs.push(`${p}.fm_exception: must be an upper-case exception name`);
  }
  // Keys only, never the text: the text depends on the language of the run.
  if ('message' in r && keys(r.message, `${p}.message`, ['id', 'number', 'type'], [], errs)) {
    for (const k of ['id', 'number', 'type']) {
      str(r.message, k, `${p}.message`, errs);
    }
    if (isStr(r.message.number) && !/^\d{3}$/.test(r.message.number)) {
      errs.push(`${p}.message.number: must be three digits`);
    }
    oneOf(r.message, 'type', `${p}.message`, MESSAGE_TYPES, errs);
  }
  if ('exception' in r && keys(r.exception, `${p}.exception`, ['class', 'textid'], [], errs)) {
    str(r.exception, 'class', `${p}.exception`, errs);
    if ('textid' in r.exception && typeof r.exception.textid !== 'string') {
      errs.push(`${p}.exception.textid: must be a string`);
    }
  }
  if ('dump' in r && !isStr(r.dump)) {
    errs.push(`${p}.dump: must be a non-empty string`);
  }
  checkOutcomeFields(r, p, errs);
  if (isStr(r.api) && !apiIds.has(r.api)) {
    errs.push(`${p}.api: unknown api ${r.api} (not in apis of this run)`);
  }
  if (casesById && isStr(r.case)) {
    const c = lookup(casesById, r.case);
    if (!c) {
      errs.push(`${p}.case: unknown case ${r.case}`);
    } else if (isStr(r.variant) && !(c.variants || []).some((v) => v.id === r.variant)) {
      errs.push(`${p}.variant: unknown variant ${r.variant} in case ${r.case}`);
    }
  }
}

// zones of part 1: { "CET": { ttzz: {…}, ttzr: {…}, ttzd: [{…}], ttzdf: [{…}], ttzdv: [{…}] } }.
// Column names are lower case as in the table, values are text.
function checkZones(zones, errs) {
  if (!isObj(zones)) {
    errs.push('zones: must be an object');
    return;
  }
  const row = (v, p) => {
    if (!isObj(v)) {
      errs.push(`${p}: must be an object`);
      return;
    }
    for (const [k, x] of Object.entries(v)) {
      if (typeof x !== 'string') errs.push(`${p}.${k}: must be a string`);
    }
  };
  for (const [zone, z] of Object.entries(zones)) {
    const p = `zones.${zone}`;
    if (!keys(z, p, ['ttzz', 'ttzr', 'ttzd', 'ttzdf', 'ttzdv'], [], errs)) continue;
    for (const k of ['ttzz', 'ttzr']) {
      if (k in z) row(z[k], `${p}.${k}`);
    }
    for (const k of ['ttzd', 'ttzdf', 'ttzdv']) {
      if (!(k in z)) continue;
      if (!Array.isArray(z[k])) errs.push(`${p}.${k}: must be an array`);
      else z[k].forEach((v, i) => row(v, `${p}.${k}[${i}]`));
    }
  }
}

const isCount = (v) => Number.isSafeInteger(v) && v >= 1;

// One part of a measurement run (data/laeufe/<run>/<n>.json): the run object
// plus part / of. casesById: a Map (or plain object) id -> case. Pass null to
// skip the cross-checks of result case/variant against the cases (e.g. when
// the cases file itself is unusable). Rules across the parts of a run (all
// parts present, same system, disjoint apis, part 1 filled) are checked by
// validateDir.
export function validatePart(obj, casesById) {
  const errs = [];
  if (!keys(obj, '', ['schema', 'run', 'system', 'part', 'of', 'apis', 'absent', 'zones', 'results', 'digest'], [], errs)) {
    return errs;
  }
  if ('schema' in obj && obj.schema !== 1) {
    errs.push('schema: must be 1');
  }
  if ('run' in obj && !(typeof obj.run === 'string' && RUN_ID.test(obj.run))) {
    errs.push('run: must match /^[a-z0-9-]+$/');
  }
  if ('system' in obj) {
    checkSystem(obj.system, errs);
  }
  for (const k of ['part', 'of']) {
    if (k in obj && !isCount(obj[k])) errs.push(`${k}: must be an integer of at least 1`);
  }
  if (isCount(obj.part) && isCount(obj.of) && obj.part > obj.of) {
    errs.push('part: must not be greater than of');
  }
  const later = isCount(obj.part) && obj.part > 1;
  const apiIds = 'apis' in obj ? checkApis(obj.apis, errs) : new Set();
  if ('absent' in obj) {
    const absentIds = checkApis(obj.absent, errs, 'absent');
    for (const id of absentIds) {
      if (apiIds.has(id)) errs.push(`absent: api ${id} is also measured (in apis) in this part`);
    }
    if (later && absentIds.size > 0) errs.push('absent: only part 1 lists absent apis');
  }
  if ('zones' in obj) {
    checkZones(obj.zones, errs);
    if (later && isObj(obj.zones) && Object.keys(obj.zones).length > 0) errs.push('zones: only part 1 carries zones');
  }
  if (!('results' in obj)) {
    return errs;
  }
  if (!Array.isArray(obj.results)) {
    errs.push('results: must be an array');
    return errs;
  }
  const seen = new Set();
  obj.results.forEach((r, i) => {
    const p = `results[${i}]`;
    checkResult(r, p, apiIds, casesById, errs);
    if (isObj(r)) {
      const key = JSON.stringify([r.api, r.case, r.variant]);
      if (seen.has(key)) {
        errs.push(`${p}: duplicate result for api ${r.api}, case ${r.case}, variant ${r.variant}`);
      }
      seen.add(key);
    }
  });

  const before = errs.length;
  findUnrepresentable(obj.results, 'results', errs);
  if (errs.length === before && 'digest' in obj) {
    if (typeof obj.digest !== 'string') {
      errs.push('digest: must be a string');
    } else if (obj.digest !== resultsDigest(obj)) {
      errs.push('digest: does not match results (results edited by hand?)');
    }
  }
  return errs;
}

function checkRecommendation(r, p, casesById, apiIds, errs) {
  if (!keys(r, p, ['api', 'verdict', 'for', 'text', 'because'], [], errs)) {
    return;
  }
  str(r, 'api', p, errs);
  if (apiIds && isStr(r.api) && !apiIds.has(r.api)) {
    errs.push(`${p}.api: unknown api ${r.api} (not measured in any run)`);
  }
  oneOf(r, 'verdict', p, VERDICTS, errs);
  bilingual(r, 'for', p, errs);
  bilingual(r, 'text', p, errs);
  if (!('because' in r)) {
    return;
  }
  if (!Array.isArray(r.because) || r.because.length === 0) {
    errs.push(`${p}.because: must be a non-empty array`);
    return;
  }
  r.because.forEach((b, j) => {
    const bp = `${p}.because[${j}]`;
    if (!keys(b, bp, ['case', 'variant'], [], errs)) {
      return;
    }
    str(b, 'case', bp, errs);
    str(b, 'variant', bp, errs);
    if (!casesById || !isStr(b.case) || !isStr(b.variant)) {
      return;
    }
    const c = lookup(casesById, b.case);
    if (!c) {
      errs.push(`${bp}.case: unknown case ${b.case}`);
    } else if (!(c.variants || []).some((v) => v.id === b.variant)) {
      errs.push(`${bp}.variant: unknown variant ${b.variant} in case ${b.case}`);
    }
  });
}

// casesById / apiIds: pass null to skip the respective cross-check.
export function validateRecommendations(obj, casesById, apiIds) {
  const errs = [];
  if (!keys(obj, '', ['recommendations', 'not_measured'], [], errs)) {
    return errs;
  }
  const apis = apiIds && !(apiIds instanceof Set) ? new Set(apiIds) : apiIds;
  if ('recommendations' in obj && !Array.isArray(obj.recommendations)) {
    errs.push('recommendations: must be an array');
  } else {
    (obj.recommendations ?? []).forEach((r, i) =>
      checkRecommendation(r, `recommendations[${i}]`, casesById, apis, errs));
  }
  if ('not_measured' in obj && !Array.isArray(obj.not_measured)) {
    errs.push('not_measured: must be an array');
  } else {
    (obj.not_measured ?? []).forEach((n, i) => {
      const p = `not_measured[${i}]`;
      if (keys(n, p, ['api', 'reason'], [], errs)) {
        str(n, 'api', p, errs);
        bilingual(n, 'reason', p, errs);
      }
    });
  }
  return errs;
}

// The API catalogue data/apis.json: what the measurement package calls, and
// how. casesById: a Map (or plain object) id -> case, or null to skip the
// check of `cases` against the cases file.
const SYSTEMS = ['r3', 's4'];
const QUERIES = ['system_timezone', 'user_timezone', 'now'];
const CATALOGUE_ID = /^[a-z0-9_]+$/;
const ABAP_NAME = /^(\/[A-Z0-9]+\/)?[A-Z][A-Z0-9_]*$/;
const PARAM_NAME = /^[A-Z][A-Z0-9_]*$/;
// A data type: a DDIC type or table field (TABLE-FIELD) of SAP.
const TYPE_NAME = /^(\/[A-Z0-9]+\/)?[A-Z][A-Z0-9_]*(-[A-Z][A-Z0-9_]*)?$/;
// Namespaces SAP itself delivers code in. Every other /…/ namespace belongs to
// a customer or partner and is never measured or named.
const SAP_NAMESPACES = ['SAPAPO', 'SCMTMS', 'IWBEP', 'IWFND', 'SDF', 'OSP', 'US4G', 'UCOM', 'ISDFPS', 'SLOAP', 'SCWM', 'IWNGW'];
const OWN_ADAPTER = 'ZCL_TZM_';
const CALL_KEYS = {
  function: [['type', 'function', 'in', 'out'], ['required', 'types']],
  method: [['type', 'class', 'method', 'in', 'out'], ['required', 'types']],
  adapter: [['type', 'class', 'needs'], []],
};
// Roles that every variant has or that only tune a call; `required` may name
// them when the parameter they fill is mandatory.
const TUNING_ROLES = ['tz', 'tz_type', 'dst'];

// Two refusals with distinct texts: a /…/ namespace anywhere in the value
// that is not SAP's ("namespace not allowed"), and a customer name starting
// with Z or Y, also as a local $Z… package ("customer name (Z/Y) not allowed").
// Only the class of an adapter may be one of our own ZCL_TZM_ classes.
function checkNamespace(value, p, errs, { adapter = false } = {}) {
  if (typeof value !== 'string') return;
  for (const [segment, ns] of value.matchAll(/\/([A-Z0-9_]+)\//gi)) {
    if (!SAP_NAMESPACES.includes(ns.toUpperCase())) errs.push(`${p}: namespace not allowed (${segment})`);
  }
  if (/^\$?[ZY]/i.test(value) && !(adapter && value.startsWith(OWN_ADAPTER))) {
    errs.push(`${p}: customer name (Z/Y) not allowed (${value})`);
  }
}

function checkIn(input, p, errs) {
  if (!isObj(input)) {
    errs.push(`${p}: must be an object`);
    return;
  }
  for (const [param, v] of Object.entries(input)) {
    const pp = `${p}.${param}`;
    if (!PARAM_NAME.test(param)) errs.push(`${pp}: parameter must be an upper-case ABAP name`);
    if (typeof v === 'string') {
      if (!INPUT_ROLES.includes(v)) errs.push(`${pp}: unknown role ${v}`);
    } else if (!(isObj(v) && Object.keys(v).length === 1 && typeof v.const === 'string')) {
      errs.push(`${pp}: must be a role or { "const": "…" }`);
    }
  }
}

// types: the type a parameter is created with instead of the one the
// signature gives (a generic typing gets a fixed substitute otherwise): a
// parameter of in or out, mapped to the name of a data type.
function checkTypes(call, p, errs) {
  if (!isObj(call.types) || Object.keys(call.types).length === 0) {
    errs.push(`${p}: must be a non-empty object of parameter name to type name`);
    return;
  }
  const known = new Set([...(isObj(call.in) ? Object.keys(call.in) : []), ...(Array.isArray(call.out) ? call.out : [])]);
  for (const [param, type] of Object.entries(call.types)) {
    const pp = `${p}.${param}`;
    if (!PARAM_NAME.test(param)) errs.push(`${pp}: parameter must be an upper-case ABAP name`);
    else if (!known.has(param)) errs.push(`${pp}: must be a parameter named in in or out`);
    if (!(typeof type === 'string' && TYPE_NAME.test(type))) errs.push(`${pp}: type must be an upper-case ABAP type name`);
    else checkNamespace(type, pp, errs);
  }
}

function checkCall(call, p, errs) {
  if (!isObj(call)) {
    errs.push(`${p}: must be an object`);
    return;
  }
  if (!Object.hasOwn(CALL_KEYS, call.type)) {
    errs.push(`${p}.type: must be one of ${Object.keys(CALL_KEYS).join(', ')} (got ${JSON.stringify(call.type)})`);
    return;
  }
  keys(call, p, ...CALL_KEYS[call.type], errs);
  for (const k of ['function', 'class', 'method']) {
    if (k in call && !(typeof call[k] === 'string' && ABAP_NAME.test(call[k]))) {
      errs.push(`${p}.${k}: must be an upper-case ABAP name`);
    }
  }
  checkNamespace(call.function, `${p}.function`, errs);
  checkNamespace(call.class, `${p}.class`, errs, { adapter: call.type === 'adapter' });
  checkNamespace(call.method, `${p}.method`, errs);
  if ('in' in call) checkIn(call.in, `${p}.in`, errs);
  if ('required' in call) {
    const mapped = isObj(call.in) ? Object.values(call.in) : [];
    if (!Array.isArray(call.required)) {
      errs.push(`${p}.required: must be an array`);
    } else {
      for (const r of call.required) {
        if (!TUNING_ROLES.includes(r) || !mapped.includes(r)) {
          errs.push(`${p}.required: ${r} must be one of ${TUNING_ROLES.join(', ')} and mapped in in`);
        }
      }
    }
  }
  if ('types' in call) checkTypes(call, `${p}.types`, errs);
  if ('out' in call && !(Array.isArray(call.out) && call.out.every((o) => typeof o === 'string' && PARAM_NAME.test(o)) && new Set(call.out).size === call.out.length)) {
    errs.push(`${p}.out: must be an array of distinct upper-case parameter names`);
  }
  if ('needs' in call) {
    if (!Array.isArray(call.needs)) {
      errs.push(`${p}.needs: must be an array`);
    } else {
      for (const r of call.needs) {
        if (!INPUT_ROLES.includes(r)) errs.push(`${p}.needs: unknown role ${r}`);
      }
    }
  }
}

function checkCatalogueEntry(a, p, casesById, errs) {
  const meta = ['id', 'name', 'kind', 'package', 'released_cloud', 'direction', 'systems'];
  if (!keys(a, p, meta, ['call', 'skip', 'query', 'cases', 'note'], errs)) return;
  for (const k of ['id', 'name', 'package']) str(a, k, p, errs);
  if (isStr(a.id) && !CATALOGUE_ID.test(a.id)) errs.push(`${p}.id: must match /^[a-z0-9_]+$/`);
  oneOf(a, 'kind', p, API_KINDS, errs);
  oneOf(a, 'direction', p, DIRECTIONS, errs);
  if ('released_cloud' in a && typeof a.released_cloud !== 'boolean' && a.released_cloud !== null) {
    errs.push(`${p}.released_cloud: must be true, false or null (unknown)`);
  }
  checkNamespace(a.name, `${p}.name`, errs);
  checkNamespace(a.package, `${p}.package`, errs);
  // The name of a function or method call is the called object; adapters
  // (statements, built-ins, calls that need glue) are named freely.
  const call = a.call;
  const expected = !isObj(call) ? null
    : call.type === 'function' ? call.function
      : call.type === 'method' ? `${call.class}=>${call.method}`
        : null;
  if (expected !== null && isStr(a.name) && a.name !== expected) {
    errs.push(`${p}.name: must be ${expected} for this call (got ${a.name})`);
  }
  if ('systems' in a && !(Array.isArray(a.systems) && a.systems.length > 0 && a.systems.every((s) => SYSTEMS.includes(s)) && new Set(a.systems).size === a.systems.length)) {
    errs.push(`${p}.systems: must be a non-empty list of distinct values from ${SYSTEMS.join(', ')}`);
  }
  if (('call' in a) === ('skip' in a)) {
    errs.push(`${p}: needs exactly one of call or skip`);
  }
  if ('skip' in a) {
    bilingual(a, 'skip', p, errs);
    for (const k of ['query', 'cases', 'note']) {
      if (k in a) errs.push(`${p}.${k}: not allowed with skip`);
    }
    return;
  }
  oneOf(a, 'query', p, QUERIES, errs);
  bilingual(a, 'note', p, errs);
  if ('cases' in a) {
    if (!(Array.isArray(a.cases) && a.cases.length > 0 && a.cases.every(isStr))) {
      errs.push(`${p}.cases: must be a non-empty array of case ids`);
    } else if (casesById) {
      for (const c of a.cases) {
        if (!lookup(casesById, c)) errs.push(`${p}.cases: unknown case ${c}`);
      }
    }
  }
  if (!isObj(a.call)) {
    if ('call' in a) checkCall(a.call, `${p}.call`, errs);
    return;
  }
  checkCall(a.call, `${p}.call`, errs);
  if (needsOf(a).length === 0 && !('query' in a) && !('cases' in a)) {
    errs.push(`${p}: the call needs no input and has neither query nor cases, so it applies to every variant`);
  }
}

export function validateApis(obj, casesById = null) {
  const errs = [];
  if (!keys(obj, '', ['apis'], [], errs)) return errs;
  if (!Array.isArray(obj.apis)) {
    if ('apis' in obj) errs.push('apis: must be an array');
    return errs;
  }
  const ids = new Set();
  obj.apis.forEach((a, i) => {
    const p = `apis[${i}]`;
    checkCatalogueEntry(a, p, casesById, errs);
    if (isObj(a) && isStr(a.id)) {
      if (ids.has(a.id)) errs.push(`${p}.id: duplicate api id ${a.id}`);
      ids.add(a.id);
    }
  });
  return errs;
}
