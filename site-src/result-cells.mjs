// Result cells as data: the summary of one measured result, the column rule
// and the cells of one row. Shared by the page generator (tools/render/
// results.mjs, which turns them into HTML) and the picker on the home page
// (picker.mjs). Runs unchanged in the browser and in Node: no imports.

// Texts of the cells, in German and English (re-exported by tools/i18n.mjs).
export const CELL_TEXT = {
  notMeasured: { de: 'nicht gemessen', en: 'not measured' },
  notOnSystem: { de: 'auf diesem System nicht vorhanden', en: 'not available on this system' },
  differs: { de: 'weicht ab', en: 'differs' },
  deviates: { de: 'weicht von vergleichbaren APIs ab', en: 'differs from comparable APIs' },
  deviatesMajority: { de: 'Mehrheit', en: 'Majority' },
  deviatesMore: { de: '+{0} weitere', en: '+{0} more' },
  bothSystems: { de: 'beide Systeme', en: 'both systems' },
  allSystems: { de: 'alle Systeme', en: 'all systems' },
  result: { de: 'Ergebnis', en: 'Result' },
  onlyOn: { de: 'nur auf {0} gemessen', en: 'measured on {0} only' },
  outcomeNoOutput: { de: 'Wert ohne Ausgabe', en: 'Value without output' },
  outcomeException: { de: 'Ausnahme', en: 'Exception' },
  outcomeDump: { de: 'Laufzeitfehler', en: 'Runtime error' },
  outcomeNotApplicable: { de: 'nicht anwendbar', en: 'not applicable' },
  unchanged: { de: 'unverändert', en: 'unchanged' },
};

// Product label of a run, from system.product.
export const PRODUCTS = { ERP: 'R/3', 'S/4HANA': 'S/4HANA' };

// Fills {0}, {1}, … in one pass: arguments are inserted literally, so neither
// replacement patterns ($&, $', $`, $$) nor placeholders inside an argument
// are ever interpreted.
export const fill = (text, ...args) =>
  String(text ?? '').replace(/\{(\d+)\}/g, (_, i) => (args[Number(i)] === undefined ? '' : String(args[Number(i)])));

// Shows a raw value so that blanks and empty strings stay visible.
export function shown(value) {
  if (typeof value !== 'string') {
    return JSON.stringify(value);
  }
  return value === '' || value !== value.trim() ? `'${value}'` : value;
}

// Run id -> column label from system.product (R/3, S/4HANA). Two runs of the
// same product get their run id appended.
export function runLabels(measured) {
  const labels = new Map();
  const base = (m) => PRODUCTS[m.product] ?? m.product;
  const count = new Map();
  for (const m of measured) count.set(base(m), (count.get(base(m)) ?? 0) + 1);
  for (const m of measured) {
    labels.set(m.run, count.get(base(m)) > 1 ? `${base(m)} (${m.run})` : base(m));
  }
  return labels;
}

// The summary of one measured result as lines. Each line is
// { kind: 'outcome' | 'value' | 'unchanged', label?, values: string[] }:
// an outcome word with optional code values, one output / sy-subrc value, or
// the unchanged targets. Never empty.
export function resultLines(r, lang) {
  const lines = [];
  const outputs = Object.entries(r.outputs ?? {});
  const outcome = (key, values = []) => lines.push({ kind: 'outcome', label: CELL_TEXT[key][lang], values });
  switch (r.outcome) {
    case 'exception':
      outcome('outcomeException', [r.exception.class, ...(r.exception.textid ? [`(${r.exception.textid})`] : [])]);
      break;
    case 'dump':
      outcome('outcomeDump', [r.dump]);
      break;
    case 'not-applicable':
      outcome('outcomeNotApplicable');
      break;
    case 'value':
      if (outputs.length === 0) outcome('outcomeNoOutput');
      break;
    default:
      break;
  }
  for (const [k, v] of outputs) lines.push({ kind: 'value', values: [`${k} = ${shown(v)}`] });
  if ('sy_subrc' in r) {
    const exc = r.fm_exception ? ` (${r.fm_exception})` : '';
    lines.push({ kind: 'value', values: [`sy-subrc ${r.sy_subrc}${exc}`] });
  }
  if (r.message) lines.push({ kind: 'value', values: [`${r.message.id} ${r.message.number} (${r.message.type})`] });
  if ((r.unchanged ?? []).length > 0) {
    lines.push({ kind: 'unchanged', label: CELL_TEXT.unchanged[lang], values: [...r.unchanged] });
  }
  if (lines.length === 0) lines.push({ kind: 'outcome', label: String(r.outcome), values: [] });
  return lines;
}

