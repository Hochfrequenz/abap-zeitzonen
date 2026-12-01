// The one place that decides what a case variant passes to an API.
// rolesOf(variant) turns the inputs of a variant (local, utc, raw) into named
// roles, each a text value exactly as ABAP writes it into the target field.
// applies(api, case, variant) says whether an API is called for a variant at
// all; a variant that lacks a role the API needs is "not-applicable", never a
// call with an initial value.

// Roles an API parameter can be mapped to (data/apis.json, call.in).
export const INPUT_ROLES = [
  'local_date', 'local_time', 'local_timestamp',
  'utc_date', 'utc_time', 'utc_timestamp', 'utc_timestampl', 'utclong',
  'tz', 'tz_type', 'dst',
];
// Roles every variant has (tz, tz_type) or that only tune a call (dst): they
// never decide whether an API applies.
const NOT_NEEDED = new Set(['tz', 'tz_type', 'dst']);

const DT = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})/;

function split(text, key, variant) {
  const match = typeof text === 'string' && DT.exec(text);
  if (!match) {
    throw new Error(`variant ${variant.id}: inputs.${key} must start with YYYY-MM-DDTHH:MM:SS (got ${JSON.stringify(text)})`);
  }
  const [, Y, M, D, h, m, s] = match;
  return { date: `${Y}${M}${D}`, time: `${h}${m}${s}`, iso: `${Y}-${M}-${D}T${h}:${m}:${s}` };
}

// raw keys of the two groups that are never mixed with local/utc.
const DATE_TIME = ['date', 'time'];
const STAMPS = ['timestamp', 'timestampl', 'utclong'];

export function rolesOf(variant) {
  const { local, utc, raw = {} } = variant.inputs;
  const has = (k) => Object.hasOwn(raw, k);
  const rawDateTime = DATE_TIME.some(has);
  const rawStamps = STAMPS.some(has);
  const r = {};

  if (local !== undefined) {
    const l = split(local, 'local', variant);
    if (!rawDateTime) Object.assign(r, { local_date: l.date, local_time: l.time });
    if (!rawStamps) r.local_timestamp = `${l.date}${l.time}`;
  }
  if (utc !== undefined) {
    const u = split(utc, 'utc', variant);
    if (!rawDateTime) Object.assign(r, { utc_date: u.date, utc_time: u.time });
    if (!rawStamps) {
      Object.assign(r, {
        utc_timestamp: `${u.date}${u.time}`,
        utc_timestampl: `${u.date}${u.time}.0000000`,
        utclong: `${u.iso}.0000000`,
      });
    }
  }
  if (has('date')) Object.assign(r, { local_date: raw.date, utc_date: raw.date });
  if (has('time')) Object.assign(r, { local_time: raw.time, utc_time: raw.time });
  if (has('timestamp')) Object.assign(r, { local_timestamp: raw.timestamp, utc_timestamp: raw.timestamp });
  if (has('timestampl')) r.utc_timestampl = raw.timestampl;
  if (has('utclong')) r.utclong = raw.utclong;

  r.tz = has('tz') ? raw.tz : 'CET';
  r.tz_type = has('tz_type') ? raw.tz_type : 'tznzone';
  if (has('dst')) r.dst = raw.dst;
  if (has('query')) r.query = raw.query;
  return r;
}

// The roles a catalogue entry needs from a variant: the roles named in
// call.in (adapters list them in call.needs), without tz, tz_type and dst —
// unless call.required names one of those because the parameter it fills is
// mandatory (e.g. LOC_DST of CL_ABAP_TSTMP=>SYSTEMTSTMP_LOC2SYST): then a
// variant without that role is not-applicable rather than called with blank.
export function needsOf(api) {
  const call = api.call;
  if (!call) return [];
  const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
  const named = call.type === 'adapter'
    ? (Array.isArray(call.needs) ? call.needs : [])
    : Object.values(isObj(call.in) ? call.in : {});
  const required = Array.isArray(call.required) ? call.required : [];
  return [...new Set([
    ...named.filter((role) => typeof role === 'string' && !NOT_NEEDED.has(role)),
    ...required.filter((role) => typeof role === 'string'),
  ])];
}

export function applies(api, caseObj, variant) {
  if (api.skip) return false;
  if (api.cases && !api.cases.includes(caseObj.id)) return false;
  const roles = rolesOf(variant);
  if ((api.query ?? null) !== (roles.query ?? null)) return false;
  const needs = api.needs ?? needsOf(api);
  return needs.every((role) => Object.hasOwn(roles, role));
}
