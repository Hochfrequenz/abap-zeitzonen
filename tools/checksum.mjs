// Digest of a measurement run's results.
//
// CANONICAL SERIALISATION (cross-language contract; the ABAP side in plan 2
// must produce byte-identical output; shared vectors live in
// tools/test/fixtures/digest-vectors.json, regenerated with
// `python tools/test/fixtures/make-vectors.py`):
//   - The digest covers `run.results` only (an array, order preserved), not
//     apis, system or zones.
//   - Objects: keys sorted by UTF-16 code unit order (plain JavaScript sort),
//     at every nesting level. This is NOT code point order: an astral
//     character (surrogate pair D800-DBFF first) sorts before U+E000-U+FFFF.
//     ABAP must compare the UTF-16 representation of the keys. Arrays keep
//     their order.
//   - No whitespace anywhere: `{"a":1,"b":[2,3]}`. `[]` and `{}` as such.
//   - Strings are written in double quotes. Only these are escaped:
//       U+0000-U+001F, `"` and `\`.
//     Short forms exist only for \b \f \n \r \t; every other control
//     character is written as \u00xx with four digits and LOWERCASE hex
//     (e.g. \u001f). DEL U+007F, U+2028, U+2029, `/` and all other non-ASCII
//     characters stay literal. Lone surrogates are rejected.
//   - Numbers: integers only, rendered as plain decimal digits (no `+`, no
//     leading zeros, `-` for negatives, no `-0`), range +-(2^53 - 1), which
//     fits ABAP int8. Fractions and exponents are rejected; SAP values are
//     stored as strings or integers.
//   - true, false, null as JSON. undefined and other types are rejected.
//   - The digest is sha256 over the UTF-8 bytes of that string, lower-case hex.
import { createHash } from 'node:crypto';

export function canonicalJson(value) {
  if (value === null) {
    return 'null';
  }
  switch (typeof value) {
    case 'string':
      if (!value.isWellFormed()) {
        throw new Error('string contains a lone surrogate');
      }
      return JSON.stringify(value);
    case 'boolean':
      return JSON.stringify(value);
    case 'number':
      if (!Number.isSafeInteger(value)) {
        throw new Error(`not an integer: ${value}`);
      }
      if (Object.is(value, -0)) {
        throw new Error('negative zero');
      }
      return String(value);
    case 'object':
      if (Array.isArray(value)) {
        return `[${value.map(canonicalJson).join(',')}]`;
      }
      return `{${Object.keys(value)
        .sort()
        .map((k) => `${canonicalJson(k)}:${canonicalJson(value[k])}`)
        .join(',')}}`;
    default:
      throw new Error(`unsupported value of type ${typeof value}`);
  }
}

export function resultsDigest(run) {
  return createHash('sha256').update(canonicalJson(run.results), 'utf8').digest('hex');
}
