// Small helpers shared by the page renderers: escaping, inline markup, page
// paths and relative links.
import path from 'node:path';
import { SEGMENTS, LANGS } from '../i18n.mjs';

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

// Escapes text for element content and double-quoted attribute values.
export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ESC[c]);
}

// Escapes text and turns `code` spans into <code> elements. This is the one
// rule for prose (fixed texts and data prose such as explanations,
// recommendation texts and reasons); names and labels use esc(). A lone
// backtick without a partner stays a literal backtick.
export function fmt(text) {
  const parts = String(text ?? '').split('`');
  if (parts.length % 2 === 0) {
    const tail = parts.pop();
    parts[parts.length - 1] += `\`${tail}`;
  }
  return parts.map((part, i) => (i % 2 === 1 ? `<code>${esc(part)}</code>` : esc(part))).join('');
}

// Text without the backticks of fmt(), for titles and attribute values.
export const plain = (text) => String(text ?? '').replaceAll('`', '');

// Shows a raw value so that blanks and empty strings stay visible.
export { shown } from '../../site-src/result-cells.mjs';

// Page keys: { type: 'home' | 'apis' | 'api' | 'cases' | 'case' | 'misc' | 'meas', id? }.
// Returns the path of the page relative to the site root, with / separators.
export function pagePath(lang, key) {
  const s = SEGMENTS[lang];
  switch (key.type) {
    case 'home': return `${lang}/index.html`;
    case 'apis': return `${lang}/api/index.html`;
    case 'api': return `${lang}/api/${key.id}.html`;
    case 'cases': return `${lang}/${s.case}/index.html`;
    case 'case': return `${lang}/${s.case}/${key.id}.html`;
    case 'misc': return `${lang}/${s.misc}.html`;
    case 'meas': return `${lang}/${s.meas}.html`;
    case 'root': return 'index.html';
    default: throw new Error(`unknown page type ${key.type}`);
  }
}

// Relative link from the page `from` to the site path `to` (both relative to
// the site root), so the site works under any base path.
export function rel(from, to) {
  const r = path.posix.relative(path.posix.dirname(from), to);
  return r === '' ? path.posix.basename(to) : r;
}

// The same page in the other languages.
export const otherLangs = (lang) => LANGS.filter((l) => l !== lang);

// Anchor id of a variant on its case page.
export const variantAnchor = (variantId) => `v-${variantId}`;
