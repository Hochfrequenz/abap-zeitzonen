// Maps a free date/time input to the named case of the catalogue and says why.
// Runs unchanged in the browser and in Node: no imports, browser globals only.
//
// German time follows the EU rule (summer time from 01:00 UTC on the last
// Sunday of March to 01:00 UTC on the last Sunday of October), valid here for
// 1996-2099. Earlier inputs go to the case historisch; later ones are matched
// with the same rule and a warning.
//
// Candidates carry no instantUtc/reading when the instant is not determined:
// a local time in the missing March hour, or an offset-less input before 1996.
// Before 1996 candidates never carry a reading, because the German rules of
// that time are exactly what the case historisch asks about.
//
// An offset-less local time in the repeated October hour (02:00:00-02:59:59)
// always yields he-doppelt-1 (summer reading) and he-doppelt-2 (winter
// reading), never he-umschalt: the umschalt case is about the exact UTC
// seconds, which only an input with an offset or Z names.
//
// When the rule's case has no variant for the input, another case that pins
// exactly this input with plain time inputs is shown instead; on ties the
// first matching case in catalogue order wins. This never applies to the two
// readings of an offset-less input in the repeated hour.

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const FIRST_YEAR = 1996;
const LAST_YEAR = 2099;

// ---------------------------------------------------------------- calendar

function utcMs(y, mo0, d, h = 0, mi = 0, s = 0, ms = 0) {
  // Date.UTC maps years 0-99 to 1900-1999; setUTCFullYear does not.
  const dt = new Date(Date.UTC(2000, 0, 1, h, mi, s, ms));
  dt.setUTCFullYear(y, mo0, d);
  return dt.getTime();
}

const isLeap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
const daysInMonth = (y, m1) => [31, isLeap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m1 - 1];

// Day of month of the last Sunday: the last day minus its weekday.
function lastSunday(y, mo0) {
  const last = new Date(utcMs(y, mo0 + 1, 0));
  return last.getUTCDate() - last.getUTCDay();
}

const springSwitch = (y) => utcMs(y, 2, lastSunday(y, 2), 1);
const autumnSwitch = (y) => utcMs(y, 9, lastSunday(y, 9), 1);

function isSummer(t) {
  const y = new Date(t).getUTCFullYear();
  return t >= springSwitch(y) && t < autumnSwitch(y);
}

function parts(t) {
  const d = new Date(t);
  return {
    y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(),
    h: d.getUTCHours(), mi: d.getUTCMinutes(), s: d.getUTCSeconds(), ms: d.getUTCMilliseconds(),
  };
}

const offsetMinutes = (t) => (isSummer(t) ? 120 : 60);
const germanParts = (t) => parts(t + offsetMinutes(t) * MINUTE);
const sameDate = (a, b) => a.y === b.y && a.m === b.m && a.d === b.d;

// ---------------------------------------------------------------- formatting

const pad = (n, w = 2) => String(n).padStart(w, '0');

function isoUtc(t) {
  const s = new Date(t).toISOString();
  return s.endsWith('.000Z') ? `${s.slice(0, -5)}Z` : s;
}

function fmtOffset(min) {
  const a = Math.abs(min);
  return `${min < 0 ? '-' : '+'}${pad(Math.floor(a / 60))}:${pad(a % 60)}`;
}

const dateDe = (p) => `${pad(p.d)}.${pad(p.m)}.${pad(p.y, 4)}`;
const dateEn = (p) => `${pad(p.y, 4)}-${pad(p.m)}-${pad(p.d)}`;
function clock(p) {
  const base = `${pad(p.h)}:${pad(p.mi)}`;
  if (p.ms) return `${base}:${pad(p.s)}.${pad(p.ms, 3)}`;
  return p.s ? `${base}:${pad(p.s)}` : base;
}
const utcClock = (t) => `${clock(parts(t))} UTC`;

// ---------------------------------------------------------------- input

const INPUT =
  /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2})(?:[.,](\d{1,9}))?)?\s*(Z|[+-]\d{2}(?::?\d{2})?)?$/i;

