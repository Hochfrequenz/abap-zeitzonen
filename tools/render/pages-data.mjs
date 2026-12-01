// Pages built from the measurement data: home (entry screen), API overview,
// API pages, case overview and case pages.
import { T, t, VERDICTS, API_KINDS, API_KIND_ONE, CASE_KINDS, CASE_KIND_ONE, DIRECTIONS } from '../i18n.mjs';
import { esc, fmt, plain, shown, pagePath, rel, variantAnchor } from './html.mjs';
import { icon } from './icons.mjs';
import { renderPage, pushLink } from './frame.mjs';
import { representativeInput } from '../../site-src/picker.mjs';
import { matrixCell } from '../../site-src/result-cells.mjs';
import { answerBoxes } from './answers.mjs';
import { alvTable, columnsFor, headerCells, rowCells, rowAnchor, measuredNote, verdict } from './results.mjs';

// released_cloud: true, false, or null / missing when it could not be determined.
const releaseText = (value, lang) =>
  (value === true ? T.released[lang] : value === false ? T.notReleased[lang] : T.releaseUnknown[lang]);
const link = (here, lang, key, html) => `<a href="${esc(rel(here, pagePath(lang, key)))}">${html}</a>`;
const variantHref = (here, lang, caseId, variantId) =>
  `${rel(here, pagePath(lang, { type: 'case', id: caseId }))}#${variantAnchor(variantId)}`;

// Groups items by kind in the order of `kinds`; unknown kinds go last.
function grouped(items, kinds, kindOf) {
  const order = [...Object.keys(kinds), ...new Set(items.map(kindOf).filter((k) => !(k in kinds)))];
  return order.map((k) => ({ kind: k, items: items.filter((i) => kindOf(i) === k) })).filter((g) => g.items.length > 0);
}

const groupBox = (id, title, inner) =>
  `<section class="group-box" aria-labelledby="${id}">
<h2 class="group-title" id="${id}">${title}</h2>
${inner}
</section>`;

// ---------------------------------------------------------------- cases list

function caseTable(here, lang, ctx, label) {
  const groups = grouped(ctx.casesJson.cases, CASE_KINDS, (c) => c.kind);
  const bodies = groups.map((g) => {
    const rows = g.items.map((c) => {
      const variants = c.variants
        .map((v) => `<a href="${esc(variantHref(here, lang, c.id, v.id))}">${esc(v.name[lang])}</a>`)
        .join(', ');
      return `<tr><th scope="row">${link(here, lang, { type: 'case', id: c.id }, `<code>${esc(c.id)}</code>`)}</th><td>${link(here, lang, { type: 'case', id: c.id }, esc(c.name[lang]))}</td><td>${variants}</td></tr>`;
    });
    return `<tbody>
<tr class="group-row"><th scope="rowgroup" colspan="3">${esc(CASE_KINDS[g.kind]?.[lang] ?? g.kind)}</th></tr>
${rows.join('\n')}
</tbody>`;
  });
  const head = `<th scope="col">${esc(T.colId[lang])}</th><th scope="col">${esc(T.colName[lang])}</th><th scope="col">${esc(T.colVariants[lang])}</th>`;
  return alvTable(label, head, bodies, lang);
}

// ---------------------------------------------------------------- home

