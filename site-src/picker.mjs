// The picker of the home page as a pure model: free date/time input -> what
// every matching API answers. Runs unchanged in the browser and in Node: only
// relative imports of other such modules, no DOM access (home.mjs renders).
//
// pickerModel(input, casesJson, lang) -> {
//   title, reason, status: { type: 'E'|'W'|'S', text }, nonexistent,
//   blocks: [ { heading, note, case, variant?, representative, instantUtc?,
//               columns: [ { label, sub? } ], rows, measuredOn } ],
//   rows: every block's rows in order, each { block, api, name, kind, direction,
//         cells: [ { run?, text, differs, notMeasured, lines, onlyOn? } ] },
//   noApis, noApisText }
//
// One block per candidate of matchCase: two for an offset-less local time in
// the repeated October hour (first and second pass), never a silent choice.
//
// Which APIs are rows (the direction rule):
//   - local time without an offset   -> APIs with direction local-to-utc
//   - UTC (Z)                         -> APIs with direction utc-to-local
//   - local time with an offset       -> both: it names the local time and
//                                        the instant at once
// Lookup and arithmetic APIs do not convert the given instant between German
// time and UTC; their results stay on the API and case pages.
//
// Which results a block shows: the candidate's variant when the input is
// exactly a catalogue input; otherwise (another year or minute of the same
// kind) the case's representative variant, and the block's note says so
// once (the heading stays short: reading, UTC time, case).
// The representative is the first time variant of the case with the same
// input form (offset-less local, with offset, UTC), else its first time
// variant.
import { matchCase } from './match-case.mjs';
import { runLabels, columnLayout, cellEntries, entryText, matrixCell, fill } from './result-cells.mjs';

const FIRST_YEAR = 1996;
const LAST_YEAR = 2099;

const TEXT = {
  empty: {
    de: 'Bitte einen Zeitpunkt eingeben, z. B. 2026-10-25 02:30',
    en: 'Please enter an instant, e.g. 2026-10-25 02:30',
  },
  invalid: { de: 'Eingabe „{0}“ nicht verstanden', en: 'Input “{0}” not understood' },
  gap: { de: 'Die Ortszeit {0} gibt es nicht', en: 'The local time {0} does not exist' },
  twice: { de: 'Ortszeit {0} doppelt – zwei Lesarten', en: 'Local time {0} occurs twice – two readings' },
  rules: {
    de: '{0}: außerhalb 1996–2099 können SAPs Regeln abweichen',
    en: '{0}: outside 1996–2099 SAP’s rules may differ',
  },
  unique: { de: 'Eindeutig: {0}', en: 'Unambiguous: {0}' },
  first: { de: 'Erstes Mal (Sommerzeit, MESZ) = {0}', en: 'First time (summer time, CEST) = {0}' },
  second: { de: 'Zweites Mal (Winterzeit, MEZ) = {0}', en: 'Second time (winter time, CET) = {0}' },
  gapBlock: {
    de: 'Was jede API trotzdem antwortet',
    en: 'What each API answers anyway',
  },
  instantBlock: { de: 'Zeitpunkt {0}', en: 'Instant {0}' },
  caseOnly: { de: 'Fall „{0}“', en: 'Case “{0}”' },
  exampleNote: {
    de: 'Gezeigt am Beispiel der Variante „{0}“ ({1}): Gemessen ist dieser Fall an einem anderen Zeitpunkt. Gleichartige Zeitpunkte verhalten sich gleich, solange dieselben Regeln gelten.',
    en: 'Shown with the example of variant “{0}” ({1}): this case is measured at another instant. Instants of the same kind behave alike as long as the same rules apply.',
  },
  noVariant: {
    de: 'Dieser Fall hat im Katalog keine Variante mit Zeitpunkt-Eingabe; nichts gemessen.',
    en: 'This case has no variant with an instant input in the catalogue; nothing measured.',
  },
  unknownCase: {
    de: 'Dieser Fall steht nicht im Katalog der gezeigten Daten; nichts gemessen.',
    en: 'This case is not in the catalogue of the data shown; nothing measured.',
  },
  noApis: {
    de: 'Noch keine API mit passender Richtung gemessen ({0}).',
    en: 'No API with a matching direction measured yet ({0}).',
  },
  measuredOn: { de: 'Gemessen auf', en: 'Measured on' },
};

