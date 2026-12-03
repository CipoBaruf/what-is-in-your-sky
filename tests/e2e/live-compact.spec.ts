/**
 * R59 (FR-LIVE-7 as amended v1.2, F-55, D-281): the compact live page fits its
 * rows.
 *
 * The finding was an overlap — the clock readout above the stripe sitting on
 * top of the facing-and-tilt line under the drawing — and an overlap is a
 * measurement, not a rule about a stylesheet: jsdom resolves no layout, so
 * `Live.test.tsx` cannot see one. This spec reads the boxes of the page's rows
 * at both phone heights the app supports, and asserts that no two of them
 * intersect and that the page does not scroll to make room.
 *
 * R144 (FR-TONIGHT-6, FR-TONIGHT-9; US-42 AC5) → R148 (FR-FULL-1, FR-FULL-4,
 * FR-FULL-6, FR-TONIGHT-9 as amended v2.8): the compact page renders one
 * inventory in both states — the head and `[ controls ]` over the sky, and in
 * the sheet the context line, the view row, the facing row with the readout,
 * the track, the taps, `Share` and (R150, FR-GYRO-10) the satellites — so the rows measured are the
 * same list before and after the instant leaves real time, none lies over
 * another inside the sheet, the box is the viewport in both (the floors of
 * v2.7 are `live-full.spec.ts`'s edges now), and the page never scrolls, in
 * both languages. The list panel is two tap rows inside the sheet, open, under
 * "Satellites (n)" with the hidden-objects toggle at its end; the readout's tap opens the facing picker
 * under it in the sheet; none of it moves the box.
 *
 * `hasTouch`, because the rows were measured on a phone.
 */
import { expect, test } from '@playwright/test';
import { TAP_PX } from '../../src/lib/layout';
import { closeSheet, domeDrawn, enterScrubbing, homeAt, openSheet, pressTrackAt, shownOnTrack, stripFilled, T, trackBar } from './liveHelpers';

/** FR-FULL-4's rows in the sheet, and the head and the button over the sky: the same list in both states. */
const ROWS = ['live-head', 'live-controls', 'live-context', 'live-view-row', 'live-facing', 'live-track', 'live-taps', 'live-layers', 'live-satellites'] as const;
/** The sheet's own rows, which stand clear of one another inside it. */
const SHEET_ROWS = ['live-context', 'live-view-row', 'live-facing', 'live-track', 'live-taps', 'live-layers', 'live-satellites'] as const;

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The overlap of two boxes in each axis; both positive is an intersection. A hairline is the rounding of a device pixel, not an overlap. */
function intersects(a: Box, b: Box): boolean {
  const across = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
  const down = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
  return across > 0.5 && down > 0.5;
}

async function rows(page: import('@playwright/test').Page): Promise<Record<string, Box>> {
  const boxes: Record<string, Box> = {};
  for (const id of ROWS) {
    const locator = page.getByTestId(id);
    await expect(locator, `${id} is on the page`).toBeVisible();
    const box = await locator.boundingBox();
    expect(box, `${id} has a box`).not.toBeNull();
    if (box) boxes[id] = box;
  }
  return boxes;
}

function expectNoOverlap(boxes: Record<string, Box>, names: readonly string[], extra: readonly Box[] = []): void {
  for (const [i, first] of names.entries()) {
    for (const second of names.slice(i + 1)) {
      const a = boxes[first];
      const b = boxes[second];
      if (!a || !b) continue;
      expect(intersects(a, b), `${first} ${JSON.stringify(a)} overlaps ${second} ${JSON.stringify(b)}`).toBe(false);
    }
    const a = boxes[first];
    for (const b of extra) if (a) expect(intersects(a, b), `${first} ${JSON.stringify(a)} overlaps ${JSON.stringify(b)}`).toBe(false);
  }
}

async function scrolls(page: import('@playwright/test').Page): Promise<boolean> {
  return page.evaluate(() => document.documentElement.scrollHeight > window.innerHeight + 1 || document.documentElement.scrollWidth > document.documentElement.clientWidth);
}