function parseInput(input) {
  if (typeof input !== 'string') return null;
  const mm = INPUT.exec(input.trim());
  if (!mm) return null;
  const [y, mo, d, h, mi] = mm.slice(1, 6).map(Number);
  const s = mm[6] === undefined ? 0 : Number(mm[6]);
  const ms = mm[7] === undefined ? 0 : Number(mm[7].padEnd(3, '0').slice(0, 3));
  if (mo < 1 || mo > 12 || d < 1 || d > daysInMonth(y, mo) || h > 23 || mi > 59 || s > 59) return null;
  let offset = null;
  if (mm[8] !== undefined) {
    if (mm[8].toUpperCase() === 'Z') {
      offset = 0;
    } else {
      const digits = mm[8].slice(1).replace(':', '');
      const oh = Number(digits.slice(0, 2));
      const om = digits.length > 2 ? Number(digits.slice(2)) : 0;
      if (om > 59 || oh * 60 + om > 18 * 60) return null;
      offset = (mm[8][0] === '-' ? -1 : 1) * (oh * 60 + om);
    }
  }
  return {
    y, offset,
    zulu: offset === 0 && mm[8].toUpperCase() === 'Z',
    wall: utcMs(y, mo - 1, d, h, mi, s, ms),
    local: { y, m: mo, d, h, mi, s, ms },
    // Same spelling as offset-less local inputs in the catalogue.
    localString: `${pad(y, 4)}-${pad(mo)}-${pad(d)}T${pad(h)}:${pad(mi)}:${pad(s)}${ms ? `.${pad(ms, 3)}` : ''}`,
  };
}

// An offset-less German local time: every instant whose German offset turns it
// into that wall-clock time. Two in the repeated October hour, none in the
// missing March hour.
function resolveLocal(wall) {
  const out = [];
  const summer = wall - 2 * HOUR;
  const winter = wall - HOUR;
  if (isSummer(summer)) out.push(summer);
  if (!isSummer(winter)) out.push(winter);
  return out;
}

// ---------------------------------------------------------------- catalogue

function caseList(cases) {
  if (Array.isArray(cases)) return cases;
  if (cases && Array.isArray(cases.cases)) return cases.cases;
  return [];
}

const isTimeVariant = (v) => v && v.inputs && !v.inputs.raw;
// Same offset forms as the input parser: Z, ±HH, ±HHMM, ±HH:MM after the time.
const hasOffset = (s) => /T\d{2}:\d{2}(?::\d{2}(?:[.,]\d+)?)?\s*(Z|[+-]\d{2}(?::?\d{2})?)$/i.test(s);

// The variant of one case that is exactly this input: an offset-less local
// spelling first (e.g. he-doppelt-1/ohne-offset), then the UTC instant.
function findVariant(c, t, localString) {
  const variants = (c && Array.isArray(c.variants) ? c.variants : []).filter(isTimeVariant);
  if (localString !== undefined) {
    const v = variants.find((x) => typeof x.inputs.local === 'string' && !hasOffset(x.inputs.local)
      && x.inputs.local === localString);
    if (v) return v.id;
  }
  if (t !== undefined) {
    const v = variants.find((x) => typeof x.inputs.utc === 'string' && Date.parse(x.inputs.utc) === t);
    if (v) return v.id;
  }
  return undefined;
}

// Another case of the catalogue that pins exactly this input with plain time
// inputs, no raw ABAP values (e.g. fr-2024-monatsende, historisch, rand).
function findPinned(list, t, localString, exceptId) {
  for (const c of list) {
    if (c.id === exceptId) continue;
    const v = findVariant(c, t, localString);
    if (v !== undefined) return { case: c.id, variant: v };
  }
  return null;
}

function representativeYear(c) {
  for (const v of (c && Array.isArray(c.variants) ? c.variants : []).filter(isTimeVariant)) {
    const s = v.inputs.utc ?? v.inputs.local;
    if (typeof s === 'string' && /^\d{4}-/.test(s)) return Number(s.slice(0, 4));
  }
  return undefined;
}

