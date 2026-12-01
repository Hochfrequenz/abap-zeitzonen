import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync, cpSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { validateApis, validatePart } from '../schema.mjs';
import { validateDir } from '../validate.mjs';
import { applies } from '../abap-inputs.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const fx = path.join(here, 'fixtures');
const has = (errs, ...parts) => errs.some((e) => parts.every((p) => e.includes(p)));

const base = { kind: 'function', package: 'STZC', released_cloud: false, systems: ['r3', 's4'] };
const mini = () => ({
  apis: [
    {
      ...base, id: 'ib_convert_into_timestamp', name: 'IB_CONVERT_INTO_TIMESTAMP', direction: 'local-to-utc',
      call: { type: 'function', function: 'IB_CONVERT_INTO_TIMESTAMP', in: { I_DATLO: 'local_date', I_TIMLO: 'local_time', I_TZONE: 'tz' }, out: ['E_TIMESTAMP'] },
    },
    {
      ...base, id: 'cl_abap_tstmp_add', name: 'CL_ABAP_TSTMP=>ADD', kind: 'method', direction: 'arithmetic',
      call: { type: 'method', class: 'CL_ABAP_TSTMP', method: 'ADD', in: { TSTMP: 'utc_timestamp', SECS: { const: '3600' } }, out: ['RESULT'] },
    },
    {
      ...base, id: 'convert_time_stamp', name: 'CONVERT TIME STAMP', kind: 'statement', package: 'kernel', direction: 'utc-to-local',
      call: { type: 'adapter', class: 'ZCL_TZM_A_CONVERT_TSTMP', needs: ['utc_timestamp'] },
    },
    {
      ...base, id: 'get_time_stamp', name: 'GET TIME STAMP', kind: 'statement', package: 'kernel', direction: 'lookup', query: 'now',
      call: { type: 'adapter', class: 'ZCL_TZM_A_GET_TIME_STAMP', needs: [] },
    },
    {
      ...base, id: 'tzon_check_timezone', name: 'TZON_CHECK_TIMEZONE', direction: 'lookup', cases: ['zone'],
      call: { type: 'function', function: 'TZON_CHECK_TIMEZONE', in: { IF_TIMEZONE: 'tz' }, out: [] },
    },
    {
      ...base, id: 'tzon_sys_default', name: 'TZON_SYS_DEFAULT', direction: 'lookup',
      skip: { de: 'Schreibt die Systemzeitzone.', en: 'Writes the system time zone.' },
    },
  ],
});

test('a valid mini catalogue has no errors', () => {
  assert.deepEqual(validateApis(mini()), []);
});

test('call and skip together are refused', () => {
  const c = mini();
  c.apis[5].call = c.apis[0].call;
  assert.ok(has(validateApis(c), 'apis[5]', 'exactly one of call or skip'));
  delete c.apis[5].call;
  delete c.apis[5].skip;
  assert.ok(has(validateApis(c), 'apis[5]', 'exactly one of call or skip'));
});

test('an unknown role in in is refused with its name', () => {
  const c = mini();
  c.apis[0].call.in.I_DATLO = 'local_datum';
  assert.ok(has(validateApis(c), 'apis[0].call.in.I_DATLO', 'local_datum'));
  c.apis[0].call.in.I_DATLO = { const: 5 };
  assert.ok(has(validateApis(c), 'apis[0].call.in.I_DATLO'));
});

test('skip without en is refused', () => {
  const c = mini();
  delete c.apis[5].skip.en;
  assert.ok(has(validateApis(c), 'apis[5].skip.en'));
});

test('a duplicate id is refused', () => {
  const c = mini();
  c.apis[1].id = c.apis[0].id;
  assert.ok(has(validateApis(c), 'apis[1].id', 'duplicate'));
  c.apis[1].id = 'Bad-Id';
  assert.ok(has(validateApis(c), 'apis[1].id'));
});

test('systems must be a non-empty subset of r3 and s4', () => {
  const c = mini();
  c.apis[0].systems = [];
  assert.ok(has(validateApis(c), 'apis[0].systems'));
  c.apis[0].systems = ['r3', 'bw'];
  assert.ok(has(validateApis(c), 'apis[0].systems'));
});

test('kind and direction use the values of a run', () => {
  const c = mini();
  c.apis[0].kind = 'report';
  c.apis[1].direction = 'sideways';
  const errs = validateApis(c);
  assert.ok(has(errs, 'apis[0].kind'));
  assert.ok(has(errs, 'apis[1].direction'));
});

// The two refusals: a /…/ namespace that is not SAP's, and a Z/Y customer name.
const NS = 'namespace not allowed';
const CUSTOMER = 'customer name (Z/Y) not allowed';

test('a name from a non-SAP namespace is refused', () => {
  const c = mini();
  c.apis[0].name = '/ABC/CONVERT';
  c.apis[0].call.function = '/ABC/CONVERT';
  c.apis[1].call.class = '/ABC/CL_X';
  c.apis[1].name = '/ABC/CL_X=>ADD';
  const errs = validateApis(c);
  assert.ok(has(errs, 'apis[0].name', NS));
  assert.ok(has(errs, 'apis[0].call.function', NS));
  assert.ok(has(errs, 'apis[1].call.class', NS));
  assert.ok(!has(errs, CUSTOMER));
});

