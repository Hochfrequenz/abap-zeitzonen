// Runs html-validate on the generated site. Directory: SITE_DIR (default "site").
// A small wrapper because "${SITE_DIR:-site}" is sh syntax and does not work in cmd.exe.
// An existing directory without .html files fails on purpose: an empty site is a build bug.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const dir = (process.env.SITE_DIR || 'site').replaceAll('\\', '/').replace(/\/+$/, '');
if (!existsSync(dir)) {
  console.error(`lint:html: directory "${dir}" does not exist; build the site first (npm run build).`);
  process.exit(1);
}
const bin = fileURLToPath(new URL('../node_modules/html-validate/bin/html-validate.mjs', import.meta.url));
if (!existsSync(bin)) {
  console.error('lint:html: html-validate is not installed; run npm ci.');
  process.exit(1);
}
const result = spawnSync(process.execPath, [bin, `${dir}/**/*.html`], { stdio: 'inherit' });
if (result.error) {
  console.error(`lint:html: could not run html-validate: ${result.error.message}`);
  process.exit(1);
}
if (result.signal) {
  console.error(`lint:html: html-validate was terminated by signal ${result.signal}`);
  process.exit(1);
}
process.exit(result.status ?? 1);
