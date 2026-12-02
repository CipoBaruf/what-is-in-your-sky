/**
 * v2.14.2 (FR-PHONE-17, V214-39..V214-44; D-1142..D-1144): a phone page asks before it follows the phone, at 390 × 844
 * in both languages, under `stubOrientation` with and without a motion request. The live page (the stars page folded into it in R222) and
 * the pass detail each show "Use your phone to look at the sky?" — since v3.0.1 (FR-PHONE-17 as amended, D-1324) never
 * on load, only at the lift of the first tap on the sky; a drag asks nothing, and `follow`'s press asks the system
 * itself with no dialog — focus on `[ allow ]`; `[ allow ]` asks once inside its click and follows, `[ not now ]` and
 * `Esc` leave the page as it opened. Once answered, the other pages and a reload in the tab do not ask again; a wide
 * window never asks. Axe on the open dialog.
 *
 *   npx playwright test follow-ask --project=chromium
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { seedStoredRun } from './liveHelpers';
import { aimedAt, orientationAsks, stubOrientation } from './orientation';

type Locale = 'en' | 'es';
type Which = 'live' | 'detail';

const WORDS = {
  en: { question: 'Use your phone to look at the sky?', allow: 'allow', notNow: 'not now', openGuide: /Open guide/ },
  es: { question: '¿Usar el teléfono para mirar el cielo?', allow: 'permitir', notNow: 'ahora no', openGuide: /Abrir la guía/ },
} as const;
const PAGES: readonly Which[] = ['live', 'detail'];

/** Until the stub has dispatched `n` more readings than it had, so an Android question has had its chance to open. */
async function readingsPass(page: Page, n = 3): Promise<void> {
  const at = await page.evaluate(() => (window as unknown as { __orientationNext: number }).__orientationNext);
  await expect.poll(() => page.evaluate(() => (window as unknown as { __orientationNext: number }).__orientationNext)).toBeGreaterThanOrEqual(at + n);
}

/** The page as a reader opens it from a settled home, the dome the saved view; returns the page's layout. */
async function openPage(page: Page, which: Which, locale: Locale): Promise<Locator> {
  await seedStoredRun(page, { locale, settled: true, prefs: { chartView: 'dome' } });
  switch (which) {
    case 'live':
      await page.evaluate(() => {
        window.location.hash = '#live';
      });
      return page.getByTestId('live-layout');
    case 'detail':
      await page.locator('article[data-pass-id]').first().getByRole('button', { name: WORDS[locale].openGuide }).click();
      return page.getByTestId('pass-layout');
  }
}

const question = (page: Page): Locator => page.getByTestId('follow-ask');
const control = (root: Locator): Locator => root.getByTestId('live-follow-control');

/** Where a finger lands on the sky: the drawing slot's middle, a third of the way down, clear of the sheet. */
async function skyPoint(root: Locator): Promise<{ x: number; y: number }> {
  const drawing = root.locator('[data-slot="drawing"]');
  await expect(drawing).toBeVisible({ timeout: 30_000 });
  const box = (await drawing.boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 };
  return { x: box.x + box.width / 2, y: box.y + box.height / 3 };
}

/** D-986's moment: a tap on the sky, through the DevTools protocol's touch events (pointer events on a touch page). */
async function tapSky(page: Page, root: Locator): Promise<void> {
  const { x, y } = await skyPoint(root);
  await page.touchscreen.tap(x, y);
}

/** A one-finger drag across the sky, 80 px to the right in eight moves: the finger taking the sky, which asks nothing. */
async function dragSky(page: Page, root: Locator): Promise<void> {
  const { x, y } = await skyPoint(root);
  const cdp = await page.context().newCDPSession(page);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', dx: number) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: x + dx, y }] });
  await touch('touchStart', 0);
  for (let step = 1; step <= 8; step += 1) await touch('touchMove', step * 10);
  await touch('touchEnd', 80);
  await cdp.detach();
}