function caseName(list, id) {
  const c = list.find((x) => x.id === id);
  return c && c.name ? c.name : { de: id, en: id };
}

// ---------------------------------------------------------------- rules

// The case kind for one instant (1996 and later), in rule order.
function classify(t) {
  const L = germanParts(t);
  const U = parts(t);
  if (L.m === 3 && L.d === lastSunday(L.y, 2)) {
    const sw = springSwitch(L.y);
    if (t === sw - SECOND) return { id: 'fr-umschalt', L, U, which: 'vor' };
    if (t === sw) return { id: 'fr-umschalt', L, U, which: 'nach' };
    return { id: t < sw ? 'fr-vor-2' : 'fr-nach-3', L, U };
  }
  if (L.m === 10 && L.d === lastSunday(L.y, 9)) {
    const sw = autumnSwitch(L.y);
    if (t === sw - SECOND) return { id: 'he-umschalt', L, U, which: 'vor' };
    if (t === sw) return { id: 'he-umschalt', L, U, which: 'nach' };
    if (t < sw - HOUR) return { id: 'he-vor-2', L, U };
    if (t < sw) return { id: 'he-doppelt-1', L, U };
    if (t < sw + HOUR) return { id: 'he-doppelt-2', L, U };
    return { id: 'he-nach-3', L, U };
  }
  if (U.m === 12 && U.d === 31 && L.m === 1 && L.d === 1) return { id: 'silvester', L, U };
  if (isLeap(U.y) && U.m === 2 && (U.d === 28 || U.d === 29)
    && ((L.m === 2 && L.d === 29) || (L.m === 3 && L.d === 1))) return { id: 'schalttag', L, U };
  if (!sameDate(L, U)) {
    if (U.m === 3 && U.d === lastSunday(U.y, 2)) return { id: 'fr-abend', L, U };
    if (U.m === 10 && U.d === lastSunday(U.y, 9)) return { id: 'he-abend', L, U };
    return { id: isSummer(t) ? 'abend-sommer' : 'abend-winter', L, U };
  }
  return { id: isSummer(t) ? 'sommer' : 'winter', L, U };
}

// ---------------------------------------------------------------- texts

const CET = { de: 'Winterzeit (MEZ, +01:00)', en: 'winter time (CET, +01:00)' };
const CEST = { de: 'Sommerzeit (MESZ, +02:00)', en: 'summer time (CEST, +02:00)' };