// The value help (F4): every named case, grouped by kind. A case with a time
// input fills the time field with its example and executes; one without
// links to its case page.
function valueHelpDialog(here, lang, ctx) {
  const groups = grouped(ctx.casesJson.cases, CASE_KINDS, (c) => c.kind);
  const bodies = groups.map((g) => {
    const rows = g.items.map((c) => {
      const input = representativeInput(c);
      const choose = input === null
        ? `<td>${link(here, lang, { type: 'case', id: c.id }, esc(c.name[lang]))}</td><td>${esc(T.noInstantInput[lang])}</td>`
        : `<td><button type="button" class="pick-button" data-fn="pick" data-fill="${esc(input)}">${esc(c.name[lang])}</button></td><td><code class="value">${esc(input)}</code></td>`;
      return `<tr><th scope="row"><code>${esc(c.id)}</code></th>${choose}</tr>`;
    });
    return `<tbody>
<tr class="group-row"><th scope="rowgroup" colspan="3">${esc(CASE_KINDS[g.kind]?.[lang] ?? g.kind)}</th></tr>
${rows.join('\n')}
</tbody>`;
  });
  const head = `<th scope="col">${esc(T.colId[lang])}</th><th scope="col">${esc(T.colName[lang])}</th><th scope="col">${esc(T.colExample[lang])}</th>`;
  return `<dialog class="sap-dialog value-help" id="wertehilfe" aria-labelledby="wertehilfe-titel" aria-describedby="wertehilfe-text">
<h2 class="dialog-title" id="wertehilfe-titel">${icon('valuehelp')}<span>${esc(T.valueHelpTitle[lang])}</span></h2>
<p class="dialog-text" id="wertehilfe-text">${esc(T.valueHelpIntro[lang])}</p>
<div class="value-help-list">
${alvTable(T.valueHelpTitle[lang], head, bodies, lang)}
</div>
<div class="dialog-buttons"><button type="button" class="push-button" data-fn="close-dialog">${icon('cancel')}<span>${esc(T.valueHelpClose[lang])}</span></button></div>
</dialog>`;
}

// The first thing on the home page: what the site is for, before the joke
// of the GUI frame can get in the way. Counts come from the data; without
// runs the measurement is announced, never claimed.
// "R/3 und S/4HANA": the systems that actually have a run.
function systemList(lang, ctx) {
  const labels = ctx.casesJson.measured.map((m) => ctx.runLabel.get(m.run));
  return labels.length < 2 ? labels.join('') : `${labels.slice(0, -1).join(', ')} ${T.and[lang]} ${labels.at(-1)}`;
}

function purposeBox(lang, ctx) {
  const { casesJson } = ctx;
  const variants = casesJson.cases.reduce((n, c) => n + c.variants.length, 0);
  const measured = casesJson.measured.length > 0
    ? t('purposeMeasured', lang, casesJson.apis.length, variants, systemList(lang, ctx))
    : t('purposeUnmeasured', lang, variants);
  const points = [T.purposeDst[lang], measured, T.purposeRec[lang]];
  return groupBox('h-zweck', esc(T.purposeTitle[lang]), `<p class="purpose-lead">${fmt(T.purposeLead[lang])}</p>
<ul class="purpose-list">
${points.map((p) => `<li>${fmt(p)}</li>`).join('\n')}
</ul>
<p>${fmt(T.purposeHow[lang])}</p>`);
}

