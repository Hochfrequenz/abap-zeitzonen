// Result cells, the ALV-like result tables and recommendation verdicts.
import { T, t, VERDICTS } from '../i18n.mjs';
import { esc, pagePath, rel } from './html.mjs';
import { runLabels, resultLines, columnLayout, cellEntries, fill } from '../../site-src/result-cells.mjs';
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

// Anchor of the row of one case/variant on an API page.
export const rowAnchor = (at) => `r-${at.case}-${at.variant}`;

// Marker of a result that differs from comparable APIs: symbol and words (not
// colour only), the majority value and links to the APIs that give it.
const SHOWN_APIS = 3;
function deviationHtml(dev, ctx, lang, here, at) {
  const names = dev.apis.map((id) => {
    const href = `${rel(here, pagePath(lang, { type: 'api', id }))}#${rowAnchor(at)}`;
    return `<a href="${esc(href)}"><code>${esc(ctx.apiById.get(id)?.name ?? id)}</code></a>`;
  });
  const more = names.length > SHOWN_APIS ? `, ${esc(fill(T.deviatesMore[lang], names.length - SHOWN_APIS))}` : '';
  return `<span class="diff-mark dev-mark"><span class="diff-symbol" aria-hidden="true">≠</span> ${esc(T.deviates[lang])}</span>
<span class="cell-line dev-majority">${esc(T.deviatesMajority[lang])} <code class="value">${esc(dev.majority)}</code>: ${names.slice(0, SHOWN_APIS).join(', ')}${more}</span>`;
}

// The <td> cells of one row for a matrix cell (or undefined = not measured).
// `here` is the path of the page and `at` { case, variant } the row's input,
// for the links of a deviation.
export function rowCells(cell, cols, ctx, lang, here, at) {
  return cellEntries(cell, cols, ctx.runLabel, lang)
    .map((e) => {
      if (e.absent) return `<td class="cell not-measured not-on-system">${esc(T.notOnSystem[lang])}</td>`;
      if (e.notMeasured) return `<td class="cell not-measured">${esc(T.notMeasured[lang])}</td>`;
      const only = e.onlyOn ? `<span class="cell-line only-on">${esc(e.onlyOn)}</span>` : '';
      const dev = e.deviates ? deviationHtml(e.deviates, ctx, lang, here, at) : '';
      const cls = ['cell', ...(e.differs ? ['differs'] : []), ...(e.deviates ? ['deviates'] : [])].join(' ');
      return `<td class="${cls}">${e.differs ? diffMark(lang) : ''}${dev}${linesHtml(e.lines)}${only}</td>`;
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
export function measuredNote(cols, ctx, lang, cells = []) {
  if (cols.runs.length === 0) return '';
  const legend = cells.some((c) => c?.deviates) ? `<p class="table-note">${esc(T.deviatesLegend[lang])}</p>` : '';
  const items = cols.runs.map((r) => {
    const m = ctx.runById.get(r);
    return `${esc(ctx.runLabel.get(r))}: ${esc(m.release)}, ${esc(m.date)}`;
  });
  return `<p class="table-note">${esc(T.measuredOn[lang])} ${items.join('; ')}</p>${legend}`;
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