// One line as plain text.
export function lineText(line) {
  if (line.kind === 'unchanged') return `${line.label}: ${line.values.join(', ')}`;
  return [line.label, ...line.values].filter((x) => x !== undefined).join(' ');
}

// The matrix cell of one api and one case/variant key, with the runs in which
// the api does not exist added as `absent` (casesJson.absent: run -> api ids).
// An api that was never measured has no matrix cell; it gets an empty one when
// it is absent somewhere. Returns undefined when there is nothing to show.
export function matrixCell(casesJson, apiId, key) {
  const cell = key ? casesJson.matrix?.[apiId]?.[key] : undefined;
  const absent = Object.entries(casesJson.absent ?? {}).filter(([, ids]) => ids.includes(apiId)).map(([run]) => run);
  if (absent.length === 0) return cell;
  return { runs: {}, differs: false, ...cell, absent };
}

// Runs that appear in any of the cells (measured or absent), in the order of `measured`.
function runsOf(cells, measured) {
  const seen = new Set();
  for (const c of cells) {
    if (c) [...Object.keys(c.runs), ...(c.absent ?? [])].forEach((r) => seen.add(r));
  }
  return measured.map((m) => m.run).filter((r) => seen.has(r));
}

// Column layout for the matrix cells of one table: one column per run when
// any cell differs, otherwise a single column ("both systems" when several
// runs measured the rows). labels: run id -> label (runLabels).
export function columnLayout(cells, measured, labels, lang) {
  const runs = runsOf(cells, measured);
  const split = cells.some((c) => c && c.differs);
  if (split) {
    return { split, runs, headers: runs.map((r) => ({ label: labels.get(r), run: r })) };
  }
  let label = CELL_TEXT.result[lang];
  if (runs.length === 1) label = labels.get(runs[0]);
  if (runs.length === 2) label = CELL_TEXT.bothSystems[lang];
  if (runs.length > 2) label = CELL_TEXT.allSystems[lang];
  return { split, runs, headers: [{ label }] };
}

// The cells of one row for a matrix cell (undefined = not measured), one per
// column of `cols`: { run?, notMeasured, absent?, differs, lines, onlyOn? }.
// absent: the api does not exist on that system (cell.absent lists the runs).
export function cellEntries(cell, cols, labels, lang) {
  if (cols.split) {
    return cols.runs.map((run) => {
      const r = cell?.runs[run];
      if (!r && cell?.absent?.includes(run)) return { run, notMeasured: false, absent: true, differs: false, lines: [] };
      if (!r) return { run, notMeasured: true, differs: false, lines: [] };
      return { run, notMeasured: false, differs: Boolean(cell.differs), deviates: cell.deviates?.[run], lines: resultLines(r, lang) };
    });
  }
  if (!cell || Object.keys(cell.runs).length === 0) {
    // Absent wherever the table has a column; a run without an entry is just not measured.
    if (cell?.absent && cols.runs.every((r) => cell.absent.includes(r))) {
      return [{ notMeasured: false, absent: true, differs: false, lines: [] }];
    }
    return [{ notMeasured: true, differs: false, lines: [] }];
  }
  const present = Object.keys(cell.runs);
  const run = cols.runs.find((r) => present.includes(r)) ?? present[0];
  const entry = { run, notMeasured: false, differs: false, deviates: cell.deviates?.[run], lines: resultLines(cell.runs[run], lang) };
  if (cols.runs.length > 1 && present.length < cols.runs.length) {
    entry.onlyOn = fill(CELL_TEXT.onlyOn[lang], present.map((r) => labels.get(r)).join(', '));
  }
  return [entry];
}

// One cell as plain text (for the picker and for screen-reader-like checks).
export function entryText(entry, lang) {
  if (entry.absent) return CELL_TEXT.notOnSystem[lang];
  if (entry.notMeasured) return CELL_TEXT.notMeasured[lang];
  const parts = [];
  if (entry.differs) parts.push(`Δ ${CELL_TEXT.differs[lang]}`);
  parts.push(...entry.lines.map(lineText));
  if (entry.onlyOn) parts.push(entry.onlyOn);
  return parts.join('; ');
}