export function homePage(lang, ctx) {
  const key = { type: 'home' };
  const here = pagePath(lang, key);
  const appToolbar = `<button type="button" class="push-button" data-fn="execute" data-fkey="F8" data-help="${esc(T.helpExecute[lang])}">${icon('execute')}<span>${esc(T.execute[lang])}</span></button>`;
  const caseLink = `${rel(here, pagePath(lang, { type: 'case', id: '{0}' }))}#${variantAnchor('{1}')}`;
  const apiLink = rel(here, pagePath(lang, { type: 'api', id: '{0}' }));
  const result = [
    'class="result-area"',
    'id="ergebnis"',
    `aria-label="${esc(T.resultArea[lang])}"`,
    `data-cases="${esc(rel(here, 'cases.json'))}"`,
    `data-case-link="${esc(caseLink)}"`,
    `data-api-link="${esc(apiLink)}"`,
    `data-col-api="${esc(T.colApi[lang])}"`,
    `data-list-of="${esc(T.listOf[lang])}"`,
    `data-to-case="${esc(T.resultToCase[lang])}"`,
    `data-load-error="${esc(T.casesLoadError[lang])}"`,
  ].join(' ');
  const body = `${answerBoxes(here, lang, ctx)}
${purposeBox(lang, ctx)}
<fieldset class="group-box">
<legend class="group-title">${esc(T.groupInstant[lang])}</legend>
<div class="field-row">
<label class="field-label" for="zeitpunkt">${esc(T.instantLabel[lang])}</label>
<span class="field-with-help">
<input class="field-input" id="zeitpunkt" type="text" autocomplete="off" spellcheck="false" autocapitalize="none" enterkeyhint="go" placeholder="2026-10-25 02:30" aria-describedby="zeitpunkt-hint" data-help="${esc(T.helpInstant[lang])}">
<button type="button" class="f4-button" data-fn="valuehelp" data-fkey="F4" aria-haspopup="dialog" aria-controls="wertehilfe" aria-label="${esc(T.valueHelp[lang])}" title="${esc(T.valueHelp[lang])}" data-help="${esc(T.helpValueHelp[lang])}">${icon('valuehelp')}</button>
</span>
</div>
<p class="field-hint" id="zeitpunkt-hint">${esc(T.instantHint[lang])}</p>
</fieldset>
<section ${result}></section>
<p class="table-note legend">${fmt(T.legendValues[lang])}</p>
${groupBox('h-faelle', esc(T.groupCases[lang]), caseTable(here, lang, ctx, T.groupCases[lang]))}`;
  return renderPage({
    lang, key, heading: T.homeTitle[lang], title: '', appToolbar, body, ctx,
    description: T.metaHome[lang], scripts: ['home.mjs'], dialogs: valueHelpDialog(here, lang, ctx), help: T.helpHome[lang],
  });
}

// ---------------------------------------------------------------- overviews

export function caseOverviewPage(lang, ctx) {
  const key = { type: 'cases' };
  const here = pagePath(lang, key);
  const body = `<p class="intro">${esc(T.caseOverviewIntro[lang])}</p>
${caseTable(here, lang, ctx, T.caseOverviewTitle[lang])}`;
  const appToolbar = [pushLink(here, lang, { type: 'home' }, T.toHome[lang], 'back'), pushLink(here, lang, { type: 'apis' }, T.toApiOverview[lang])].join('\n');
  return renderPage({ lang, key, heading: T.caseOverviewTitle[lang], appToolbar, body, ctx });
}

const recsOf = (ctx, apiId) => ctx.casesJson.recommendations.filter((r) => r.api === apiId);

export function apiOverviewPage(lang, ctx) {
  const key = { type: 'apis' };
  const here = pagePath(lang, key);
  const { apis, not_measured: notMeasured } = ctx.casesJson;
  let table = `<p class="message-line">${esc(T.noApis[lang])}</p>`;
  if (apis.length > 0) {
    const bodies = grouped(apis, API_KINDS, (a) => a.kind).map((g) => {
      const rows = g.items.map((a) => {
        const recs = recsOf(ctx, a.id);
        const v = recs.length > 0 ? recs.map((r) => verdict(r.verdict, lang)).join(' ') : esc(T.noVerdict[lang]);
        return `<tr><th scope="row">${link(here, lang, { type: 'api', id: a.id }, `<code>${esc(a.name)}</code>`)}</th><td>${esc(DIRECTIONS[a.direction]?.[lang] ?? a.direction)}</td><td>${esc(releaseText(a.released_cloud, lang))}</td><td>${v}</td></tr>`;
      });
      return `<tbody>
<tr class="group-row"><th scope="rowgroup" colspan="4">${esc(API_KINDS[g.kind]?.[lang] ?? g.kind)}</th></tr>
${rows.join('\n')}
</tbody>`;
    });
    const head = ['colApi', 'colDirection', 'colCloud', 'colVerdict'].map((c) => `<th scope="col">${esc(T[c][lang])}</th>`).join('');
    table = alvTable(T.apiOverviewTitle[lang], head, bodies, lang);
  }
  let known = '';
  if (notMeasured.length > 0) {
    const rows = notMeasured.map((n) => `<tr><th scope="row"><code>${esc(n.name ?? n.api)}</code></th><td>${fmt(n.reason[lang])}</td></tr>`);
    const head = `<th scope="col">${esc(T.colApi[lang])}</th><th scope="col">${esc(T.colReason[lang])}</th>`;
    known = groupBox('h-nicht-gemessen', esc(T.notMeasuredHeading[lang]), alvTable(T.notMeasuredHeading[lang], head, [`<tbody>\n${rows.join('\n')}\n</tbody>`], lang));
  }
  const body = `<p class="intro">${esc(T.apiOverviewIntro[lang])}</p>
${table}
${known}`;
  const appToolbar = [pushLink(here, lang, { type: 'home' }, T.toHome[lang], 'back'), pushLink(here, lang, { type: 'cases' }, T.toCaseOverview[lang])].join('\n');
  return renderPage({ lang, key, heading: T.apiOverviewTitle[lang], appToolbar, body, ctx });
}

