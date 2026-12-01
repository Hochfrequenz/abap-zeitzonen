// Browser smoke test of the fixture site (npm run smoke). Every test also
// fails on console errors, page errors, failed requests and HTTP >= 400.
import { test as base, expect } from '@playwright/test';

function watch(page, list) {
  page.on('console', (m) => {
    if (m.type() === 'error') list.push(`console error: ${m.text()}`);
  });
  page.on('pageerror', (e) => list.push(`page error: ${e.message}`));
  page.on('requestfailed', (r) => list.push(`request failed: ${r.url()} ${r.failure()?.errorText}`));
  page.on('response', (r) => {
    if (r.status() >= 400) list.push(`HTTP ${r.status()}: ${r.url()}`);
  });
}

const test = base.extend({
  problems: [
    async ({ page }, use) => {
      const list = [];
      watch(page, list);
      await use(list);
      expect(list, 'console errors and failed requests').toEqual([]);
    },
    { auto: true },
  ],
});

const status = (page) => page.locator('#meldung');

async function execute(page, text) {
  await page.locator('#zeitpunkt').fill(text);
  await page.keyboard.press('F8');
}

test.describe('root redirect', () => {
  for (const [locale, target] of [['de-DE', '/de/index.html'], ['en-US', '/en/index.html']]) {
    test(`${locale} -> ${target}`, async ({ browser }) => {
      const context = await browser.newContext({ locale });
      const page = await context.newPage();
      const list = [];
      watch(page, list);
      await page.goto('/');
      await page.waitForURL(`**${target}`);
      await expect(page.locator('#ok-code')).toBeVisible();
      expect(list).toEqual([]);
      await context.close();
    });
  }
});

for (const lang of ['de', 'en']) {
  test(`${lang}: home page renders`, async ({ page }) => {
    await page.goto(`/${lang}/index.html`);
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    await expect(page.locator('.title-bar').first()).toBeVisible();
    await expect(page.locator('#ok-code')).toBeVisible();
    await expect(page.locator('#zeitpunkt')).toBeVisible();
  });
}

test.describe('picker', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/en/index.html');
  });

  test('repeated hour: two readings, warning', async ({ page }) => {
    await execute(page, '2026-10-25 02:30');
    await expect(page.locator('#ergebnis .result-block')).toHaveCount(2);
    await expect(status(page)).toHaveAttribute('data-type', 'W');
  });

  test('gap: error', async ({ page }) => {
    await execute(page, '2026-03-29 02:30');
    await expect(status(page)).toHaveAttribute('data-type', 'E');
    await expect(page.locator('#ergebnis-titel')).toHaveAttribute('data-type', 'E');
    // The gap path shows what each API answers anyway (one block); a load error would show none.
    await expect(page.locator('#ergebnis .result-block')).toHaveCount(1);
  });

  test('normal day: success', async ({ page }) => {
    await execute(page, '2026-01-15 12:00');
    await expect(status(page)).toHaveAttribute('data-type', 'S');
    await expect(page.locator('#ergebnis .result-block')).toHaveCount(1);
  });

  test('value help opens with F4 and closes with Esc', async ({ page }) => {
    await page.locator('#zeitpunkt').focus();
    await page.keyboard.press('F4');
    await expect(page.locator('#wertehilfe')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('#wertehilfe')).toBeHidden();
  });
});

test.describe('OK code', () => {
  test('known case id navigates to the case page', async ({ page }) => {
    await page.goto('/en/index.html');
    await page.locator('#ok-code').fill('winter');
    await page.keyboard.press('Enter');
    await page.waitForURL('**/en/case/winter.html');
    await expect(page.locator('.title-bar').first()).toBeVisible();
  });

  test('unknown text gives error and keeps focus', async ({ page }) => {
    await page.goto('/en/index.html');
    await page.locator('#ok-code').fill('doesnotexist');
    await page.keyboard.press('Enter');
    await expect(status(page)).toHaveAttribute('data-type', 'E');
    // The message names the code, so this E comes from the OK-code path, not from a load error.
    await expect(status(page)).toContainText('DOESNOTEXIST');
    await expect(page.locator('#ok-code')).toBeFocused();
    expect(new URL(page.url()).pathname).toBe('/en/index.html');
  });
});

test.describe('narrow viewport 375x800', () => {
  test.use({ viewport: { width: 375, height: 800 } });
  for (const url of ['/de/index.html', '/de/api/convert_utclong.html']) {
    test(`no horizontal scroll: ${url}`, async ({ page }) => {
      await page.goto(url);
      await expect(page.locator('.title-bar').first()).toBeVisible();
      const [scroll, client] = await page.evaluate(() => [
        document.documentElement.scrollWidth,
        document.documentElement.clientWidth,
      ]);
      expect(scroll).toBeLessThanOrEqual(client);
    });
  }
});
