/**
 * R148 (FR-FULL-1, FR-FULL-3, FR-FULL-4, FR-FULL-6; US-43 AC1..AC4; D-918, D-919, D-921): the compact live page is
 * the sky. At 390 × 844, 390 × 667 and 360 × 640, in every view and both languages: `chart-box`'s edges are within
 * 1 px of the viewport's and the page does not scroll; with the sheet closed the head, `[ controls ]` and the hint
 * together cover at most `FULL_OVERLAY_MAX_SHARE` of the box (the card, which goes on the reader's first pick, is not
 * counted); the sheet, open with the list open on a run of twenty passes, is at or under `SHEET_MAX_SHARE` of the
 * viewport's height, its body scrolls where its rows are taller than that, and the page never scrolls. The numbers
 * are the Done note's.
 *
 * R157 (FR-PHONE-3, FR-PHONE-4, FR-PHONE-5; US-45 AC3..AC5; D-964..D-966, D-981): on a touch phone at 360 × 780 and
 * 390 × 844 in both languages, the bottom row holds `[ follow ]` then `[ controls ]`, each a target, on one baseline at
 * the box's bottom-right; the facing readout is one line in the box's top-right corner, clear of the head; and the
 * touch hint is drawn whole — its node's `scrollWidth` equals its `clientWidth`, no clause cut — in the row above the
 * two controls. The overlay's share counts the readout, and `[ follow ]` at the sizes FR-FULL-3 names.
 *
 * R150 (FR-GYRO-7, FR-GYRO-8, FR-GYRO-10; US-44 AC5, AC6): at 844 × 390 the sheet is the same bottom sheet — its
 * bottom edge on the viewport's, the full width, at most `SHEET_MAX_SHARE` of the height, its body scrolling; the
 * sheet ends with the satellites under `Up now` (R237, FR-REV-2), inside the scrolling body; and touch
 * drags on the head row: 40 px snaps back, 80 px closes, a short fast flick closes.
 *
 * The seed is `seedStoredRun`'s stored run at Neuquén with the elements refused (FR-OFF-8), so the run is the
 * page's and no recompute replaces it; the twenty passes are the run's first-day passes and copies two minutes on.
 *
 *   npx playwright test live-full --project=chromium
 */
import { expect, test, type Page } from '@playwright/test';
import { FULL_OVERLAY_MAX_SHARE, SHEET_FLICK_PX_PER_MS, SHEET_MAX_SHARE, SHEET_SWIPE_CLOSE_PX } from '../../src/lib/layout';
import { closeSheet, domeDrawn, headerEnd, openSheet, seedStoredRun, sheetOrder, STORED_RUN, stripFilled, type StoredRun } from './liveHelpers';
import { aimedAt, stubOrientation } from './orientation';

/** v2.14.2 (FR-PHONE-17): the phone's follow question answered for the visit (`useFollow.ts`'s `FOLLOW_ASKED_KEY`), so these cases read the page under it; `follow-ask.spec.ts` owns the question. */
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem('wiys:followAsked:v1', '1');
  });
});

const SIZES = [
  [390, 844],
  [390, 667],
  [360, 640],
] as const;
const VIEWS = ['polar', 'dome', 'window'] as const;
const LOCALES = ['en', 'es'] as const;
const DAY = 86_400_000;

interface RunPass {
  id: string;
  noradId: number;
  start: { t: number };
  peak: { t: number };
  end: { t: number };
  track: { t: number }[];
}

/** The run's passes inside the page's 24 h, and copies two and four minutes on until there are twenty. */
const TWENTY: StoredRun = (() => {
  const passes = STORED_RUN.passes as RunPass[];
  const shift = (pass: RunPass, ms: number): RunPass => ({
    ...pass,
    id: `${String(pass.noradId)}-${String(pass.start.t + ms)}`,
    start: { ...pass.start, t: pass.start.t + ms },
    peak: { ...pass.peak, t: pass.peak.t + ms },
    end: { ...pass.end, t: pass.end.t + ms },
    track: pass.track.map((point) => ({ ...point, t: point.t + ms })),
  });
  const firstDay = passes.filter((pass) => pass.start.t <= STORED_RUN.computedAt + DAY);
  const out = [...firstDay];
  for (let ms = 120_000; out.length < 20; ms += 120_000) for (const pass of firstDay) if (out.length < 20) out.push(shift(pass, ms));
  return { ...STORED_RUN, passes: [...out, ...passes.filter((pass) => pass.start.t > STORED_RUN.computedAt + DAY)].sort((a, b) => a.start.t - b.start.t) };
})();

