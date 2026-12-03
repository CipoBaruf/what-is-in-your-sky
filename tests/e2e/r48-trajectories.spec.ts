/**
 * R48 (FR-TRAJ-1..5, FR-WIN-6, FR-LIVE-7 as amended, FR-COMP-4, FR-COMP-5;
 * US-22 AC1..AC6) on the production build, on a phone with a touch screen:
 *
 *   - stepping across one pass moves it through `ahead`, `live`, `linger` and
 *     gone, with the legend's state and the drawn segments following, in the
 *     polar view (whose SVG names the state) and on the dome (which draws the
 *     key only while the pass is drawn);
 *   - the stepping row lands the shown instant within a minute of a rise in
 *     at most three taps — one, with `rise ▶|` (the spike's pick, FR-TRAJ-5);
 *   - the portrait rows: the one-row top, the chart box never shorter than
 *     it is wide, the strip in two lines, the stripe block under it, at most
 *     two control rows, nothing scrolls and no drag hint;
 *   - the captures the PR carries: 390 px portrait and 844 × 390 landscape,
 *     both themes, both languages.
 *
 * The window view is R47's: FR-WIN-6 is asserted in `Live.test.tsx` by
 * setting the preference by name, and its e2e goes with the view's.
 */
import { expect, test, type Page } from '@playwright/test';
import { LOCALES, THEMES, type CaptureLocale, type CaptureTheme } from './captureSet';
import { domeDrawn, enterScrubbing, headerEnd, homeAt, openLegend, stripFilled, T } from './liveHelpers';

const PORTRAIT = { width: 390, height: 844 };
const LANDSCAPE = { width: 844, height: 390 };
const PREFS_KEY = 'wiys:prefs:v1';
const MINUTE = 60_000;

/** R70 (FR-SPAN-3): the row's six, re-cut — the ±10 min pair gave way to the chunk arrows. */
const STEP = {
  en: { next: 'Next pass', prev: 'Previous pass', back1: 'Back one minute', fwd1: 'Forward one minute', fwdChunk: 'Forward four hours' },
  es: { next: 'Pasada siguiente', prev: 'Pasada anterior', back1: 'Un minuto atrás', fwd1: 'Un minuto adelante', fwdChunk: 'Cuatro horas adelante' },
} as const;

/** The theme is a saved preference (D-70): the compact live page carries no switch (D-244). */
async function seedTheme(page: Page, theme: CaptureTheme): Promise<void> {
  await page.addInitScript(
    ([key, value]: [string, string]) => {
      if (localStorage.getItem(key) === null) localStorage.setItem(key, value);
    },
    [PREFS_KEY, JSON.stringify({ theme })] as [string, string],
  );
}

async function openLive(page: Page, locale: CaptureLocale = 'en', theme: CaptureTheme = 'dark'): Promise<void> {
  await seedTheme(page, theme);
  await homeAt(page, T, locale, true);
  await page.getByTestId('live-link').click();
  await domeDrawn(page);
  await stripFilled(page);
}

const shownInstant = (page: Page): Promise<number> => page.getByTestId('time-stripe').getAttribute('aria-valuenow').then((value) => Number(value));

/** A pass id is `<norad>-<rise ms>` (D-56), so the rise is read off the legend's row. */
const riseOf = (passId: string): number => Number(passId.split('-')[1]);

async function box(page: Page, testId: string): Promise<{ x: number; y: number; width: number; height: number }> {
  const rect = await page.getByTestId(testId).boundingBox();
  if (!rect) throw new Error(`${testId} is not laid out`);
  return rect;
}

/**
 * R144 (FR-TONIGHT-6, FR-WATCH-1 as amended v2.7): the stepping row and the stripe are the wide page's now, so the
 * arcs' states are stepped through on a desk with a touch screen (`.tap()` needs one); the phone's own timeline is
 * the track (`live-tonight.spec.ts`), and the portrait rows and the captures below keep the phone.
 */
