// Thin DOM layer of the window frame: command field (OK code), function keys,
// help dialog, back/exit/cancel/print and the menu button on narrow screens.
// The logic that can be tested without a DOM lives in ok-code.mjs.
// Page modules (home.mjs) add their functions with registerFunction() and
// use the status bar through setMessage() and clearMessage().
import { resolveOkCode, keyAction } from './ok-code.mjs';

const doc = document;
doc.documentElement.classList.add('js');

const $ = (sel) => doc.querySelector(sel);
const body = doc.body;
const homeUrl = new URL((body && body.dataset.home) || 'index.html', location.href);
const siteUrl = new URL('../', homeUrl);
const isHome = Boolean(body) && body.dataset.page === 'home';

// ---------------------------------------------------------------- status bar

const message = $('#meldung');
const messageText = message ? message.querySelector('.msg-text') : null;
let pendingMessage = 0;

export function clearMessage() {
  if (!message || !messageText) return;
  cancelAnimationFrame(pendingMessage);
  delete message.dataset.type;
  messageText.textContent = '';
}

// Clears first and sets the text on the next frame, so that a repeated,
// identical message is announced again by screen readers.
export function setMessage(type, text) {
  if (!message || !messageText) return;
  clearMessage();
  pendingMessage = requestAnimationFrame(() => {
    message.dataset.type = type;
    const word = doc.createElement('span');
    word.className = 'visually-hidden';
    word.textContent = `${message.dataset[`word${type}`] || type}: `;
    messageText.append(word, text);
  });
}

// ---------------------------------------------------------------- command field

const okField = $('#ok-code');

function okIndex() {
  const list = okField ? okField.list : null;
  if (!list) return [];
  return [...list.options].map((o) => ({ id: o.value, href: o.dataset.href }));
}

function runOkCode() {
  if (!okField) return;
  const r = resolveOkCode(okField.value, okIndex());
  if (!r) return;
  if (r.href) {
    location.href = new URL(r.href, location.href).href;
    return;
  }
  setMessage('E', (okField.dataset.msgUnknown || '{0}').replace('{0}', r.error));
  okField.focus();
  okField.select();
}

if (okField) {
  okField.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.isComposing) {
      e.preventDefault();
      runOkCode();
    }
  });
}

// ---------------------------------------------------------------- help dialog

const helpDialog = $('#hilfe');
const helpText = $('#hilfe-text');
let returnFocus = null;

function openHelp() {
  if (!helpDialog || !helpText || typeof helpDialog.showModal !== 'function' || helpDialog.open) return;
  const active = doc.activeElement;
  helpText.textContent = (active && active.dataset && active.dataset.help) || helpText.dataset.default || '';
  returnFocus = active;
  helpDialog.showModal();
}

if (helpDialog) {
  helpDialog.addEventListener('close', () => {
    if (returnFocus && typeof returnFocus.focus === 'function') returnFocus.focus();
    returnFocus = null;
  });
}

// ---------------------------------------------------------------- menu button

const toggle = $('.menu-toggle');
const menuOpen = () => Boolean(toggle) && toggle.offsetParent !== null && toggle.getAttribute('aria-expanded') === 'true';

if (toggle) {
  toggle.addEventListener('click', () => {
    toggle.setAttribute('aria-expanded', String(toggle.getAttribute('aria-expanded') !== 'true'));
  });
}

// ---------------------------------------------------------------- functions

// Back = history.back() when the previous page belongs to this site,
// otherwise the home page.
function goBack() {
  if (doc.referrer && doc.referrer.startsWith(siteUrl.href) && history.length > 1) {
    history.back();
  } else {
    location.href = homeUrl.href;
  }
}

function cancel() {
  const open = $('dialog[open]');
  if (open) {
    open.close();
    return;
  }
  if (isHome) {
    const field = $('#zeitpunkt');
    if (field) field.value = '';
    const result = $('#ergebnis');
    if (result) result.replaceChildren();
    clearMessage();
    if (field) field.focus();
    return;
  }
  goBack();
}

const FUNCTIONS = {
  enter: runOkCode,
  back: goBack,
  exit: () => {
    location.href = homeUrl.href;
  },
  cancel,
  print: () => window.print(),
  help: openHelp,
  // Copies the text of the element named by data-target; the label says
  // "copied" for a moment (data-done).
  copy: (button) => {
    const source = doc.getElementById(button.dataset.target || '');
    if (!source || !navigator.clipboard) return;
    navigator.clipboard.writeText(source.textContent || '').then(() => {
      const label = button.textContent;
      button.textContent = button.dataset.done || label;
      setTimeout(() => {
        button.textContent = label;
      }, 1500);
    }, () => {});
  },
  // Closes the dialog the button belongs to (not just any open one).
  'close-dialog': (button) => {
    const dialog = button ? button.closest('dialog') : null;
    if (dialog && dialog.open) dialog.close();
  },
};

// A function of a page module behind button[data-fn="<name>"]; it gets the
// clicked button.
export function registerFunction(name, fn) {
  FUNCTIONS[name] = fn;
}

doc.addEventListener('click', (e) => {
  const button = e.target instanceof Element ? e.target.closest('button[data-fn]') : null;
  if (!button || button.disabled) return;
  const fn = Object.hasOwn(FUNCTIONS, button.dataset.fn) ? FUNCTIONS[button.dataset.fn] : null;
  if (fn) fn(button);
});

// ---------------------------------------------------------------- function keys

const KEY_OF = { execute: 'F8', back: 'F3', exit: 'Shift+F3', cancel: 'F12', help: 'F1', valuehelp: 'F4' };
// Keys the browser uses itself; suppressed only when the page has the function.
const PREVENT = new Set(['F1', 'F3', 'F4', 'F8']);

// Esc in a filled field with suggestions (<datalist>) first only closes the
// browser's suggestion list; a second Esc in a row cancels.
let escArmed = null;

function escapeHandledLocally(e) {
  if ($('dialog[open]')) return true; // the dialog closes itself
  if (menuOpen()) {
    toggle.setAttribute('aria-expanded', 'false');
    toggle.focus();
    return true;
  }
  const t = e.target;
  if (t instanceof HTMLInputElement && t.list && t.value !== '' && escArmed !== t) {
    escArmed = t;
    return true;
  }
  return false;
}

doc.addEventListener('keydown', (e) => {
  const action = keyAction(e);
  if (e.key !== 'Escape') escArmed = null;
  if (!action) return;
  if (e.key === 'Escape' && escapeHandledLocally(e)) return;
  escArmed = null;
  // An open dialog keeps the focus: only help and cancel act behind it.
  if ($('dialog[open]') && action !== 'help' && action !== 'cancel') return;
  const button = doc.querySelector(`button[data-fkey="${KEY_OF[action]}"]`);
  if (!button || button.disabled) return;
  if (PREVENT.has(e.key)) e.preventDefault();
  button.click();
});