/** `seedStoredRun`'s prefs for a view: the window seeds no `chartView` (a fresh profile), the others the saved one. */
const viewPrefs = (view: (typeof VIEWS)[number]): Record<string, unknown> => ({ chartView: view === 'window' ? undefined : view });

async function openLive(page: Page, locale: (typeof LOCALES)[number], view: (typeof VIEWS)[number]): Promise<void> {
  await seedStoredRun(page, { locale, prefs: viewPrefs(view), run: TWENTY, elements: 'down' });
  await page.goto('/#live');
  await page.reload();
  const layout = page.getByTestId('live-layout');
  await expect(layout).toBeVisible({ timeout: 30_000 });
  await expect(layout).toHaveAttribute('data-shape', 'full');
  await expect(layout.locator(`[data-drawing="${view}"]`)).toBeAttached({ timeout: 30_000 });
  if (view === 'dome') await domeDrawn(page);
  await stripFilled(page);
}

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

async function box(page: Page, testId: string): Promise<Box> {
  const found = await page.getByTestId(testId).boundingBox();
  if (!found) throw new Error(`${testId} has no box`);
  return found;
}

/**
 * R150 (FR-GYRO-8) → R237 (FR-REV-2, D-1326): the satellites' heading is the rail's, `Up now` / `Arriba ahora`; `n` is
 * the drawn passes, the rows of the open list that carry a pass, and the list stands inside the sheet's body.
 */
async function satellitesCounted(page: Page, locale: (typeof LOCALES)[number]): Promise<number> {
  const satellites = page.getByTestId('live-satellites');
  await expect(satellites.getByTestId('chart-legend-slot')).toHaveCount(1);
  const n = await satellites.locator('[data-testid="chart-legend"] [data-pass-id]').count();
  await expect(satellites.getByRole('heading', { level: 2 })).toHaveText(locale === 'en' ? 'Up now' : 'Arriba ahora');
  await expect(page.getByTestId('sheet-body').getByTestId('live-satellites')).toHaveCount(1);
  return n;
}

/**
 * R150 (FR-GYRO-8): a touch drag on the sheet's head row, `dy` px down in `steps` moves `stepMs` apart, through the
 * DevTools protocol's touch events (the page has touch, so the browser makes them pointer events).
 */
async function touchDrag(page: Page, dy: number, steps: number, stepMs: number): Promise<void> {
  const place = await box(page, 'sheet-place');
  const x = place.x + Math.min(place.width / 2, 40);
  const y = place.y + place.height / 2;
  const cdp = await page.context().newCDPSession(page);
  const touch = async (type: 'touchStart' | 'touchMove' | 'touchEnd', at: number): Promise<void> => {
    await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: at }] });
  };
  await touch('touchStart', y);
  for (let step = 1; step <= steps; step += 1) {
    if (stepMs > 0) await page.waitForTimeout(stepMs);
    await touch('touchMove', y + (dy * step) / steps);
  }
  if (stepMs > 0) await page.waitForTimeout(stepMs);
  await touch('touchEnd', y + dy);
  await cdp.detach();
}

/** R157 (FR-PHONE-4): the corner readout's drawn line — its paragraph, the surface — and not the target-tall row it is centred in. */
async function lineBox(page: Page, testId: string): Promise<Box> {
  const found = await page.getByTestId(testId).locator('p').first().boundingBox();
  if (!found) throw new Error(`${testId} has no line`);
  return found;
}

const scrolls = (page: Page): Promise<boolean> => page.evaluate(() => document.documentElement.scrollHeight > window.innerHeight + 1 || document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);