// ---------------------------------------------------------------- API page

function recommendationBlock(here, lang, ctx, recs) {
  return recs
    .map((r, i) => {
      const because = r.because
        .map((b) => {
          const c = ctx.casesById.get(b.case);
          const v = c?.variants.find((x) => x.id === b.variant);
          const text = c ? `${c.name[lang]}${v && c.variants.length > 1 ? ` – ${v.name[lang]}` : ''}` : b.case;
          return `<li><a href="${esc(variantHref(here, lang, b.case, b.variant))}">${esc(text)}</a> <code>${esc(b.case)}/${esc(b.variant)}</code></li>`;
        })
        .join('\n');
      return groupBox(`h-empfehlung-${i + 1}`, esc(T.apiRecommendation[lang]), `<p class="verdict-line">${verdict(r.verdict, lang)}</p>
<p><span class="field-label">${esc(T.apiRecommendationFor[lang])}:</span> ${fmt(r.for[lang])}</p>
<p>${fmt(r.text[lang])}</p>
<p class="field-label">${esc(T.apiBecause[lang])}:</p>
<ul class="because">
${because}
</ul>`);
    })
    .join('\n');
}

function attrList(rows) {
  return `<dl class="attr-list">
${rows.map(([k, v]) => `<div class="attr-row"><dt>${k}</dt><dd>${v}</dd></div>`).join('\n')}
</dl>`;
}

// Meta description: the first sentence of the recommendation text with its verdict, else a fixed line.
const MAX_DESCRIPTION = 160;
function apiDescription(lang, api, recs) {
  const [rec] = recs;
  if (!rec) return t('metaApi', lang, api.name);
  const first = plain(rec.text[lang]).split(/(?<=[.!?])s/)[0];
  const text = `${api.name}: ${VERDICTS[rec.verdict].word[lang]}. ${first}`;
  if (text.length <= MAX_DESCRIPTION) return text;
  return `${text.slice(0, MAX_DESCRIPTION - 1).replace(/s+S*$/, '')}…`;
}