const DIRECTION_TEXT = {
  'local-to-utc': { de: 'Ortszeit → UTC', en: 'local time → UTC' },
  'utc-to-local': { de: 'UTC → Ortszeit', en: 'UTC → local time' },
};

const tx = (key, lang, ...args) => fill(TEXT[key][lang], ...args);

// ---------------------------------------------------------------- input form

const OFFSET = /(Z|[+-]\d{2}(?::?\d{2})?)$/i;
const TIME_PART = /^\s*\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2}(?:[.,]\d+)?)?\s*/i;

// 'local' (no offset), 'offset' (+hh:mm) or 'utc' (Z), from the spelling.
export function inputForm(input) {
  const s = String(input ?? '').trim();
  const rest = s.replace(TIME_PART, '');
  const m = OFFSET.exec(rest);
  if (!m || rest !== m[0]) return 'local';
  return m[1].toUpperCase() === 'Z' ? 'utc' : 'offset';
}

const DIRECTIONS_OF = {
  local: ['local-to-utc'],
  utc: ['utc-to-local'],
  offset: ['local-to-utc', 'utc-to-local'],
};

// The APIs whose direction matches the input form (see the header).
export function matchingApis(apis, input) {
  const dirs = DIRECTIONS_OF[inputForm(input)];
  return (apis ?? []).filter((a) => dirs.includes(a.direction));
}

// ---------------------------------------------------------------- variants

const isTimeVariant = (v) => v && v.inputs && !v.inputs.raw && (typeof v.inputs.local === 'string' || typeof v.inputs.utc === 'string');
const hasOffset = (s) => OFFSET.test(s);

function variantForm(v) {
  if (typeof v.inputs.local === 'string') return hasOffset(v.inputs.local) ? 'offset' : 'local';
  return 'utc';
}

function representativeVariant(c, form) {
  const timed = (c.variants ?? []).filter(isTimeVariant);
  return timed.find((v) => variantForm(v) === form) ?? timed[0];
}

// The input the value help (F4) puts into the time field for a case: the
// local spelling of its first time variant, else its UTC instant; null for a
// case without a time input.
export function representativeInput(c) {
  const v = (c?.variants ?? []).find(isTimeVariant);
  if (!v) return null;
  return typeof v.inputs.local === 'string' ? v.inputs.local : v.inputs.utc;
}

const variantInput = (v) => v.inputs.local ?? v.inputs.utc;

// ---------------------------------------------------------------- formatting

const display = (input) => String(input).trim().replace(/^(\d{4}-\d{2}-\d{2})T/i, '$1 ');
const utcText = (iso) => `${iso.slice(0, 10)} ${iso.slice(11, iso.length - 1)} UTC`;

// ---------------------------------------------------------------- model