test.describe('the live page on a desk with a touch screen', () => {
  test.use({ viewport: { width: 1280, height: 800 }, hasTouch: true });

  test('stepping across one pass moves it through ahead, live, linger and gone, and the legend follows (FR-TRAJ-1, FR-TRAJ-3, US-22 AC1..AC3, AC6)', async ({ page }) => {
    await openLive(page);
    // R71 (FR-LEG-7): on wide the legend stands in the rail (a no-op), and this test is about what it says.
    await openLegend(page);
    // R77 (FR-WATCH-9 e): the step row is the scrubbing state's.
    await enterScrubbing(page);
    const dome = page.getByTestId('live-dome');
    const legend = page.getByTestId('chart-legend');
    // At T the ISS is ten seconds into its pass: live, with the marker, and the only row.
    await expect(legend.locator('button[data-pass-id^="25544-"]')).toHaveAttribute('data-state', 'live');
    await expect(dome.locator('[data-drawing] [data-pass-id^="25544-"]')).toHaveCount(1);

    // `pass ▶|`: one tap lands on the next rise, within a minute (US-22 AC6 allows three; FR-SPAN-4 does it in one).
    await page.getByRole('button', { name: STEP.en.next }).tap();
    await page.clock.runFor(300);
    const liveRow = legend.locator('button[data-state="live"]');
    await expect(liveRow).toHaveCount(1);
    const passId = (await liveRow.getAttribute('data-pass-id')) ?? '';
    expect(passId).not.toMatch(/^25544-/);
    const rise = riseOf(passId);
    expect(Math.abs((await shownInstant(page)) - rise)).toBeLessThanOrEqual(MINUTE);
    // The dome draws the pass — its key is in the drawing — and the ISS, now over, lingers.
    await expect(dome.locator(`[data-drawing] [data-pass-id="${passId}"]`)).toHaveCount(1);

    /*
     * R186 (FR-WIDE-2): on a desk the row is `Globe Window Dome` and the polar chart, the one view that names a
     * pass's state on its SVG group (D-189), is not offered; its arcs and markers are `SkyPolar.test.tsx`'s. Here the
     * legend's row carries the state, and the dome draws the pass while it is ahead, live or lingering, and not once
     * it is gone.
     */
    const row = legend.locator(`button[data-pass-id="${passId}"]`);
    const arc = dome.locator(`[data-drawing] [data-pass-id="${passId}"]`);
    await expect(row).toHaveAttribute('data-state', 'live');
    // A minute in, and back to a minute before the rise: ahead, still drawn.
    await page.getByRole('button', { name: STEP.en.fwd1 }).tap();
    await page.clock.runFor(300);
    await expect(row).toHaveAttribute('data-state', 'live');
    await page.getByRole('button', { name: STEP.en.back1 }).tap();
    await page.getByRole('button', { name: STEP.en.back1 }).tap();
    await page.clock.runFor(300);
    // R219 (FR-NOW-2, D-1288): the wide legend is `Up now`, so a pass not yet risen is drawn but not listed.
    // R219 (D-1288): the wide legend is `Up now`; the satellite may be above the horizon before its visible rise.
    if ((await row.count()) > 0) await expect(row).toHaveAttribute('data-state', 'ahead');
    await expect(arc).toHaveCount(1);

    // Ten minutes at a time past its end: the row lingers and the dome still draws it… (R70: the ±10 min
    // buttons are gone with FR-SPAN-3's re-cut, and Shift and an arrow key are the ten-minute step that stands.)
    await page.getByTestId('time-stripe').focus();
    // R219: the row stays while the satellite is above the horizon, so it is gone or lingering by then.
    for (let steps = 0; steps < 12 && (await row.count()) > 0 && (await row.getAttribute('data-state')) !== 'linger'; steps++) {
      await page.keyboard.press('Shift+ArrowRight');
      await page.clock.runFor(300);
    }
    if ((await row.count()) > 0) await expect(row).toHaveAttribute('data-state', 'linger');
    await expect(arc).toHaveCount(1);

    // …and ten minutes on it is gone from the drawing and the legend. (R219: the row may leave `Up now` at the set,
    // before the linger is over, so the steps go on until the arc is gone.)
    for (let steps = 0; steps < 6 && (await arc.count()) > 0; steps++) {
      await page.keyboard.press('Shift+ArrowRight');
      await page.clock.runFor(300);
    }
    await expect(arc).toHaveCount(0);
    await expect(row).toHaveCount(0);

    // `|◀ pass` goes back to the latest rise before the instant — another pass may have risen since ours —
    // and lands on it: that pass is live from its rise, one tap (US-22 AC6 the other way).
    await page.getByRole('button', { name: STEP.en.prev }).tap();
    await page.clock.runFor(300);
    const backTo = await shownInstant(page);
    expect(backTo).toBeGreaterThanOrEqual(rise);
    const nowLive = await legend.locator('button[data-state="live"]').first().getAttribute('data-pass-id');
    expect(Math.abs(backTo - riseOf(nowLive ?? ''))).toBeLessThanOrEqual(MINUTE);
  });
});