function caseText(k, t) {
  const { L, U } = k;
  const lt = clock(L);
  const z = isSummer(t) ? CEST : CET;
  switch (k.id) {
    case 'fr-vor-2':
      return {
        de: `Am ${dateDe(L)} wird die Uhr um 02:00 auf 03:00 vorgestellt; ${lt} liegt davor, in der ${CET.de}.`,
        en: `On ${dateEn(L)} clocks go forward from 02:00 to 03:00; ${lt} is before that, in ${CET.en}.`,
      };
    case 'fr-nach-3':
      return {
        de: `Am ${dateDe(L)} wird die Uhr um 02:00 auf 03:00 vorgestellt; ${lt} liegt danach, in der ${CEST.de}.`,
        en: `On ${dateEn(L)} clocks go forward from 02:00 to 03:00; ${lt} is after that, in ${CEST.en}.`,
      };
    case 'fr-umschalt':
      return k.which === 'vor'
        ? { de: `${utcClock(t)} am ${dateDe(L)} ist die letzte Sekunde der Winterzeit (01:59:59 MEZ).`,
          en: `${utcClock(t)} on ${dateEn(L)} is the last second of winter time (01:59:59 CET).` }
        : { de: `${utcClock(t)} am ${dateDe(L)} ist die erste Sekunde der Sommerzeit (03:00:00 MESZ).`,
          en: `${utcClock(t)} on ${dateEn(L)} is the first second of summer time (03:00:00 CEST).` };
    case 'he-vor-2':
      return {
        de: `Am ${dateDe(L)} wird die Uhr um 03:00 auf 02:00 zurückgestellt; ${lt} liegt vor der doppelten Stunde, in der ${CEST.de}.`,
        en: `On ${dateEn(L)} clocks go back from 03:00 to 02:00; ${lt} is before the repeated hour, in ${CEST.en}.`,
      };
    case 'he-doppelt-1':
      return {
        de: `Am ${dateDe(L)} gibt es 02:00–02:59 zweimal; ${lt} (${utcClock(t)}) ist der erste Durchlauf, noch in der ${CEST.de}.`,
        en: `On ${dateEn(L)} 02:00–02:59 happens twice; ${lt} (${utcClock(t)}) is the first pass, still in ${CEST.en}.`,
      };
    case 'he-doppelt-2':
      return {
        de: `Am ${dateDe(L)} gibt es 02:00–02:59 zweimal; ${lt} (${utcClock(t)}) ist der zweite Durchlauf, schon in der ${CET.de}.`,
        en: `On ${dateEn(L)} 02:00–02:59 happens twice; ${lt} (${utcClock(t)}) is the second pass, already in ${CET.en}.`,
      };
    case 'he-nach-3':
      return {
        de: `Am ${dateDe(L)} wird die Uhr um 03:00 auf 02:00 zurückgestellt; ${lt} liegt nach der doppelten Stunde, in der ${CET.de}.`,
        en: `On ${dateEn(L)} clocks go back from 03:00 to 02:00; ${lt} is after the repeated hour, in ${CET.en}.`,
      };
    case 'he-umschalt':
      return k.which === 'vor'
        ? { de: `${utcClock(t)} am ${dateDe(L)} ist die letzte Sekunde der Sommerzeit (02:59:59 MESZ).`,
          en: `${utcClock(t)} on ${dateEn(L)} is the last second of summer time (02:59:59 CEST).` }
        : { de: `${utcClock(t)} am ${dateDe(L)} ist die erste Sekunde der Winterzeit (02:00:00 MEZ).`,
          en: `${utcClock(t)} on ${dateEn(L)} is the first second of winter time (02:00:00 CET).` };
    case 'silvester':
      return {
        de: `In UTC ist noch der ${dateDe(U)}, in deutscher Zeit schon der ${dateDe(L)}: Tag, Monat und Jahr wechseln.`,
        en: `In UTC it is still ${dateEn(U)}, in German time already ${dateEn(L)}: day, month and year change.`,
      };
    case 'schalttag':
      return {
        de: `${U.y} ist ein Schaltjahr; in UTC ist der ${dateDe(U)}, in deutscher Zeit der ${dateDe(L)}, der 29.02. ist beteiligt.`,
        en: `${U.y} is a leap year; in UTC it is ${dateEn(U)}, in German time ${dateEn(L)}, so 29 February is involved.`,
      };
    case 'fr-abend':
    case 'he-abend':
      return {
        de: `In UTC ist noch der Umstellungstag ${dateDe(U)}, in deutscher Zeit schon der ${dateDe(L)}, mit ${z.de}.`,
        en: `In UTC it is still the switch day ${dateEn(U)}, in German time already ${dateEn(L)}, in ${z.en}.`,
      };
    case 'abend-sommer':
    case 'abend-winter':
      return {
        de: `In UTC ist der ${dateDe(U)}, in deutscher Zeit (${z.de}) schon der ${dateDe(L)}.`,
        en: `In UTC it is ${dateEn(U)}, in German time (${z.en}) already ${dateEn(L)}.`,
      };
    default:
      return {
        de: `Gewöhnlicher Zeitpunkt in der ${z.de}; deutsches Datum und UTC-Datum sind gleich.`,
        en: `An ordinary instant in ${z.en}; the German date and the UTC date are the same.`,
      };
  }
}