/** The page has opened and settled with no question: the control drawn, and a beat for any effect to run. */
async function openedUnasked(page: Page, root: Locator, request: boolean): Promise<void> {
  await expect(control(root)).toBeAttached({ timeout: 30_000 });
  if (!request) await readingsPass(page);
  await expect(page.getByRole('dialog')).toHaveCount(0);
}

for (const locale of ['en', 'es'] as const) {
  const words = WORDS[locale];
  test.describe(`the follow question at 390 × 844, ${locale} (FR-PHONE-17)`, () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

    for (const which of PAGES) {
      test(`${which}, iOS: no dialog on load or after a drag; a tap on the sky opens it, focus on allow, no axe violation; allow asks once and follows`, async ({ page }) => {
        await stubOrientation(page, { answer: 'granted', readings: [aimedAt(90, 30)] });
        const root = await openPage(page, which, locale);
        await openedUnasked(page, root, true);
        await dragSky(page, root);
        await expect(page.getByRole('dialog')).toHaveCount(0);
        expect(await orientationAsks(page)).toBe(0);
        await tapSky(page, root);
        const shown = page.getByRole('dialog', { name: words.question });
        await expect(shown).toBeVisible();
        await expect(shown).toHaveAttribute('aria-modal', 'true');
        await expect(shown.getByRole('button')).toHaveText([words.allow, words.notNow]);
        await expect(page.getByTestId('follow-ask-allow')).toBeFocused();
        expect(await orientationAsks(page)).toBe(0);
        const results = await new AxeBuilder({ page }).include('[data-testid="follow-ask"]').analyze();
        expect(results.violations, JSON.stringify(results.violations, null, 2)).toEqual([]);
        await page.getByTestId('follow-ask-allow').click();
        await expect(question(page)).toHaveCount(0);
        expect(await orientationAsks(page)).toBe(1);
        await expect(control(root)).toHaveAttribute('aria-pressed', 'true');
        await expect(root.locator('[data-follow="true"]').first()).toBeAttached({ timeout: 15_000 });
      });

      test(`${which}, iOS: not now asks nothing and leaves following off; a reload in the tab does not ask again`, async ({ page }) => {
        await stubOrientation(page, { answer: 'granted', readings: [aimedAt(90, 30)] });
        const root = await openPage(page, which, locale);
        await openedUnasked(page, root, true);
        await tapSky(page, root);
        await expect(question(page)).toBeVisible();
        await page.getByTestId('follow-ask-not-now').click();
        await expect(question(page)).toHaveCount(0);
        expect(await orientationAsks(page)).toBe(0);
        await expect(control(root)).toHaveAttribute('aria-pressed', 'false');
        await page.reload();
        await openedUnasked(page, root, true);
        await tapSky(page, root);
        await expect(question(page)).toHaveCount(0);
      });
    }

    test('iOS: follow’s press asks the system once and shows no dialog; a tap after it asks nothing', async ({ page }) => {
      await stubOrientation(page, { answer: 'granted', readings: [aimedAt(90, 30)] });
      const root = await openPage(page, 'live', locale);
      await openedUnasked(page, root, true);
      await control(root).click();
      await expect(control(root)).toHaveAttribute('aria-pressed', 'true');
      expect(await orientationAsks(page)).toBe(1);
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await tapSky(page, root);
      await expect(page.getByRole('dialog')).toHaveCount(0);
      expect(await orientationAsks(page)).toBe(1);
    });

    test('Android: the first reading with a north shows nothing, a tap does; Esc is not now, and the next page does not ask', async ({ page }) => {
      await stubOrientation(page, { answer: 'granted', readings: [aimedAt(90, 30)], request: false });
      const root = await openPage(page, 'live', locale);
      await openedUnasked(page, root, false);
      await tapSky(page, root);
      await expect(question(page)).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(question(page)).toHaveCount(0);
      await expect(root).toBeVisible();
      await expect(control(root)).toHaveAttribute('aria-pressed', 'false');
      await expect(root.getByTestId('sky-chart')).toHaveAttribute('data-view', 'dome');
      await page.evaluate(() => {
        window.location.hash = '#pass';
      });
      await page.locator('article[data-pass-id]').first().getByRole('button', { name: words.openGuide }).click();
      const detail = page.getByTestId('pass-layout');
      await openedUnasked(page, detail, false);
      await tapSky(page, detail);
      await expect(question(page)).toHaveCount(0);
      await expect(control(detail)).toHaveAttribute('aria-pressed', 'false');
    });

    test('Android: allow follows at once and saves the allow, so the next visit follows unasked', async ({ page }) => {
      await stubOrientation(page, { answer: 'granted', readings: [aimedAt(90, 30)], request: false });
      const root = await openPage(page, 'live', locale);
      await openedUnasked(page, root, false);
      await tapSky(page, root);
      await expect(question(page)).toBeVisible();
      await page.getByTestId('follow-ask-allow').click();
      await expect(control(root)).toHaveAttribute('aria-pressed', 'true');
      await expect.poll(() => page.evaluate(() => (JSON.parse(localStorage.getItem('wiys:prefs:v1') ?? '{}') as { followGranted?: boolean }).followGranted)).toBe(true);
      // A later visit: a new session.
      await page.evaluate(() => {
        sessionStorage.clear();
      });
      await page.reload();
      await expect(control(root)).toHaveAttribute('aria-pressed', 'true', { timeout: 30_000 });
      await readingsPass(page);
      await expect(question(page)).toHaveCount(0);
    });
  });
}

