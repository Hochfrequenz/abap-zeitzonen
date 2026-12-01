import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveOkCode, keyAction } from '../../site-src/ok-code.mjs';

const index = [
  { id: 'he-doppelt-1', href: '../fall/he-doppelt-1.html' },
  { id: 'winter', href: '../fall/winter.html' },
  { id: 'convert_time_stamp', href: '../api/convert_time_stamp.html' },
];

test('ok-code: /n and case are ignored like a transaction code', () => {
  assert.deepEqual(resolveOkCode('/nHE-DOPPELT-1', index), { href: '../fall/he-doppelt-1.html' });
  assert.deepEqual(resolveOkCode('he-doppelt-1', index), { href: '../fall/he-doppelt-1.html' });
  assert.deepEqual(resolveOkCode('  /NWinter ', index), { href: '../fall/winter.html' });
});

test('ok-code: an api name with spaces finds the api id', () => {
  assert.deepEqual(resolveOkCode('CONVERT TIME STAMP', index), { href: '../api/convert_time_stamp.html' });
});

test('ok-code: unknown input is an error, empty input is null', () => {
  const r = resolveOkCode('SE38', index);
  assert.ok(r && typeof r.error === 'string' && r.error.length > 0);
  assert.equal(r.href, undefined);
  assert.equal(resolveOkCode('', index), null);
  assert.equal(resolveOkCode('   ', index), null);
  assert.equal(resolveOkCode('/n', index), null);
});

const ev = (key, extra = {}) => ({
  key, shiftKey: false, ctrlKey: false, altKey: false, metaKey: false, repeat: false, isComposing: false, ...extra,
});

test('keyAction maps the SAP function keys', () => {
  assert.equal(keyAction(ev('F8')), 'execute');
  assert.equal(keyAction(ev('F3')), 'back');
  assert.equal(keyAction(ev('F3', { shiftKey: true })), 'exit');
  assert.equal(keyAction(ev('F12')), 'cancel');
  assert.equal(keyAction(ev('Escape')), 'cancel');
  assert.equal(keyAction(ev('F1')), 'help');
  assert.equal(keyAction(ev('F4')), 'valuehelp');
});

test('keyAction ignores modifiers, repeats, composition and other keys', () => {
  assert.equal(keyAction(ev('F3', { ctrlKey: true })), null);
  assert.equal(keyAction(ev('F8', { altKey: true })), null);
  assert.equal(keyAction(ev('F1', { metaKey: true })), null);
  assert.equal(keyAction(ev('F8', { shiftKey: true })), null);
  assert.equal(keyAction(ev('F8', { repeat: true })), null);
  assert.equal(keyAction(ev('F8', { isComposing: true })), null);
  assert.equal(keyAction(ev('a')), null);
  assert.equal(keyAction(ev('Enter')), null);
});