const INVALID = {
  de: 'Eingabe nicht verstanden. Erwartet wird ein gültiges Datum mit Uhrzeit, z. B. 2026-10-25T02:30, '
    + 'wahlweise mit Offset (+01:00, +02:00) oder Z für UTC.',
  en: 'Input not understood. Expected a valid date and time such as 2026-10-25T02:30, '
    + 'optionally with an offset (+01:00, +02:00) or Z for UTC.',
};

const HISTORIC = {
  de: `Vor ${FIRST_YEAR} galten in Deutschland andere Sommerzeitregeln (bis 1995 Ende im September, vor 1980 keine `
    + 'Sommerzeit). SAPs Regeln für solche Zeitpunkte können abweichen; siehe den Fall „historisch“.',
  en: `Before ${FIRST_YEAR} Germany had other summer time rules (until 1995 it ended in September, before 1980 there `
    + 'was none). SAP’s rules for such instants may differ; see the case “historisch”.',
};

const HISTORIC_LOCAL = {
  de: 'Ohne Offset lässt sich der UTC-Zeitpunkt hier nicht sicher bestimmen; mit Offset oder Z wird er berechnet.',
  en: 'Without an offset the UTC instant cannot be determined reliably here; give an offset or Z to compute it.',
};

const FUTURE = {
  de: `Nach ${LAST_YEAR} rechnet diese Zuordnung mit der heutigen EU-Regel weiter; SAPs Regeln können abweichen `
    + '(wie Regeln je nach Zeitraum wechseln, zeigt der Fall „historisch“).',
  en: `After ${LAST_YEAR} this mapping keeps applying today’s EU rule; SAP’s rules may differ `
    + '(the case “historisch” shows how rules change over time).',
};

function ambiguousText(p, instants) {
  const [a, b] = instants;
  return {
    de: `Die Ortszeit ${clock(p.local)} gibt es am ${dateDe(p.local)} zweimal: zuerst in der ${CEST.de} = ${utcClock(a)}, `
      + `dann in der ${CET.de} = ${utcClock(b)}. Ohne Offset ist offen, welche gemeint ist; beide Lesarten werden gezeigt.`,
    en: `The local time ${clock(p.local)} occurs twice on ${dateEn(p.local)}: first in ${CEST.en} = ${utcClock(a)}, `
      + `then in ${CET.en} = ${utcClock(b)}. Without an offset either may be meant; both readings are shown.`,
  };
}

function gapText(p) {
  return {
    de: `Die Ortszeit ${clock(p.local)} gibt es am ${dateDe(p.local)} nicht: Um 02:00 MEZ springt die Uhr direkt auf `
      + '03:00 MESZ. Es gibt keinen UTC-Zeitpunkt dazu.',
    en: `The local time ${clock(p.local)} does not exist on ${dateEn(p.local)}: at 02:00 CET clocks jump straight to `
      + '03:00 CEST. There is no UTC instant for it.',
  };
}

function offsetText(given, german) {
  return {
    de: `Der angegebene Offset ${fmtOffset(given)} ist zu diesem Zeitpunkt nicht der deutsche (${fmtOffset(german)}); `
      + 'gerechnet wird mit dem angegebenen Offset.',
    en: `The given offset ${fmtOffset(given)} is not the German offset at that time (${fmtOffset(german)}); `
      + 'the given offset is used.',
  };
}

function kindText(list, id, inputYear) {
  const year = representativeYear(list.find((c) => c.id === id));
  if (year === undefined) return null;
  if (year === inputYear) {
    return {
      de: `Der Katalog zeigt den Fall an einem anderen Zeitpunkt aus ${year}; Ihre Eingabe ist ein gleichartiger Fall.`,
      en: `The catalogue shows the case at another instant in ${year}; your input is the same kind of case.`,
    };
  }
  return {
    de: `Der Katalog zeigt den Fall am Beispiel ${year}; Ihre Eingabe aus ${inputYear} ist ein gleichartiger Fall.`,
    en: `The catalogue shows the case with an example from ${year}; your input from ${inputYear} is the same kind of case.`,
  };
}

