// Thin DOM layer of the picker on the home page: loads cases.json, executes
// with F8, the Execute button or Enter in the time field, renders the model
// of picker.mjs into <section id="ergebnis"> and runs the value help (F4).
// Everything is built with textContent; no data reaches innerHTML.
import { pickerModel } from './picker.mjs';
import { CELL_TEXT, fill } from './result-cells.mjs';
import { setMessage, registerFunction } from './window.mjs';

const doc = document;
const field = doc.getElementById('zeitpunkt');
const out = doc.getElementById('ergebnis');
const valueHelp = doc.getElementById('wertehilfe');
const lang = doc.documentElement.lang === 'en' ? 'en' : 'de';


function el(tag, attrs = {}, ...children) {
  const e = doc.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== undefined && v !== null && v !== false) e.setAttribute(k, v === true ? '' : String(v));
  }
  e.append(...children.filter((c) => c !== undefined && c !== null && c !== ''));
  return e;
}

// ---------------------------------------------------------------- data

let cases = null;

function loadCases() {
  if (!cases) {
    cases = fetch(new URL(out.dataset.cases, location.href), { cache: 'no-cache' }).then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json();
    });
    // A failed load may be retried with the next execute.
    cases.catch(() => {
      cases = null;
    });
  }
  return cases;
}

// ---------------------------------------------------------------- rendering

// The message symbol of the status bar, copied for the result heading.
function messageIcon(type) {
  const icon = doc.querySelector(`#meldung .msg-icon-${type.toLowerCase()}`);
  return icon ? icon.cloneNode(true) : null;
}

function heading(type, text) {
  const word = doc.getElementById('meldung')?.dataset[`word${type}`] || type;
  return el('h2', { class: 'result-title', 'data-type': type, id: 'ergebnis-titel' },
    messageIcon(type), el('span', { class: 'visually-hidden' }, `${word}: `), text);
}

function cellLine(line) {
  const span = el('span', { class: 'cell-line' });
  const code = (v) => el('code', { class: 'value' }, v);
  if (line.kind === 'unchanged') {
    const inner = el('span', { class: 'unchanged' }, `${line.label}: `);
    line.values.forEach((v, i) => inner.append(...(i > 0 ? [', '] : []), code(v)));
    span.append(inner);
    return span;
  }
  if (line.label !== undefined) span.append(el('span', { class: 'outcome' }, line.label));
  for (const v of line.values) span.append(...(span.childNodes.length > 0 ? [' '] : []), code(v));
  return span;
}

function cell(c) {
  if (c.absent) return el('td', { class: 'cell not-measured not-on-system' }, CELL_TEXT.notOnSystem[lang]);
  if (c.notMeasured) return el('td', { class: 'cell not-measured' }, CELL_TEXT.notMeasured[lang]);
  const td = el('td', { class: c.differs ? 'cell differs' : 'cell' });
  if (c.differs) {
    td.append(el('span', { class: 'diff-mark' }, el('span', { class: 'diff-symbol', 'aria-hidden': 'true' }, 'Δ'), ` ${CELL_TEXT.differs[lang]}`));
  }
  td.append(...c.lines.map(cellLine));
  if (c.onlyOn) td.append(el('span', { class: 'cell-line only-on' }, c.onlyOn));
  return td;
}

function table(b, label) {
  const head = el('tr', {}, el('th', { scope: 'col' }, out.dataset.colApi));
  for (const c of b.columns) {
    head.append(el('th', { scope: 'col' }, c.label, c.sub ? el('span', { class: 'col-sub' }, c.sub) : null));
  }
  const body = el('tbody');
  for (const r of b.rows) {
    const href = fill(out.dataset.apiLink, r.api);
    body.append(el('tr', {}, el('th', { scope: 'row' }, el('a', { href }, el('code', {}, r.name))), ...r.cells.map(cell)));
  }
  return el('section', { class: 'alv-wrap', 'aria-label': fill(out.dataset.listOf, label), tabindex: '0' },
    el('table', { class: 'alv' }, el('caption', { class: 'visually-hidden' }, label), el('thead', {}, head), body));
}

function blockSection(b, i) {
  const id = `ergebnis-block-${i + 1}`;
  const section = el('section', { class: 'group-box result-block', 'aria-labelledby': id },
    el('h3', { class: 'group-title', id }, b.heading));
  if (b.note) section.append(el('p', { class: 'field-hint' }, b.note));
  if (b.variant) {
    const href = fill(out.dataset.caseLink, b.case, b.variant);
    section.append(el('p', {}, el('a', { href }, `${out.dataset.toCase}: `, el('code', {}, `${b.case}/${b.variant}`))));
  }
  if (b.rows.length > 0) {
    section.append(table(b, b.heading));
    if (b.measuredOn) section.append(el('p', { class: 'table-note' }, b.measuredOn));
  }
  return section;
}

function render(model) {
  const parts = [heading(model.status.type, model.title)];
  if (model.reason) parts.push(el('p', { class: 'result-reason' }, model.reason));
  if (model.noApis && model.blocks.length > 0) parts.push(el('p', { class: 'message-line' }, model.noApisText));
  parts.push(...model.blocks.map(blockSection));
  out.replaceChildren(...parts);
}

function fail(text) {
  out.replaceChildren(heading('E', text));
  setMessage('E', text);
}

// ---------------------------------------------------------------- execute

async function execute() {
  if (!field || !out) return;
  let data;
  try {
    data = await loadCases();
  } catch {
    fail(out.dataset.loadError);
    return;
  }
  const model = pickerModel(field.value, data, lang);
  render(model);
  setMessage(model.status.type, model.status.text);
}

registerFunction('execute', execute);

if (field) {
  field.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.isComposing) {
      e.preventDefault();
      execute();
    }
  });
}

// ---------------------------------------------------------------- value help (F4)

let returnFocus = null;
let picked = null;

function openValueHelp() {
  if (!valueHelp || typeof valueHelp.showModal !== 'function' || valueHelp.open) return;
  returnFocus = doc.activeElement;
  picked = null;
  valueHelp.showModal();
  const current = field ? field.value.trim() : '';
  const buttons = [...valueHelp.querySelectorAll('.pick-button')];
  const target = buttons.find((b) => b.dataset.fill === current) ?? buttons[0];
  if (target) target.focus();
}

registerFunction('valuehelp', openValueHelp);
registerFunction('pick', (button) => {
  picked = button.dataset.fill;
  valueHelp.close();
});

// Tab and Shift+Tab wrap inside the dialog instead of leaving the page.
function keepFocus(e) {
  if (e.key !== 'Tab' || e.ctrlKey || e.altKey || e.metaKey) return;
  const focusable = [...valueHelp.querySelectorAll('button, a[href], [tabindex="0"]')].filter((x) => !x.disabled && x.getClientRects().length > 0);
  if (focusable.length === 0) return;
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (e.shiftKey && doc.activeElement === first) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && doc.activeElement === last) {
    e.preventDefault();
    first.focus();
  }
}

if (valueHelp) {
  valueHelp.addEventListener('keydown', keepFocus);
  valueHelp.addEventListener('close', () => {
    if (picked !== null && field) {
      field.value = picked;
      picked = null;
      field.focus();
      execute();
    } else if (returnFocus && typeof returnFocus.focus === 'function') {
      returnFocus.focus();
    }
    returnFocus = null;
  });
}

// Load early, so that the first execute does not wait; report a failure now.
if (out) {
  loadCases().catch(() => setMessage('E', out.dataset.loadError));
}