test('every namespace segment of a name is checked, in any case', () => {
  const c = mini();
  c.apis[2].name = 'CONVERT via /abc/helper';
  c.apis[1].call.method = 'ADD';
  c.apis[1].name = 'CL_ABAP_TSTMP=>ADD';
  c.apis[3].name = 'GET /SAPAPO/X and /Abc/Y';
  const errs = validateApis(c);
  assert.ok(has(errs, 'apis[2].name', NS, '/abc/'));
  assert.ok(has(errs, 'apis[3].name', NS, '/Abc/'));
  assert.ok(!has(errs, 'apis[3].name', '/SAPAPO/'));
});

test('a package from a non-SAP namespace or a Z/Y package is refused', () => {
  const c = mini();
  c.apis[0].package = '/ABC/TOOLS';
  c.apis[1].package = 'ZTOOLS';
  c.apis[2].package = '$ZEITZONEN';
  const errs = validateApis(c);
  assert.ok(has(errs, 'apis[0].package', NS));
  assert.ok(has(errs, 'apis[1].package', CUSTOMER));
  assert.ok(has(errs, 'apis[2].package', CUSTOMER));
});

test('SAP namespaces are allowed', () => {
  const c = mini();
  c.apis[0].name = '/SCWM/X';
  c.apis[0].call.function = '/SCWM/X';
  c.apis[0].package = '/SCWM/BASE';
  assert.deepEqual(validateApis(c), []);
});

test('Z and Y names are refused, except own adapter classes', () => {
  const c = mini();
  c.apis[0].name = 'Z_CONVERT';
  c.apis[0].call.function = 'Z_CONVERT';
  c.apis[1].call.class = 'ycl_other';
  c.apis[1].call.method = 'ZADD';
  const errs = validateApis(c);
  assert.ok(has(errs, 'apis[0].name', CUSTOMER));
  assert.ok(has(errs, 'apis[0].call.function', CUSTOMER));
  assert.ok(has(errs, 'apis[1].call.class', CUSTOMER));
  assert.ok(has(errs, 'apis[1].call.method', CUSTOMER));
  assert.ok(!has(errs, NS));
  assert.ok(!has(errs, 'apis[2]'));
});

test('ZCL_TZM_ is allowed only as the class of an adapter', () => {
  const c = mini();
  c.apis[1].call.class = 'ZCL_TZM_A_ADD';
  c.apis[1].name = 'ZCL_TZM_A_ADD=>ADD';
  c.apis[2].name = 'ZCL_TZM_A_CONVERT_TSTMP';
  const errs = validateApis(c);
  assert.ok(has(errs, 'apis[1].call.class', CUSTOMER));
  assert.ok(has(errs, 'apis[1].name', CUSTOMER));
  assert.ok(has(errs, 'apis[2].name', CUSTOMER));
  assert.ok(!has(errs, 'apis[2].call.class'));
});

test('the name of a function or method call is the called object', () => {
  const c = mini();
  c.apis[0].name = 'IB_CONVERT_INTO_TIMESTAMP_X';
  c.apis[1].name = 'CL_ABAP_TSTMP=>SUBTRACT';
  c.apis[2].name = 'anything for an adapter';
  const errs = validateApis(c);
  assert.ok(has(errs, 'apis[0].name', 'IB_CONVERT_INTO_TIMESTAMP'));
  assert.ok(has(errs, 'apis[1].name', 'CL_ABAP_TSTMP=>ADD'));
  assert.ok(!has(errs, 'apis[2]'));
});

test('released_cloud may be true, false or null (unknown)', () => {
  const c = mini();
  c.apis[0].released_cloud = null;
  assert.deepEqual(validateApis(c), []);
  c.apis[0].released_cloud = 'yes';
  assert.ok(has(validateApis(c), 'apis[0].released_cloud'));
});

test('a run may record released_cloud as null (unknown)', () => {
  const part = JSON.parse(readFileSync(path.join(fx, 'laeufe', 'r3', '1.json'), 'utf8'));
  part.apis[0].released_cloud = null;
  assert.deepEqual(validatePart(part, null), []);
  part.apis[0].released_cloud = 'yes';
  assert.ok(has(validatePart(part, null), 'released_cloud'));
});

test('a mandatory dst parameter is declared with required', () => {
  const c = mini();
  c.apis[1].call.in.LOC_DST = 'dst';
  c.apis[1].call.required = ['dst'];
  assert.deepEqual(validateApis(c), []);
  c.apis[1].call.required = ['tz_type'];
  assert.ok(has(validateApis(c), 'apis[1].call.required', 'tz_type'));
  c.apis[1].call.required = ['local_date'];
  assert.ok(has(validateApis(c), 'apis[1].call.required', 'local_date'));
});

test('a call that needs nothing must be limited by query or cases', () => {
  const c = mini();
  delete c.apis[3].query;
  assert.ok(has(validateApis(c), 'apis[3]', 'applies to every variant'));
  delete c.apis[4].cases;
  assert.ok(has(validateApis(c), 'apis[4]', 'applies to every variant'));
});