for (const locale of LOCALES) {
  for (const [width, height] of SIZES) {
    test.describe(`FR-FULL at ${String(width)} × ${String(height)}, ${locale}`, () => {
      test.use({ viewport: { width, height }, hasTouch: true });

      for (const view of VIEWS) {
        test(`the ${view}: the box is the screen, the overlay under its share, the sheet under its share with the list open and the page never scrolls (FR-FULL-1, FR-FULL-3, FR-FULL-4)`, async ({ page }) => {
          await openLive(page, locale, view);
          // FR-FULL-1: `chart-box`'s edges within a pixel of the viewport's, no page scroll — R232 (FR-REV-1, D-1325): its top under the header's row.
          const chart = await box(page, 'chart-box');
          const top = await headerEnd(page);
          expect(top, 'the header is one row').toBeGreaterThan(30);
          expect(Math.abs(chart.x), 'left edge').toBeLessThanOrEqual(1);
          expect(Math.abs(chart.y - top), 'top edge').toBeLessThanOrEqual(1);
          expect(Math.abs(chart.x + chart.width - width), 'right edge').toBeLessThanOrEqual(1);
          expect(Math.abs(chart.y + chart.height - height), 'bottom edge').toBeLessThanOrEqual(1);
          expect(await scrolls(page), 'the page scrolls').toBe(false);
          test.info().annotations.push({ type: 'chart-box', description: `${locale} ${view} ${String(width)}×${String(height)}: ${String(Math.round(chart.x))},${String(Math.round(chart.y))} ${String(Math.round(chart.width))}×${String(Math.round(chart.height))}` });

          // FR-STRIP-1: nothing visible is up at the seed's instant, so the strip offers the pass at the box's foot —
          // since R229 two text rows (D-1323).
          await expect(page.getByTestId('live-strip')).toHaveAttribute('data-kind', 'next');
          const strip = await box(page, 'live-strip');
          expect(strip.x).toBeGreaterThanOrEqual(0);
          expect(strip.x + strip.width).toBeLessThanOrEqual(width + 0.5);
          expect(strip.y + strip.height).toBeLessThanOrEqual(height + 0.5);
          expect(strip.height, 'two text rows').toBeLessThanOrEqual(50);
          // FR-FULL-3: with the sheet closed, the head, the button and the hint cover at most FULL_OVERLAY_MAX_SHARE.
          await expect(page.getByTestId('live-sheet')).toHaveAttribute('data-open', 'false');
          const parts = [await box(page, 'live-head'), await box(page, 'live-controls')];
          const hint = page.getByTestId('sky-hint');
          if ((await hint.count()) > 0) parts.push(await box(page, 'sky-hint'));
          else expect(view, 'only the polar chart has no hint').toBe('polar');
          // R157 (FR-PHONE-4): the corner readout's line counts with the three. (FR-PHONE-3) `[ follow ]` on the bottom row —
          // this is a touch phone — counts too at the two sizes FR-FULL-3 names; at 360 × 640 the Spanish window's five
          // parts come to 0.123, so there the sum is the spec's own, the three and the readout (D-981).
          const readout = view === 'polar' ? [] : [await lineBox(page, 'sky-corner-readout')];
          const follow = await box(page, 'live-follow-control');
          const area = (list: Box[]): number => list.reduce((sum, part) => sum + part.width * part.height, 0);
          const share = area([...parts, ...readout]) / (width * height);
          const withFollow = area([...parts, ...readout, follow]) / (width * height);
          expect(share, `the overlay covers ${share.toFixed(3)} of the box`).toBeLessThanOrEqual(FULL_OVERLAY_MAX_SHARE);
          if (height !== 640) expect(withFollow, `the overlay with [ follow ] covers ${withFollow.toFixed(3)} of the box`).toBeLessThanOrEqual(FULL_OVERLAY_MAX_SHARE);
          test.info().annotations.push({ type: 'overlay', description: `${locale} ${view} ${String(width)}×${String(height)}: ${share.toFixed(3)} of the box, ${withFollow.toFixed(3)} with [ follow ]` });
          // The head at the top-left, the button at the bottom-right, each inside the box; the hint at the bottom-left.
          const [head, controls] = parts;
          if (!head || !controls) throw new Error('no head or controls');
          expect(head.y).toBeLessThan(height / 4);
          expect(head.x).toBeLessThan(width / 4);
          expect(controls.y + controls.height).toBeLessThanOrEqual(height + 0.5);
          expect(controls.x + controls.width).toBeLessThanOrEqual(width + 0.5);
          expect(controls.x).toBeGreaterThan(width / 2);
          expect(controls.width).toBeGreaterThanOrEqual(43.5);
          expect(controls.height).toBeGreaterThanOrEqual(43.5);
          const hintBox = parts[2];
          if (hintBox) {
            expect(hintBox.x).toBeLessThan(width / 4);
            expect(hintBox.y + hintBox.height).toBeLessThanOrEqual(height + 0.5);
            expect(hintBox.y).toBeGreaterThan(height / 2);
            expect(hintBox.x + hintBox.width).toBeLessThanOrEqual(width + 0.5);
          }
          expect(controls.y + controls.height, 'the button above the strip').toBeLessThanOrEqual(strip.y + 0.5);
          // Every line of the head fits: nothing is cut past the box.
          expect(head.x + head.width).toBeLessThanOrEqual(width + 0.5);

          // FR-FULL-4: the sheet, open with the list open, at or under SHEET_MAX_SHARE of the height; its body scrolls
          // where the rows are taller than that; the page does not scroll; the box is unchanged (FR-FULL-6).
          await openSheet(page);
          // R150 (FR-GYRO-10) → R237 (FR-REV-2): the list is open with no tap, under `Up now` — the passes drawn at the shown instant.
          const n = await satellitesCounted(page, locale);
          const sheet = await box(page, 'live-sheet');
          expect(sheet.height, `the sheet is ${String(Math.round(sheet.height))} px of ${String(height)}`).toBeLessThanOrEqual(SHEET_MAX_SHARE * height + 1);
          expect(Math.abs(sheet.width - width), 'the full width').toBeLessThanOrEqual(1);
          expect(Math.abs(sheet.y + sheet.height - height), 'at the bottom').toBeLessThanOrEqual(1);
          const body = await page.getByTestId('sheet-body').evaluate((el) => ({ scrollHeight: el.scrollHeight, clientHeight: el.clientHeight }));
          const rowsTaller = body.scrollHeight > body.clientHeight + 1;
          if (rowsTaller) expect(Math.abs(sheet.height - SHEET_MAX_SHARE * height), 'the sheet at its share, its body scrolling').toBeLessThanOrEqual(1);
          test.info().annotations.push({ type: 'sheet', description: `${locale} ${view} ${String(width)}×${String(height)}: ${String(Math.round(sheet.height))} px with the list open (${(sheet.height / height).toFixed(2)} of ${String(height)}), the body ${rowsTaller ? 'scrolling' : 'whole'}, the heading's count ${String(n)}` });
          expect(await scrolls(page), 'the page scrolls with the sheet open').toBe(false);
          expect(await box(page, 'chart-box')).toEqual(chart);
          // The sheet's head stays while the body scrolls.
          await page.getByTestId('sheet-body').evaluate((el) => {
            el.scrollTop = el.scrollHeight;
          });
          await expect(page.getByTestId('sheet-head')).toBeInViewport({ ratio: 1 });
          await expect(page.getByTestId('sheet-close')).toBeVisible();
          // Every row of FR-GYRO-10 is in the sheet, in order; R222 (FR-LAND-3): `Up from <place>` last, in view at the body's end. R152 (FR-GYRO-1): on this touch profile `[ follow the phone ]` is the row after the view row.
          // R216 (FR-NOW-1, D-1239): in the rail's group order.
          const order = await sheetOrder(page);
          expect(order).toEqual(['live-context', 'live-view-row', 'live-follow', 'live-facing', 'live-timeline', 'live-layers', 'live-satellites', 'live-up-from', 'app-footer']);
          await expect(page.getByTestId('live-up-from')).toBeInViewport();
          await closeSheet(page);
          expect(await box(page, 'chart-box')).toEqual(chart);
        });
      }
    });
  }

  for (const [width, height] of [
    [360, 780],
    [390, 844],
  ] as const) {
    test.describe(`FR-PHONE at ${String(width)} × ${String(height)}, ${locale}`, () => {
      test.use({ viewport: { width, height }, hasTouch: true });

      test('the bottom row’s two controls, the readout in the corner and the touch hint whole above them (FR-PHONE-3, FR-PHONE-4, FR-PHONE-5)', async ({ page }) => {
        // The specs' own motion permission (D-946): granted on the tap, a reading where the window already looks.
        await stubOrientation(page, { answer: 'granted', readings: [aimedAt(0, 30)] });
        await openLive(page, locale, 'window');
        // FR-PHONE-3: `[ follow ]` then `[ controls ]`, one row at the box's bottom-right over the strip (R213, FR-STRIP-1), each at least 44 × 44.
        const row = page.getByTestId('live-bottom-row');
        expect(await row.evaluate((el) => [...el.children].map((child) => child.getAttribute('data-testid')))).toEqual(['live-follow-control', 'live-controls']);
        const follow = await box(page, 'live-follow-control');
        const controls = await box(page, 'live-controls');
        const strip = await box(page, 'live-strip');
        await expect(page.getByTestId('live-follow-control')).toHaveText(locale === 'en' ? 'follow' : 'seguir');
        await expect(page.getByTestId('live-follow-control')).toHaveAttribute('aria-pressed', 'false');
        for (const part of [follow, controls]) {
          expect(part.width).toBeGreaterThanOrEqual(43.5);
          expect(part.height).toBeGreaterThanOrEqual(43.5);
          expect(part.y + part.height).toBeLessThanOrEqual(height + 0.5);
          expect(part.y + part.height, 'over the strip').toBeLessThanOrEqual(strip.y + 0.5);
          expect(part.y + part.height, 'right over it').toBeGreaterThan(strip.y - 60);
        }
        expect(Math.abs(follow.y - controls.y), 'one row').toBeLessThanOrEqual(1);
        expect(follow.x + follow.width, 'follow before controls').toBeLessThanOrEqual(controls.x + 0.5);
        expect(controls.x + controls.width).toBeLessThanOrEqual(width + 0.5);

        // FR-PHONE-4: the readout, one line in the box's top-right corner, clear of the head.
        const head = await box(page, 'live-head');
        const readout = await lineBox(page, 'sky-corner-readout');
        await expect(page.getByTestId('sky-corner-readout')).toHaveText(locale === 'en' ? /^Facing / : /^Hacia /);
        expect(readout.height, 'one line').toBeLessThanOrEqual(21);
        expect(readout.y).toBeLessThan(head.y + head.height);
        expect(readout.x, 'clear of the head').toBeGreaterThanOrEqual(head.x + head.width);
        expect(readout.x + readout.width).toBeLessThanOrEqual(width + 0.5);
        expect(readout.x + readout.width).toBeGreaterThan(width - 40);
        const readoutText = (await page.getByTestId('sky-corner-readout').textContent()) ?? '';
        test.info().annotations.push({ type: 'readout', description: `${locale} ${String(width)}×${String(height)}: "${readoutText}" in ${String(Math.round(readout.width))} px` });

        // FR-PHONE-5: the touch hint, two clauses, drawn whole above the two controls.
        const hint = page.getByTestId('sky-hint');
        await expect(hint).toHaveAttribute('data-pointer', 'coarse');
        await expect(hint).toHaveText(locale === 'en' ? 'drag to turn · pinch to zoom' : 'arrastrá para girar · pellizcá para acercar');
        const fits = await hint.evaluate((el) => ({ scrollWidth: el.scrollWidth, clientWidth: el.clientWidth, overflow: getComputedStyle(el).textOverflow }));
        expect(fits.scrollWidth, 'no clause cut').toBe(fits.clientWidth);
        expect(fits.overflow).not.toBe('ellipsis');
        const hintBox = await box(page, 'sky-hint');
        expect(hintBox.y + hintBox.height, 'above the row').toBeLessThanOrEqual(Math.min(follow.y, controls.y) + 0.5);
        expect(hintBox.x + hintBox.width).toBeLessThanOrEqual(width + 0.5);
        test.info().annotations.push({ type: 'hint', description: `${locale} ${String(width)}×${String(height)}: ${String(Math.round(hintBox.width))} × ${String(Math.round(hintBox.height))}` });

        // Following: the readout goes, the row stays (FR-GYRO-5 as amended).
        await page.getByTestId('live-follow-control').click();
        await expect(page.getByTestId('live-follow-control')).toHaveAttribute('aria-pressed', 'true');
        await expect(page.getByTestId('sky-corner-readout')).toHaveCount(0);
        await expect(page.getByTestId('live-controls')).toBeVisible();
      });
    });
  }

  test.describe(`FR-FULL at 844 × 390, ${locale}`, () => {
    test.use({ viewport: { width: 844, height: 390 }, hasTouch: true });

    test('the box is the screen and the sheet the bottom sheet, at most SHEET_MAX_SHARE of the height, its body scrolling (FR-FULL-1, FR-GYRO-7)', async ({ page }) => {
      await openLive(page, locale, 'window');
      const chart = await box(page, 'chart-box');
      expect(Math.abs(chart.x)).toBeLessThanOrEqual(1);
      // R232 (FR-REV-1, D-1325): the header's row over the box, on the turned phone too.
      expect(Math.abs(chart.y - (await headerEnd(page)))).toBeLessThanOrEqual(1);
      expect(Math.abs(chart.x + chart.width - 844)).toBeLessThanOrEqual(1);
      expect(Math.abs(chart.y + chart.height - 390)).toBeLessThanOrEqual(1);
      expect(await scrolls(page)).toBe(false);
      await openSheet(page);
      await expect(page.getByTestId('live-sheet')).not.toHaveAttribute('data-form');
      const sheet = await box(page, 'live-sheet');
      expect(Math.abs(sheet.y + sheet.height - 390), 'its bottom edge on the viewport’s').toBeLessThanOrEqual(1);
      expect(Math.abs(sheet.x), 'from the left edge').toBeLessThanOrEqual(1);
      expect(Math.abs(sheet.width - 844), 'the full width').toBeLessThanOrEqual(1);
      expect(sheet.height, `the sheet is ${String(Math.round(sheet.height))} px of 390`).toBeLessThanOrEqual(SHEET_MAX_SHARE * 390 + 1);
      // At 390 px tall the rows never fit: the sheet at its share, the body scrolling, the head staying.
      const body = await page.getByTestId('sheet-body').evaluate((el) => ({ scrollHeight: el.scrollHeight, clientHeight: el.clientHeight }));
      expect(body.scrollHeight, 'the body scrolls').toBeGreaterThan(body.clientHeight + 1);
      expect(Math.abs(sheet.height - SHEET_MAX_SHARE * 390), 'the sheet at its share').toBeLessThanOrEqual(1);
      const n = await satellitesCounted(page, locale);
      await page.getByTestId('sheet-body').evaluate((el) => {
        el.scrollTop = el.scrollHeight;
      });
      await expect(page.getByTestId('sheet-head')).toBeInViewport({ ratio: 1 });
      // D-1023: the body ends in the footer's row, after the satellites, the last group.
      await expect(page.getByTestId('app-footer')).toBeInViewport();
      await page.getByTestId('live-satellites').getByRole('heading', { level: 2 }).scrollIntoViewIfNeeded();
      await expect(page.getByTestId('live-satellites').getByRole('heading', { level: 2 })).toBeInViewport();
      expect(await scrolls(page)).toBe(false);
      expect(await box(page, 'chart-box')).toEqual(chart);
      test.info().annotations.push({ type: 'bottom sheet', description: `${locale}: ${String(Math.round(sheet.width))} × ${String(Math.round(sheet.height))} at 844 × 390 (${(sheet.height / 390).toFixed(2)} of the height), bottom at ${String(Math.round(sheet.y + sheet.height))}, the heading's count ${String(n)}` });
    });
  });

  /**
   * R150 (FR-GYRO-8, US-44 AC5): touch drags on the head row. 40 px slowly snaps back; 80 px slowly closes, past
   * `SHEET_SWIPE_CLOSE_PX`; 30 px in one quick move closes, faster than `SHEET_FLICK_PX_PER_MS`. The `×` closes too.
   */
  test.describe(`the swipe at 390 × 844, ${locale}`, () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

    test('the × closes, 40 px snaps back, 80 px closes, a short fast flick closes (FR-GYRO-8)', async ({ page }) => {
      expect(40).toBeLessThan(SHEET_SWIPE_CLOSE_PX);
      expect(80).toBeGreaterThan(SHEET_SWIPE_CLOSE_PX);
      // Slow: 4 px every 30 ms is about 0.13 px/ms, well under the flick's speed.
      expect(4 / 30).toBeLessThan(SHEET_FLICK_PX_PER_MS);
      await openLive(page, locale, 'polar');
      const sheet = page.getByTestId('live-sheet');
      // The `×` first: a tap right after the protocol's instant flick is swallowed by the browser's own tap
      // suppression after a fling, which is the browser's and not the page's.
      await openSheet(page);
      const close = page.getByRole('button', { name: locale === 'en' ? 'Close' : 'Cerrar' });
      const closeBox = await close.boundingBox();
      expect(closeBox?.width ?? 0).toBeGreaterThanOrEqual(43.5);
      expect(closeBox?.height ?? 0).toBeGreaterThanOrEqual(43.5);
      await expect(close).toHaveText('×');
      await close.tap();
      await expect(sheet).toHaveAttribute('data-open', 'false');
      await openSheet(page);
      const before = await box(page, 'live-sheet');
      await touchDrag(page, 40, 10, 30);
      await expect(sheet).toHaveAttribute('data-open', 'true');
      await expect.poll(async () => Math.round((await box(page, 'live-sheet')).y)).toBe(Math.round(before.y));
      await touchDrag(page, 80, 20, 30);
      await expect(sheet).toHaveAttribute('data-open', 'false');
      await expect(sheet).toBeHidden();
      await expect(page.getByTestId('live-controls')).toBeFocused();
      await openSheet(page);
      await touchDrag(page, 30, 1, 0);
      await expect(sheet).toHaveAttribute('data-open', 'false');
    });
  });
}