function block(cand, i, count, ctx) {
  const { casesJson, lang, apis, labels, nonexistent, form } = ctx;
  const c = (casesJson.cases ?? []).find((x) => x.id === cand.case);
  let variant;
  let representative = false;
  let note = '';
  if (!c) {
    note = TEXT.unknownCase[lang];
  } else {
    variant = cand.variant !== undefined ? c.variants.find((v) => v.id === cand.variant) : undefined;
    if (!variant) {
      variant = representativeVariant(c, form);
      representative = Boolean(variant);
      if (!variant) note = TEXT.noVariant[lang];
    }
  }

  const name = c ? c.name[lang] : cand.case;
  // Short heading (reading, UTC time, case); the example sentence is the note.
  const what = tx('caseOnly', lang, name);
  if (representative) note = tx('exampleNote', lang, variant.name[lang], variantInput(variant));

  let lead;
  if (nonexistent) lead = TEXT.gapBlock[lang];
  else if (count === 2) lead = tx(i === 0 ? 'first' : 'second', lang, utcText(cand.instantUtc));
  else lead = tx('instantBlock', lang, cand.instantUtc ? utcText(cand.instantUtc) : display(ctx.input));

  const key = variant ? `${c.id}/${variant.id}` : null;
  const matrixCells = apis.map((a) => (key ? matrixCell(casesJson, a.id, key) : undefined));
  const cols = columnLayout(matrixCells, casesJson.measured ?? [], labels, lang);
  const runById = new Map((casesJson.measured ?? []).map((m) => [m.run, m]));
  const rows = apis.map((a, k) => ({
    block: i,
    api: a.id,
    name: a.name,
    kind: a.kind,
    direction: a.direction,
    cells: cellEntries(matrixCells[k], cols, labels, lang).map((e) => ({ ...e, text: entryText(e, lang) })),
  }));
  const measuredOn = cols.runs.length === 0
    ? ''
    : `${TEXT.measuredOn[lang]} ${cols.runs.map((r) => `${labels.get(r)}: ${runById.get(r).release}, ${runById.get(r).date}`).join('; ')}`;

  return {
    heading: `${lead}: ${what}`,
    note,
    case: cand.case,
    variant: variant ? variant.id : undefined,
    representative,
    instantUtc: cand.instantUtc,
    columns: cols.headers.map((h) => (h.run ? { label: h.label, sub: runById.get(h.run).release, run: h.run } : { label: h.label })),
    rows,
    measuredOn,
  };
}

function statusOf(input, m, lang) {
  const shownInput = display(input);
  if (m.nonexistent) return { type: 'E', text: tx('gap', lang, shownInput) };
  if (m.candidates.length === 2) return { type: 'W', text: tx('twice', lang, shownInput) };
  const year = Number(String(input).trim().slice(0, 4));
  if (year < FIRST_YEAR || year > LAST_YEAR) return { type: 'W', text: tx('rules', lang, shownInput) };
  const cand = m.candidates[0];
  const at = cand && cand.instantUtc ? `${shownInput} = ${utcText(cand.instantUtc)}` : shownInput;
  return { type: 'S', text: tx('unique', lang, at) };
}

export function pickerModel(input, casesJson, lang) {
  const raw = String(input ?? '');
  const empty = { reason: '', nonexistent: false, blocks: [], rows: [], noApis: false, noApisText: '' };
  if (raw.trim() === '') {
    const text = TEXT.empty[lang];
    return { ...empty, title: text, status: { type: 'E', text } };
  }
  const m = matchCase(raw, casesJson);
  if (m.candidates.length === 0 && !m.nonexistent) {
    const text = tx('invalid', lang, raw.trim());
    return { ...empty, title: text, reason: m.reason[lang], status: { type: 'E', text } };
  }

  const form = inputForm(raw);
  const apis = matchingApis(casesJson.apis, raw);
  const labels = runLabels(casesJson.measured ?? []);
  const ctx = { casesJson, lang, apis, labels, nonexistent: m.nonexistent, form, input: raw };
  const blocks = m.candidates.map((cand, i) => block(cand, i, m.candidates.length, ctx));
  const status = statusOf(raw, m, lang);
  const dirs = DIRECTIONS_OF[form].map((d) => DIRECTION_TEXT[d][lang]).join(', ');
  return {
    title: status.text,
    reason: m.reason[lang],
    status,
    nonexistent: m.nonexistent,
    blocks,
    rows: blocks.flatMap((b) => b.rows),
    noApis: apis.length === 0,
    noApisText: apis.length === 0 ? tx('noApis', lang, dirs) : '',
  };
}