export function apiPage(lang, ctx, api) {
  const key = { type: 'api', id: api.id };
  const here = pagePath(lang, key);
  const row = ctx.casesJson.matrix[api.id] ?? {};
  const cellAt = (cellKey) => matrixCell(ctx.casesJson, api.id, cellKey);
  const recs = recsOf(ctx, api.id);

  const attrs = [
    [esc(T.colKind[lang]), esc(API_KIND_ONE[api.kind]?.[lang] ?? api.kind)],
    [esc(T.apiPackage[lang]), `<code>${esc(api.package)}</code>`],
    [esc(T.colDirection[lang]), esc(DIRECTIONS[api.direction]?.[lang] ?? api.direction)],
    [esc(T.colCloud[lang]), esc(releaseText(api.released_cloud, lang))],
  ];
  for (const [run, diff] of Object.entries(api.per_run ?? {})) {
    const text = Object.entries(diff).map(([k, v]) => `${k} = ${shown(v)}`).join(', ');
    attrs.push([esc(t('apiPerRun', lang, ctx.runLabel.get(run) ?? run)), `<code>${esc(text)}</code>`]);
  }
  const note = ctx.casesJson.not_measured.find((n) => n.api === api.id);
  if (note) attrs.push([esc(T.apiNotMeasuredNote[lang]), fmt(note.reason[lang])]);
  if (api.note) attrs.push([esc(T.apiNote[lang]), fmt(api.note[lang])]);

  const cases = ctx.casesJson.cases;
  // One example call (the first case/variant in case order that has one): the calls
  // of the other cases differ only in the input values.
  let example = null;
  for (const c of cases) {
    for (const v of c.variants) {
      const call = Object.values(row[`${c.id}/${v.id}`]?.runs ?? {}).filter((r) => r.outcome !== 'not-applicable').map((r) => r.call).find((x) => x && x !== '-');
      if (call && !example) example = { call, caseName: c.name[lang] };
    }
  }
  const callBlock = !example
    ? ''
    : groupBox('h-aufruf', esc(T.apiCall[lang]), `<pre class="code"><code>${esc(example.call)}</code></pre>\n<p class="hint">${esc(t('apiCallExample', lang, example.caseName))}</p>`);
  // Rows in which every run is not-applicable (the API does not take that kind of input) are hidden.
  const notApplicable = (cell) => {
    const rs = Object.values(cell?.runs ?? {});
    return rs.length > 0 && rs.every((r) => r.outcome === 'not-applicable');
  };
  const total = cases.reduce((n, c) => n + c.variants.length, 0);
  const shownCases = cases
    .map((c) => ({ c, variants: c.variants.filter((v) => !notApplicable(cellAt(`${c.id}/${v.id}`))) }))
    .filter((x) => x.variants.length > 0);
  const hidden = total - shownCases.reduce((n, x) => n + x.variants.length, 0);
  const hiddenNote = hidden > 0 ? `<p class="hint">${esc(t('noApplicableRows', lang, hidden, total))}</p>` : '';
  const cells = shownCases.flatMap(({ c, variants }) => variants.map((v) => cellAt(`${c.id}/${v.id}`)));
  const cols = columnsFor(cells, ctx, lang);
  const width = 1 + cols.headers.length;
  const bodies = shownCases.map(({ c, variants }) => {
    const rows = variants.map((v) => {
      const cell = cellAt(`${c.id}/${v.id}`);
      return `<tr id="${esc(rowAnchor({ case: c.id, variant: v.id }))}"><th scope="row"><a href="${esc(variantHref(here, lang, c.id, v.id))}">${esc(v.name[lang])}</a></th>${rowCells(cell, cols, ctx, lang, here, { case: c.id, variant: v.id })}</tr>`;
    });
    return `<tbody>
<tr class="group-row"><th scope="rowgroup" colspan="${width}">${link(here, lang, { type: 'case', id: c.id }, esc(c.name[lang]))} <code>${esc(c.id)}</code></th></tr>
${rows.join('\n')}
</tbody>`;
  });
  const head = `<th scope="col">${esc(T.colCase[lang])}</th>${headerCells(cols, ctx)}`;
  const matrix = groupBox('h-ergebnisse', esc(T.apiMatrix[lang]), `${alvTable(`${T.apiMatrix[lang]}: ${api.name}`, head, bodies, lang)}
${measuredNote(cols, ctx, lang, cells)}
${hiddenNote}
<p class="table-note legend">${fmt(T.legendValues[lang])}</p>`);

  const body = [
    recommendationBlock(here, lang, ctx, recs),
    groupBox('h-eigenschaften', esc(T.apiAttributes[lang]), attrList(attrs)),
    callBlock,
    matrix,
  ].filter(Boolean).join('\n');
  const appToolbar = [pushLink(here, lang, { type: 'apis' }, T.toApiOverview[lang], 'back'), pushLink(here, lang, { type: 'cases' }, T.toCaseOverview[lang])].join('\n');
  return renderPage({
    lang, key, heading: t('apiTitle', lang, api.name), title: api.name, appToolbar, body, ctx,
    description: apiDescription(lang, api, recs),
  });
}