test('adapters carry needs, functions and methods carry in and out', () => {
  const c = mini();
  delete c.apis[2].call.needs;
  c.apis[0].call.needs = ['local_date'];
  delete c.apis[1].call.out;
  const errs = validateApis(c);
  assert.ok(has(errs, 'apis[2].call.needs', 'missing'));
  assert.ok(has(errs, 'apis[0].call.needs', 'unknown key'));
  assert.ok(has(errs, 'apis[1].call.out', 'missing'));
});

test('query must be a known query and cases known cases', () => {
  const c = mini();
  c.apis[3].query = 'tomorrow';
  c.apis[4].cases = ['nope'];
  const errs = validateApis(c, new Map([['zone', {}]]));
  assert.ok(has(errs, 'apis[3].query'));
  assert.ok(has(errs, 'apis[4].cases', 'nope'));
});

test('an empty cases list is refused, so applies() and ABAP cannot read it differently', () => {
  const c = mini();
  c.apis[4].cases = [];
  assert.ok(has(validateApis(c), 'apis[4].cases', 'non-empty'));
});

test('a top-level needs is refused: needs come only from the call (needsOf)', () => {
  const c = mini();
  c.apis[0].needs = ['local_date'];
  assert.ok(has(validateApis(c), 'apis[0].needs', 'unknown key'));
});

function withTempData(fn) {
  const dir = mkdtempSync(path.join(tmpdir(), 'zeitzonen-apis-'));
  try {
    cpSync(fx, dir, { recursive: true });
    fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test('validateDir checks apis.json', () => {
  withTempData((dir) => {
    const file = path.join(dir, 'apis.json');
    const c = JSON.parse(readFileSync(file, 'utf8'));
    c.apis[0].kind = 'report';
    writeFileSync(file, JSON.stringify(c));
    assert.ok(has(validateDir(dir), 'apis.json', 'kind'));
  });
});

test('validateDir refuses an api both skipped and in not_measured', () => {
  withTempData((dir) => {
    const file = path.join(dir, 'apis.json');
    const c = JSON.parse(readFileSync(file, 'utf8'));
    const rec = JSON.parse(readFileSync(path.join(dir, 'empfehlungen.json'), 'utf8'));
    const skipped = c.apis.find((a) => a.skip);
    rec.not_measured.push({ api: skipped.id, reason: { de: 'x', en: 'x' } });
    writeFileSync(path.join(dir, 'empfehlungen.json'), JSON.stringify(rec));
    assert.ok(has(validateDir(dir), skipped.id, 'not_measured'));
  });
});

test('the real catalogue is valid', () => {
  const data = path.join(here, '..', '..', 'data');
  assert.deepEqual(validateDir(data), []);
});

test('every call of the real catalogue applies to some variant, and none to every variant', () => {
  const data = path.join(here, '..', '..', 'data');
  const { apis } = JSON.parse(readFileSync(path.join(data, 'apis.json'), 'utf8'));
  const { cases } = JSON.parse(readFileSync(path.join(data, 'faelle.json'), 'utf8'));
  const pairs = cases.flatMap((c) => c.variants.map((v) => [c, v]));
  for (const api of apis.filter((a) => a.call)) {
    const n = pairs.filter(([c, v]) => applies(api, c, v)).length;
    assert.ok(n > 0 && n < pairs.length, `${api.id} applies to ${n} of ${pairs.length}`);
  }
});

test('types names the type of a parameter of in or out', () => {
  const c = mini();
  c.apis[1].call.types = { TSTMP: 'TIMESTAMP', RESULT: 'TZNTSTMPS' };
  assert.deepEqual(validateApis(c), []);
  c.apis[1].call.types = { TZONREF: 'TZONREF-TSTAMPS' };
  assert.ok(has(validateApis(c), 'types.TZONREF', 'named in in or out'));
});

test('types must be a non-empty object of type names, only for function and method', () => {
  const c = mini();
  c.apis[1].call.types = {};
  assert.ok(has(validateApis(c), 'call.types', 'non-empty'));
  c.apis[1].call.types = { TSTMP: 'timestamp' };
  assert.ok(has(validateApis(c), 'types.TSTMP', 'type must be'));
  c.apis[1].call.types = { TSTMP: 'ZMY_TYPE' };
  assert.ok(has(validateApis(c), 'types.TSTMP', 'customer name'));
  c.apis[2].call.types = { X: 'TIMESTAMP' };
  assert.ok(has(validateApis(c), 'apis[2].call', 'types'));
});

test('note is optional, de and en, and not allowed with skip', () => {
  const c = mini();
  c.apis[0].note = { de: 'Der Offset ist fest.', en: 'The offset is fixed.' };
  assert.deepEqual(validateApis(c), []);
  delete c.apis[0].note.en;
  assert.ok(has(validateApis(c), 'apis[0].note.en'));
  c.apis[5].note = { de: 'x', en: 'x' };
  assert.ok(has(validateApis(c), 'apis[5].note', 'not allowed with skip'));
});
