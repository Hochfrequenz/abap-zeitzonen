// The command field (OK code) and the function keys, as pure functions.
// Runs unchanged in the browser and in Node: no imports, no DOM access.

// Strips the transaction prefix /n and surrounding blanks; case-insensitive.
function normalise(input) {
  return String(input ?? '').trim().replace(/^\/n/i, '').trim().toLowerCase();
}

// Loose key: blanks, underscores and hyphens do not matter, so that an api
// name such as "CONVERT TIME STAMP" finds the id convert_time_stamp.
const loose = (s) => s.replace(/[\s_-]+/g, '');

// index: [{ id, href }] from the page's <datalist>. Returns { href } for a
// known id, { error } for an unknown one, null for an empty input.
// The error is the normalised code; the page words the message itself.
export function resolveOkCode(input, index) {
  const code = normalise(input);
  if (code === '') {
    return null;
  }
  const list = Array.isArray(index) ? index : [];
  const exact = list.find((e) => String(e.id).toLowerCase() === code);
  if (exact) {
    return { href: exact.href };
  }
  const key = loose(code);
  const near = list.find((e) => loose(String(e.id).toLowerCase()) === key);
  if (near) {
    return { href: near.href };
  }
  return { error: code.toUpperCase() };
}

const PLAIN = {
  F8: 'execute',
  F3: 'back',
  F12: 'cancel',
  Escape: 'cancel',
  F1: 'help',
  F4: 'valuehelp',
};

// eventLike: { key, shiftKey, ctrlKey, altKey, metaKey, repeat, isComposing }.
// Returns the function the key stands for, or null. Ctrl, Alt and Meta always
// mean "not ours"; Shift is only meaningful with F3 (exit).
export function keyAction(e) {
  if (!e || e.isComposing || e.repeat || e.ctrlKey || e.altKey || e.metaKey) {
    return null;
  }
  if (e.shiftKey) {
    return e.key === 'F3' ? 'exit' : null;
  }
  return Object.hasOwn(PLAIN, e.key) ? PLAIN[e.key] : null;
}
