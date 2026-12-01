// Takes the console output of a measurement part (ZCL_TZM_RUN_n) and writes the part file:
//
//   node tools/import-part.mjs <console-output.json> <run> [--force] [--root <dir>] [--out <dir>]
//
// The input is JSON { class_name, console_output } with the console output of the class run
// (IF_OO_ADT_CLASSRUN). Only leading and trailing white space of console_output is cut off (R/3 adds
// empty lines), the part is parsed and checked with validatePart (including the digest), and
// the text is written as it is (plus one final line break) to
//   <root>/data/laeufe/<run>/<part>.json, or <out>/<part>.json with --out.
// Stops if the file exists (--force overwrites).
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validatePart } from './schema.mjs';

const readJson = (file) => JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));

export function importPart({ input, run, root, out, force = false }) {
  const projectRoot = root ?? fileURLToPath(new URL('../', import.meta.url));
  if (!/^[a-z0-9-]+$/.test(run ?? '')) {
    throw new Error(`run: must match /^[a-z0-9-]+$/, got ${JSON.stringify(run)}`);
  }
  let wrapper;
  try {
    wrapper = readJson(input);
  } catch (e) {
    throw new Error(`${input}: not JSON (${e.message})`, { cause: e });
  }
  if (typeof wrapper?.console_output !== 'string') {
    throw new Error(`${input}: no console_output (is it the console output of a run part?)`);
  }
  const text = wrapper.console_output.trim();
  let part;
  try {
    part = JSON.parse(text);
  } catch (e) {
    throw new Error(`console_output is not JSON: ${text.slice(0, 200)}`, { cause: e });
  }
  const casesFile = path.join(projectRoot, 'data', 'faelle.json');
  const cases = readJson(casesFile);
  const casesById = new Map(cases.cases.map((c) => [c.id, c]));
  const errs = validatePart(part, casesById);
  if (errs.length > 0) {
    throw new Error(`invalid part:\n  ${errs.slice(0, 20).join('\n  ')}${errs.length > 20 ? `\n  ... ${errs.length - 20} more` : ''}`);
  }
  if (part.run !== run) {
    throw new Error(`run ${part.run} in the part does not match ${run}`);
  }
  const dir = out ? path.resolve(out) : path.join(projectRoot, 'data', 'laeufe', run);
  const target = path.join(dir, `${part.part}.json`);
  if (existsSync(target) && !force) {
    throw new Error(`${target} exists (use --force to overwrite)`);
  }
  mkdirSync(dir, { recursive: true });
  writeFileSync(target, `${text}\n`);
  return target;
}

function main(argv) {
  const args = [];
  const opts = { force: false };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--force') opts.force = true;
    else if (argv[i] === '--root') opts.root = path.resolve(argv[++i]);
    else if (argv[i] === '--out') opts.out = argv[++i];
    else args.push(argv[i]);
  }
  if (args.length !== 2) {
    throw new Error('usage: node tools/import-part.mjs <console-output.json> <run> [--force] [--root <dir>] [--out <dir>]');
  }
  const target = importPart({ input: args[0], run: args[1], ...opts });
  console.log(`wrote ${target}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main(process.argv.slice(2));
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}