test.describe('the compact live page: one inventory, the box the viewport (FR-TONIGHT-6, FR-FULL-1, FR-FULL-6)', () => {
  test.use({ hasTouch: true });

  for (const height of [667, 844] as const) {
    for (const locale of ['en', 'es'] as const) {
      test(`at 390 × ${String(height)} in ${locale}: the same rows in both states, none over another in the sheet, the box the viewport, no scroll`, async ({ page }) => {
        await page.setViewportSize({ width: 390, height });
        await homeAt(page, T, locale);
        await page.getByTestId('live-link').click();
        await domeDrawn(page);
        await stripFilled(page);
        // Watching: the ISS is up at T, the page is on real time (FR-STRIP-5) and the time line ends `● live`.
        await expect(page.getByTestId('shown-chip')).toHaveAttribute('data-kind', 'now');
        await expect(page.getByTestId('live-strip')).toBeVisible();
        const box = await page.getByTestId('chart-box').boundingBox();
        if (!box) throw new Error('the box is not laid out');
        // FR-FULL-1 → R232 (FR-REV-1, D-1325): the box is the viewport under the header's row.
        const header = await page.getByTestId('header').boundingBox();
        if (!header) throw new Error('the header is not laid out');
        const headEnd = Math.ceil(header.y + header.height);
        expect(headEnd, 'the header is one row').toBeLessThanOrEqual(64);
        expect(Math.round(box.width)).toBe(390);
        expect(Math.round(box.x)).toBe(0);
        expect(Math.abs(box.y - headEnd)).toBeLessThanOrEqual(1);
        expect(Math.abs(box.y + box.height - height)).toBeLessThanOrEqual(1);
        await openSheet(page);
        await expect(page.getByTestId('live-legend-toggle')).toHaveCount(0);
                const watching = await rows(page);
        const bodyScroll = (): Promise<number> => page.getByTestId('sheet-body').evaluate((el) => el.scrollTop);
        const watchingScroll = await bodyScroll();
        expectNoOverlap(watching, SHEET_ROWS);
        // FR-TONIGHT-9, FR-LIVE-1: the page is the viewport and does not scroll; the sheet stands inside it.
        const pageBox = await page.getByTestId('live-page').boundingBox();
        expect(Math.round(pageBox?.height ?? 0)).toBe(height);
        expect(await scrolls(page), 'the page scrolls').toBe(false);
        const sheet = await page.getByTestId('live-sheet').boundingBox();
        expect((sheet?.y ?? 0) + (sheet?.height ?? 0)).toBeLessThanOrEqual(height + 0.5);
        // The readout in the sheet's facing row (FR-FULL-4, D-923): on the dome the words alone, a target row tall.
        const facing = watching['live-facing'];
        if (!facing) throw new Error('no facing row');
        expect(facing.height).toBeGreaterThanOrEqual(43.5);
        await expect(page.getByTestId('live-facing').getByTestId('dome-readout')).toBeVisible();
        await expect(page.getByTestId('sky-readout-toggle')).toHaveCount(0);
        test.info().annotations.push({ type: 'box', description: `${locale} 390×${String(height)} watching: ${String(Math.round(box.width))}×${String(Math.round(box.height))} px, the sheet ${String(Math.round(sheet?.height ?? 0))} px` });

        // Held: the same rows, the same box, no scroll (FR-TONIGHT-6: nothing appears or disappears, FR-FULL-6).
        await enterScrubbing(page);
        await expect(page.getByTestId('shown-chip')).not.toHaveAttribute('data-kind', 'now');
        const held = await rows(page);
        expectNoOverlap(held, SHEET_ROWS);
        expect(Object.keys(held)).toEqual(Object.keys(watching));
        const heldBox = await page.getByTestId('chart-box').boundingBox();
        expect(heldBox, 'the box keeps its size when t leaves now').toEqual(box);
        expect(await scrolls(page), 'the page scrolls while held').toBe(false);
        // R219 (D-1286): the sheet's two-line head leaves the body less room, so the key on the track may scroll the
        // body (its one scroll, FR-CTRL-10) to it: a sheet row stays where it was in the body.
        const scrolled = (await bodyScroll()) - watchingScroll;
        for (const id of ROWS) {
          const shift = (SHEET_ROWS as readonly string[]).includes(id) ? scrolled : 0;
          expect(Math.round((held[id]?.y ?? -1) + shift), `${id} stays where it was`).toBe(Math.round(watching[id]?.y ?? -2));
        }
        // A drag to the small hours: still the same box.
        await pressTrackAt(page, T + 9 * 3_600_000);
        await page.clock.runFor(300);
        expect(Math.abs((await shownOnTrack(page)) - (T + 9 * 3_600_000))).toBeLessThan(10 * 60_000);
        expect(await page.getByTestId('chart-box').boundingBox()).toEqual(box);
        // `[ now ]`: back, the same box; the sheet closed, the same box.
        await page.getByTestId('live-tap-now').click();
        await expect(page.getByTestId('shown-chip')).toHaveAttribute('data-kind', 'now');
        expect(await page.getByTestId('chart-box').boundingBox()).toEqual(box);
        await closeSheet(page);
        expect(await page.getByTestId('chart-box').boundingBox()).toEqual(box);
      });
    }

    /**
     * R71 (FR-LEG-7, FR-LEG-8, FR-COMP-5 as amended v1.4; V14-5): F-62, closed by measurement — R148 (FR-FULL-4,
     * FR-FULL-6) and R150 (FR-GYRO-10, D-949): the list panel stands open at the sheet's end, under the actions,
     * exactly two rows of `--tap` whatever it holds, under "Satellites (n)" with the hidden-objects toggle at its end
     * (D-905); the box does not move and the page does not scroll.
     */
    test(`the satellites are two tap rows under their heading with the hidden toggle at its end, last in the sheet at 390 × ${String(height)}, and nothing resizes the box`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height });
      await homeAt(page, T);
      await page.getByTestId('live-link').click();
      await domeDrawn(page);
      await stripFilled(page);
      const closed = await page.getByTestId('chart-box').boundingBox();
      if (!closed) throw new Error('the box is not laid out');
      await openSheet(page);

      await expect(page.getByTestId('live-legend-toggle')).toHaveCount(0);
      await expect(page.getByTestId('live-satellites').getByRole('heading', { level: 2 })).toHaveText(/^Satellites \(\d+\)$/);
      // The sheet's body scrolls to the panel where the rows are taller than the sheet (the short phone).
      await page.getByTestId('chart-legend-slot').scrollIntoViewIfNeeded();
      const panel = await page.getByTestId('chart-legend-slot').boundingBox();
      const head = await page.getByTestId('live-satellites-head').boundingBox();
      if (!panel || !head) throw new Error('the panel is not laid out');
      // R216 (FR-CTRL-10, D-1239): R71's two-row panel is gone — the panel holds its rows and does not scroll inside the sheet.
      expect(await page.getByTestId('chart-legend-slot').evaluate((el) => el.scrollHeight <= el.clientHeight + 1), 'the panel scrolls inside the sheet').toBe(true);
      expect(panel.height).toBeGreaterThanOrEqual(TAP_PX - 1);
      // The heading over the panel; the hidden toggle is `Layers`'s (FR-NOW-1), still the saved pref (FR-LIVE-6).
      expect(head.y + head.height).toBeLessThanOrEqual(panel.y + 0.5);
      const toggle = page.getByTestId('live-layers').getByRole('button', { name: 'Hidden objects' });
      await expect(toggle).toHaveAttribute('aria-pressed', 'false');
      await expect(page.getByTestId('live-satellites-head').getByRole('button', { name: 'Hidden objects' })).toHaveCount(0);
      // The panel and its head are inside the sheet, under `Layers`; the page still does not scroll; the box is the same.
      const layers = await page.getByTestId('live-layers').boundingBox();
      expect(head.y).toBeGreaterThanOrEqual((layers?.y ?? 0) + (layers?.height ?? 0) - 1);
      const sheet = await page.getByTestId('live-sheet').boundingBox();
      expect(panel.y + panel.height).toBeLessThanOrEqual((sheet?.y ?? 0) + (sheet?.height ?? 0) + 0.5);
      expect(panel.y + panel.height).toBeLessThanOrEqual(height + 0.5);
      expect(await scrolls(page), 'the page scrolls with the sheet open').toBe(false);
      expect(await page.getByTestId('chart-box').boundingBox(), 'the list does not resize the box (FR-FULL-6)').toEqual(closed);
      // …and nothing in the sheet has moved onto anything else.
      const boxes = await rows(page);
      expectNoOverlap(boxes, SHEET_ROWS.filter((id) => id !== 'live-satellites'), [panel, head]);
    });
  }

  /**
   * R232 (FR-REV-1, US-67 AC2; D-1325): the header — the mark and `live` / `satellites` / `settings`, `live` current —
   * is on the page on load, over the box; the sheet has no page link.
   */
  for (const viewport of [
    { width: 390, height: 844 },
    { width: 360, height: 740 },
  ] as const) {
    for (const locale of ['en', 'es'] as const) {
      test(`FR-REV-1: at ${String(viewport.width)} × ${String(viewport.height)} in ${locale} the header shows with live current, and the sheet has no page link`, async ({ page }) => {
        await page.setViewportSize(viewport);
        await homeAt(page, T, locale);
        await page.getByTestId('live-link').click();
        await domeDrawn(page);
        const header = page.getByRole('banner');
        await expect(header).toHaveAttribute('data-testid', 'header');
        await expect(header.getByTestId('mark')).toBeVisible();
        const words = locale === 'es' ? ['en vivo', 'satélites', 'ajustes'] : ['live', 'satellites', 'settings'];
        for (const [i, id] of (['live-link', 'pass-link', 'settings-link'] as const).entries()) {
          await expect(header.getByTestId(id)).toBeVisible();
          await expect(header.getByTestId(id)).toHaveText(words[i] ?? '');
          await expect(header.getByTestId(id)).toBeInViewport({ ratio: 1 });
        }
        await expect(header.getByTestId('live-link')).toHaveAttribute('aria-current', 'page');
        // One row, and the box under it.
        const row = await header.boundingBox();
        const box = await page.getByTestId('chart-box').boundingBox();
        const head = await page.getByTestId('live-head').boundingBox();
        if (!row || !box || !head) throw new Error('not laid out');
        expect(box.y).toBeGreaterThanOrEqual(row.y + row.height - 1);
        expect(head.y, 'the shown time inside the box').toBeGreaterThanOrEqual(box.y - 1);
        expect(await scrolls(page), 'the page scrolls').toBe(false);
        await openSheet(page);
        const sheet = page.getByTestId('live-sheet');
        await expect(sheet.locator('a[href^="#pass"], a[href^="#settings"], a[href^="#live"]')).toHaveCount(0);
        await expect(sheet.getByTestId('sheet-links')).toHaveCount(0);
      });
    }
  }

  /** FR-FULL-4 (D-923): the readout's tap opens the facing picker under it in the sheet on the window, and a pick closes it. */
  test('at 390 × 844 in the window the readout opens the facing picker under it in the sheet, a pick closes it, and the box keeps its size', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await homeAt(page, T);
    await page.getByTestId('live-link').click();
    await domeDrawn(page);
    await openSheet(page);
    await page.getByRole('group', { name: 'Chart view' }).getByRole('button', { name: 'Window' }).click();
    await expect(page.getByTestId('sky-chart')).toHaveAttribute('data-view', 'window');
    await expect
      .poll(async () => {
        await page.clock.runFor(200);
        return page.getByTestId('window-readout').count();
      }, { timeout: 30_000 })
      .toBe(1);
    const toggle = page.getByTestId('sky-readout-toggle');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(page.getByTestId('live-facing-picker')).toHaveCount(0);
    const before = await page.getByTestId('chart-box').boundingBox();
    // R232 (FR-REV-11): named for the picker, and a space between the arrow and the words: `▸ Facing …`.
    await expect(toggle).toHaveAccessibleName('Choose where to face');
    const arrow = await toggle.locator('[aria-hidden="true"]').first().boundingBox();
    const words = await page.getByTestId('window-readout').boundingBox();
    if (!arrow || !words) throw new Error('the readout is not laid out');
    expect(words.x - (arrow.x + arrow.width), 'a space after the arrow').toBeGreaterThanOrEqual(arrow.width * 0.8);
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    const picker = page.getByTestId('live-facing-picker');
    await expect(picker).toBeVisible();
    const pickerBox = await picker.boundingBox();
    const facing = await page.getByTestId('live-facing').boundingBox();
    const readout = await toggle.boundingBox();
    expect(pickerBox?.y ?? 0).toBeGreaterThanOrEqual((readout?.y ?? 0) + (readout?.height ?? 0) - 1);
    expect(pickerBox?.y ?? 0).toBeGreaterThanOrEqual(facing?.y ?? 0);
    // The row costs the sheet, not the box (FR-FULL-6), and the page still does not scroll.
    expect(await scrolls(page)).toBe(false);
    expect(await page.getByTestId('chart-box').boundingBox()).toEqual(before);
    await expect(trackBar(page)).toBeVisible();
    // A pick closes it.
    await picker.getByRole('button', { name: 'NE', exact: true }).click();
    await expect(picker).toHaveCount(0);
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(await page.getByTestId('chart-box').boundingBox()).toEqual(before);
  });
});