test.describe('the follow question on wide (FR-PHONE-17)', () => {
  test.use({ viewport: { width: 1280, height: 800 }, hasTouch: true });

  for (const request of [true, false]) {
    test(`a wide window never asks, ${request ? 'with' : 'without'} a request`, async ({ page }) => {
      await stubOrientation(page, { answer: 'granted', readings: [aimedAt(90, 30)], request });
      const root = await openPage(page, 'live', 'en');
      await expect(root).toBeVisible({ timeout: 30_000 });
      await expect(root.getByTestId('follow-toggle')).toBeAttached();
      if (!request) await readingsPass(page);
      await expect(question(page)).toHaveCount(0);
    });
  }
});

/** v2.14.3: the dialog is centred and inside the screen on every phone, portrait and landscape, in both languages. */
const PHONES = [
  [320, 568],
  [360, 780],
  [375, 667],
  [390, 844],
  [412, 915],
  [430, 932],
  [667, 375],
  [844, 390],
] as const;
test.describe('the follow question fits every phone (FR-PHONE-17)', () => {
  test.use({ hasTouch: true });
  for (const [width, height] of PHONES) {
    for (const locale of ['en', 'es'] as const) {
      test(`${String(width)} × ${String(height)}, ${locale}: centred, inside the screen, no sideways scroll`, async ({ page }) => {
        await page.setViewportSize({ width, height });
        await stubOrientation(page, { answer: 'granted', readings: [aimedAt(90, 30)] });
        const root = await openPage(page, 'live', locale);
        await openedUnasked(page, root, true);
        await tapSky(page, root);
        const shown = question(page);
        await expect(shown).toBeVisible();
        const box = (await shown.boundingBox()) ?? { x: -1, y: -1, width: 0, height: 0 };
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(width + 0.5);
        expect(box.y).toBeGreaterThanOrEqual(0);
        expect(box.y + box.height).toBeLessThanOrEqual(height + 0.5);
        expect(Math.abs(box.x - (width - box.x - box.width)), 'as far from the left edge as from the right').toBeLessThanOrEqual(1);
        for (const id of ['follow-ask-allow', 'follow-ask-not-now']) {
          const b = (await page.getByTestId(id).boundingBox()) ?? { x: -1, y: 0, width: 0, height: 0 };
          expect(b.x).toBeGreaterThanOrEqual(box.x);
          expect(b.x + b.width).toBeLessThanOrEqual(box.x + box.width + 0.5);
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      });
    }
  }
});
