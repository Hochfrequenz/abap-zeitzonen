// The answer boxes on the start page: for each question the recommended API,
// a copyable ABAP snippet, what to avoid and links to the evidence. The
// content is hand-written (tools/answers.mjs) and checked against the data
// by tools/test/answers.test.mjs. A box whose API is not in the data (for
// example a partial measurement) is left out; links to missing pages too.
import { T, t } from '../i18n.mjs';
import { ANSWERS } from '../answers.mjs';
import { esc, fmt, pagePath, rel, variantAnchor } from './html.mjs';
import { verdict } from './results.mjs';

const apiLink = (here, lang, ctx, id) =>
  `<a href="${esc(rel(here, pagePath(lang, { type: 'api', id })))}"><code>${esc(ctx.apiById.get(id).name)}</code></a>`;

function evidenceLinks(here, lang, ctx, proof) {
  const seen = new Set();
  const items = [];
  for (const p of proof) {
    const [caseId, variantId] = p.at.split('/');
    const c = ctx.casesById.get(caseId);
    const v = c?.variants.find((x) => x.id === variantId);
    if (!v || seen.has(p.at)) continue;
    seen.add(p.at);
    const href = `${rel(here, pagePath(lang, { type: 'case', id: caseId }))}#${variantAnchor(variantId)}`;
    items.push(`<a href="${esc(href)}">${esc(c.name[lang])}${c.variants.length > 1 ? ` (${esc(v.name[lang])})` : ''}</a>`);
  }
  return items;
}

function answerBox(here, lang, ctx, a) {
  const id = `antwort-${a.id}`;
  const rec = ctx.casesJson.recommendations.find((r) => r.api === a.api);
  const lead = `<p class="answer-api">${rec ? `${verdict(rec.verdict, lang)} ` : ''}${apiLink(here, lang, ctx, a.api)}</p>`;
  const avoid = a.avoid.filter((x) => ctx.apiById.has(x.api));
  const avoidHtml = avoid.length === 0
    ? ''
    : `<p class="answer-avoid"><span class="field-label">${esc(T.answerAvoid[lang])}:</span> ${avoid.map((x) => `${apiLink(here, lang, ctx, x.api)}: ${fmt(x.reason[lang])}`).join('; ')}</p>`;
  const evidence = evidenceLinks(here, lang, ctx, a.proof);
  const apiIds = [...new Set(a.proof.map((p) => p.api))].filter((x) => ctx.apiById.has(x));
  const evidenceHtml = evidence.length === 0
    ? ''
    : `<p class="answer-evidence"><span class="field-label">${esc(T.answerEvidence[lang])}:</span> ${evidence.join(', ')}. <span class="field-label">${esc(T.answerApiPages[lang])}:</span> ${apiIds.map((x) => apiLink(here, lang, ctx, x)).join(', ')}</p>`;
  const title = a.title[lang];
  return `<section class="answer-box" aria-labelledby="h-${id}">
<h3 class="answer-title" id="h-${id}">${esc(title)}</h3>
${lead}
<p>${fmt(a.summary[lang])}</p>
<pre class="code" id="${id}" tabindex="0" aria-label="${esc(t('answerSnippet', lang, title))}"><code>${esc(a.snippet[lang])}</code></pre>
<p class="answer-actions"><button type="button" class="push-button copy-button" data-fn="copy" data-target="${id}" data-done="${esc(T.answerCopied[lang])}">${esc(T.answerCopy[lang])}</button></p>
${avoidHtml}
${evidenceHtml}
</section>`;
}

// '' when no box can be shown.
export function answerBoxes(here, lang, ctx) {
  const boxes = ANSWERS.filter((a) => ctx.apiById.has(a.api)).map((a) => answerBox(here, lang, ctx, a));
  if (boxes.length === 0) return '';
  return `<section class="group-box answers" aria-labelledby="h-antworten">
<h2 class="group-title" id="h-antworten">${esc(T.answersTitle[lang])}</h2>
<p class="intro">${esc(T.answersIntro[lang])}</p>
<div class="answer-grid">
${boxes.join('\n')}
</div>
</section>`;
}