test.describe('the live page on a portrait phone', () => {
  test.use({ viewport: PORTRAIT, hasTouch: true });

  test('the portrait rows: the head over the box, which is the viewport, and in the sheet the context line, the track, the taps, the view row, the facing row, the actions and the list, nothing scrolls (FR-FULL-1, FR-FULL-4, FR-TONIGHT-6)', async ({ page }) => {
    await openLive(page);
    /*
     * R71 (FR-LEG-7) → R150 (FR-GYRO-10): the legend stands open at the sheet's end, so the rows
     * below are measured with the sheet open — the state that has one of everything.
     *
     * R144 (FR-TONIGHT-6): the rows are the same held or not; the instant is held on the track all the same.
     * R148 (FR-FULL-4): the rows are the sheet's, over the box, which is the viewport (FR-FULL-1).
     */
    await openLegend(page);
    await enterScrubbing(page);
    // `--row` is 1.5 rem at the 16 px base (D-65).
    const row = 24;
    const head = await box(page, 'live-head');
    const context = await box(page, 'live-context');
    const chart = await box(page, 'chart-box');
    const facing = await box(page, 'live-facing');
    const viewRow = await box(page, 'live-view-row');
    const track = await box(page, 'live-track');
    const taps = await box(page, 'live-taps');
    const layers = await box(page, 'live-layers');
    const sheet = await box(page, 'live-sheet');
    // R152: with `[ follow the phone ]` in the sheet (a touch device) the body scrolls to reach the list, so the rows
    // above are read before the scroll and the list, with the actions row it follows, after it — each comparison
    // between boxes read at one scroll position.
    await page.getByTestId('chart-legend-slot').scrollIntoViewIfNeeded();
    // The list's panel (R216, FR-CTRL-10: uncapped, `live-compact.spec.ts`).
    const legend = await box(page, 'chart-legend-slot');
    // R237 (FR-REV-2, D-1326): the satellites' heading is `Up now`'s, the group's first child.
    const listHead = await page.getByTestId('live-satellites').getByRole('heading', { level: 2 }).boundingBox();
    if (!listHead) throw new Error('the Up now heading is not laid out');
    const layersAtList = await box(page, 'live-layers');
    // FR-FULL-1: the box is the viewport; FR-FULL-2: the head over its top-left.
    expect(Math.round(chart.width)).toBe(PORTRAIT.width);
    // R232 (FR-REV-1, D-1325): the header's row stands over the box.
    expect(Math.round(chart.height)).toBe(PORTRAIT.height - Math.round(await headerEnd(page)));
    expect(head.y).toBeLessThan(PORTRAIT.height / 4);
    expect(head.x).toBeLessThan(PORTRAIT.width / 4);
    // R216 (FR-NOW-1, D-1239): in the sheet, top to bottom, the rail's groups — the context line; `View`: the view row
    // and the facing row; `Time`: the track (two tap rows with its label row) and the taps; `Layers`; then the
    // satellites' heading row and the list (R150, FR-GYRO-10).
    expect(context.y).toBeGreaterThanOrEqual(sheet.y - 1);
    expect(viewRow.y).toBeGreaterThanOrEqual(context.y + context.height - 1);
    expect(facing.y).toBeGreaterThanOrEqual(viewRow.y + viewRow.height - 1);
    expect(track.y).toBeGreaterThanOrEqual(facing.y + facing.height - 1);
    expect(track.height).toBeGreaterThanOrEqual(2 * row - 1);
    expect(taps.y).toBeGreaterThanOrEqual(track.y + track.height - 1);
    expect(layers.y).toBeGreaterThanOrEqual(taps.y + taps.height - 1);
    expect(listHead.y).toBeGreaterThanOrEqual(layersAtList.y + layersAtList.height - 1);
    expect(legend.y).toBeGreaterThanOrEqual(listHead.y + listHead.height - 1);
    // FR-FULL-4, FR-TONIGHT-9: the list inside the sheet, the sheet inside the viewport, and the page does not scroll.
    expect(legend.y + legend.height).toBeLessThanOrEqual(sheet.y + sheet.height + 0.5);
    expect(sheet.y + sheet.height).toBeLessThanOrEqual(PORTRAIT.height + 0.5);
    expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(PORTRAIT.height + 1);
    // FR-LIVE-7 as amended: no "drag the dome" hint on this page.
    await expect(page.getByText(/Drag the dome|Arrastra el domo/)).toHaveCount(0);
  });

  for (const theme of THEMES) {
    for (const locale of LOCALES) {
      test(`captures 390 px portrait, ${theme}, ${locale}`, async ({ page }) => {
        await openLive(page, locale, theme);
        await enterScrubbing(page);
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        await expect(page.locator('html')).toHaveAttribute('lang', locale);
        await expect(page.getByTestId('live-tap-next')).toBeVisible();
        await page.screenshot({ path: `docs/screenshots/r48-live-390-${theme}-${locale}.png` });
      });
    }
  }
});

test.describe('the live page on a landscape phone', () => {
  test.use({ viewport: LANDSCAPE, hasTouch: true });

  for (const theme of THEMES) {
    for (const locale of LOCALES) {
      test(`captures 844 × 390 landscape, ${theme}, ${locale}`, async ({ page }) => {
        await openLive(page, locale, theme);
        await enterScrubbing(page);
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        await expect(page.locator('html')).toHaveAttribute('lang', locale);
        // R148 (FR-FULL-1, FR-FULL-4): the dome is the viewport, the track in the side sheet under the context line, and the page does not scroll.
        const dome = await box(page, 'live-dome');
        const track = await box(page, 'live-track');
        const sheet = await box(page, 'live-sheet');
        const context = await box(page, 'live-context');
        expect(Math.round(dome.width)).toBe(LANDSCAPE.width);
        expect(track.x).toBeGreaterThanOrEqual(sheet.x - 1);
        expect(track.y).toBeGreaterThanOrEqual(context.y + context.height - 1);
        await page.screenshot({ path: `docs/screenshots/r48-live-844-landscape-${theme}-${locale}.png` });
      });
    }
  }
});