// ---------------------------------------------------------------- case page

function inputList(inputs, lang) {
  const rows = [];
  if (inputs.local) rows.push([esc(T.inputLocal[lang]), `<code>${esc(inputs.local)}</code>`]);
  if (inputs.utc) rows.push([esc(T.inputUtc[lang]), `<code>${esc(inputs.utc)}</code>`]);
  for (const [k, v] of Object.entries(inputs.raw ?? {})) {
    rows.push([esc(t('inputRaw', lang, k)), `<code class="value">${esc(shown(v))}</code>`]);
  }
  return attrList(rows);
}

export function casePage(lang, ctx, c) {
  const key = { type: 'case', id: c.id };
  const here = pagePath(lang, key);
  const { apis } = ctx.casesJson;

  const explanation = groupBox('h-erklaerung', esc(T.caseExplanation[lang]), `${attrList([
    [esc(T.colId[lang]), `<code>${esc(c.id)}</code>`],
    [esc(T.colKind[lang]), esc(CASE_KIND_ONE[c.kind]?.[lang] ?? c.kind)],
  ])}
<p>${fmt(c.explanation[lang])}</p>`);

  const citing = ctx.casesJson.recommendations.filter((r) => r.because.some((b) => b.case === c.id));
  const recBox = citing.length === 0
    ? ''
    : groupBox('h-empfehlungen', esc(T.apiRecommendation[lang]), `<ul class="because">
${citing.map((r) => `<li>${verdict(r.verdict, lang)} ${link(here, lang, { type: 'api', id: r.api }, `<code>${esc(ctx.apiById.get(r.api)?.name ?? r.api)}</code>`)}: ${fmt(r.for[lang])}</li>`).join('\n')}
</ul>`);

  const variants = c.variants.map((v) => {
    const label = c.variants.length > 1 ? t('caseVariant', lang, v.name[lang]) : `${T.caseInputs[lang]}: ${v.name[lang]}`;
    let table = '';
    if (apis.length > 0) {
      const cells = apis.map((a) => matrixCell(ctx.casesJson, a.id, `${c.id}/${v.id}`));
      const cols = columnsFor(cells, ctx, lang);
      const rows = apis.map((a, i) => `<tr><th scope="row">${link(here, lang, { type: 'api', id: a.id }, `<code>${esc(a.name)}</code>`)}</th>${rowCells(cells[i], cols, ctx, lang, here, { case: c.id, variant: v.id })}</tr>`);
      const head = `<th scope="col">${esc(T.colApi[lang])}</th>${headerCells(cols, ctx)}`;
      table = `${alvTable(`${label} (${v.id})`, head, [`<tbody>\n${rows.join('\n')}\n</tbody>`], lang)}
${measuredNote(cols, ctx, lang, cells)}`;
    }
    return `<section class="group-box" id="${esc(variantAnchor(v.id))}" aria-labelledby="h-${esc(variantAnchor(v.id))}">
<h2 class="group-title" id="h-${esc(variantAnchor(v.id))}">${esc(label)} <code>${esc(v.id)}</code></h2>
${inputList(v.inputs, lang)}
${table}
</section>`;
  });

  const none = apis.length === 0 ? `<p class="message-line">${esc(T.caseNoApis[lang])}</p>` : '';
  const legend = apis.length > 0 ? `<p class="table-note legend">${fmt(T.legendValues[lang])}</p>` : '';
  const body = [explanation, recBox, none, ...variants, legend].filter(Boolean).join('\n');
  const appToolbar = [pushLink(here, lang, { type: 'cases' }, T.toCaseOverview[lang], 'back'), pushLink(here, lang, { type: 'apis' }, T.toApiOverview[lang])].join('\n');
  return renderPage({
    lang, key, heading: t('caseTitle', lang, c.name[lang]), title: c.name[lang], appToolbar, body, ctx,
    description: t('metaCase', lang, plain(c.name[lang])),
  });
}