function pinnedText(list, pin) {
  const n = caseName(list, pin.case);
  return {
    de: `Genau diese Eingabe steht im Katalog im Fall „${n.de}“.`,
    en: `The catalogue has exactly this input in the case “${n.en}”.`,
  };
}

function join(texts) {
  const seen = new Set();
  const out = { de: [], en: [] };
  for (const x of texts) {
    if (!x || seen.has(x.de)) continue;
    seen.add(x.de);
    out.de.push(x.de);
    out.en.push(x.en);
  }
  return { de: out.de.join(' '), en: out.en.join(' ') };
}

// ---------------------------------------------------------------- main

// A candidate for a rule case: its variant if this is exactly a catalogue
// input, else another time case pinning exactly this input, else the kind only.
function candidateFor(list, ruleId, t, localString, notes, inputYear, allowPin = true) {
  const c = list.find((x) => x.id === ruleId);
  const variant = c ? findVariant(c, t, localString) : undefined;
  if (variant !== undefined) return { case: ruleId, variant };
  // A local spelling pins only an input without an instant (the missing hour);
  // otherwise it could name the other reading of a repeated hour.
  const pin = allowPin ? findPinned(list, t, t === undefined ? localString : undefined, ruleId) : null;
  if (pin) {
    notes.push(pinnedText(list, pin));
    return { ...pin };
  }
  notes.push(kindText(list, ruleId, inputYear));
  return { case: ruleId };
}

function historic(p, list) {
  const texts = [HISTORIC];
  if (p.offset === null) {
    const pin = findPinned(list, undefined, p.localString);
    if (pin) texts.push(pinnedText(list, pin));
    else texts.push(HISTORIC_LOCAL);
    return { candidates: [pin ?? { case: 'historisch' }], reason: join(texts), nonexistent: false };
  }
  const t = p.wall - p.offset * MINUTE;
  const pin = findPinned(list, t, undefined);
  if (pin && pin.case !== 'historisch') texts.push(pinnedText(list, pin));
  const cand = pin ?? { case: 'historisch' };
  return { candidates: [{ ...cand, instantUtc: isoUtc(t) }], reason: join(texts), nonexistent: false };
}

export function matchCase(input, cases) {
  const list = caseList(cases);
  const p = parseInput(input);
  if (!p) return { candidates: [], reason: { ...INVALID }, nonexistent: false };
  if (p.y < FIRST_YEAR) return historic(p, list);

  const lead = [];
  const notes = [];
  if (p.y > LAST_YEAR) notes.push(FUTURE);

  let instants;
  if (p.offset === null) {
    instants = resolveLocal(p.wall);
    if (instants.length === 0) {
      const cand = candidateFor(list, 'fr-luecke', undefined, p.localString, notes, p.y);
      return { candidates: [cand], reason: join([gapText(p), ...notes]), nonexistent: true };
    }
    if (instants.length === 2) lead.push(ambiguousText(p, instants));
  } else {
    const t = p.wall - p.offset * MINUTE;
    instants = [t];
    // Deliberate: +00:00 is an offset and gets the "not the German offset"
    // note; Z names UTC itself and does not.
    if (!p.zulu && p.offset !== offsetMinutes(t)) notes.push(offsetText(p.offset, offsetMinutes(t)));
  }

  const localString = p.offset === null ? p.localString : undefined;
  const candidates = instants.map((t, i) => {
    // Two instants only arise in the repeated October hour: first pass, second pass.
    const id = instants.length === 2 ? ['he-doppelt-1', 'he-doppelt-2'][i] : classify(t).id;
    if (instants.length === 1) lead.push(caseText(classify(t), t));
    // Both passes stay he-doppelt-1/-2: an exact UTC second pinned elsewhere
    // (he-umschalt) must not replace one of the two readings.
    const cand = candidateFor(list, id, t, localString, notes, p.y, instants.length === 1);
    return { ...cand, instantUtc: isoUtc(t), reading: isSummer(t) ? 'sommer' : 'winter' };
  });
  return { candidates, reason: join([...lead, ...notes]), nonexistent: false };
}
