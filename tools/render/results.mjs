// Result cells, the ALV-like result tables and recommendation verdicts.
import { T, t, VERDICTS } from '../i18n.mjs';
import { esc } from './html.mjs';
import { runLabels, resultLines, columnLayout, cellEntries } from '../../site-src/result-cells.mjs';
import { trafficLight } from './icons.mjs';

export { runLabels };

const codeLine = (text) => `<code class="value">${esc(text)}</code>`;

function lineHtml(line) {
  if (line.kind === 'unchanged') {
    return `<span class="unchanged">${esc(line.label)}: ${line.values.map(codeLine).join(', ')}</span>`;
  }
  const label = line.label === undefined ? [] : [`<span class="outcome">${esc(line.label)}</span>`];
  return [...label, ...line.values.map(codeLine)].join(' ');
}

// HTML summary of one measured result: outcome, outputs, sy-subrc, exception,
// unchanged targets. Never empty. The lines come from site-src/result-cells.mjs,
// which the picker on the home page uses as well.
export function resultSummary(r, lang) {
  return linesHtml(resultLines(r, lang));
}

const linesHtml = (lines) => lines.map((l) => `<span class="cell-line">${lineHtml(l)}</span>`).join('');
const diffMark = (lang) => `<span class="diff-mark"><span class="diff-symbol" aria-hidden="true">Δ</span> ${esc(T.differs[lang])}</span>`;

// Column layout: one column per run when any cell differs, otherwise a single
// column ("both systems" when several runs measured the rows).
export function columnsFor(cells, ctx, lang) {
  return columnLayout(cells, ctx.casesJson.measured, ctx.runLabel, lang);
}

// The <td> cells of one row for a matrix cell (or undefined = not measured).
export function rowCells(cell, cols, ctx, lang) {
  return cellEntries(cell, cols, ctx.runLabel, lang)
    .map((e) => {
      if (e.absent) return `<td class="cell not-measured not-on-system">${esc(T.notOnSystem[lang])}</td>`;
      if (e.notMeasured) return `<td class="cell not-measured">${esc(T.notMeasured[lang])}</td>`;
      const only = e.onlyOn ? `<span class="cell-line only-on">${esc(e.onlyOn)}</span>` : '';
      if (e.differs) return `<td class="cell differs">${diffMark(lang)}${linesHtml(e.lines)}</td>`;
      return `<td class="cell">${linesHtml(e.lines)}${only}</td>`;
    })
    .join('');
}

// Header cells for the result columns.
export function headerCells(cols, ctx) {
  return cols.headers
    .map((h) => {
      if (!h.run) return `<th scope="col">${esc(h.label)}</th>`;
      const m = ctx.runById.get(h.run);
      return `<th scope="col">${esc(h.label)}<span class="col-sub">${esc(m.release)}</span></th>`;
    })
    .join('');
}

// "Measured on" line under a table: release and date of every run used.
export function measuredNote(cols, ctx, lang) {
  if (cols.runs.length === 0) return '';
  const items = cols.runs.map((r) => {
    const m = ctx.runById.get(r);
    return `${esc(ctx.runLabel.get(r))}: ${esc(m.release)}, ${esc(m.date)}`;
  });
  return `<p class="table-note">${esc(T.measuredOn[lang])} ${items.join('; ')}</p>`;
}

// Scrollable ALV-style table. `label` names the scroll region (unique per
// page); `head` and `body` are the inner HTML of <thead> and the <tbody>s.
export function alvTable(label, head, bodies, lang) {
  return `<section class="alv-wrap" aria-label="${esc(t('listOf', lang, label))}" tabindex="0">
<table class="alv">
<caption class="visually-hidden">${esc(label)}</caption>
<thead><tr>${head}</tr></thead>
${bodies.join('\n')}
</table>
</section>`;
}

// Verdict of a recommendation: traffic light with its own shape plus the word.
export function verdict(v, lang) {
  const d = VERDICTS[v];
  return `<span class="verdict verdict-${v}">${trafficLight(d.shape)} ${esc(d.word[lang])}</span>`;
}
