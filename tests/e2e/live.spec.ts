/**
 * R32 (FR-LIVE-1, FR-LIVE-2, FR-LIVE-3, FR-LIVE-9, FR-LIVE-10; US-15 AC1, AC2,
 * AC9) on the production build, with the R1 fixtures at Neuquén and the clock
 * installed ten seconds into the golden ISS pass — the instant `now-panel.spec`
 * pins the Now panel at, so the two counts can be held to each other.
 *
 *   - `#live` fills the viewport with the dome and nothing scrolls; the strip
 *     shows its five fields; the count is the Now panel's; Esc, the return
 *     control, the header and the Now panel each go one way or the other;
 *   - a `#live?…` URL in a fresh context sets the observer (rounded label,
 *     source coords) and the shown instant; a `t` that cannot be read falls
 *     back to real time;
 *   - both inert states are one line and the return control;
 *   - the captures the PR carries, at both widths, in both themes, and in
 *     Spanish at the phone width.
 */
import { expect, test, type Page } from '@playwright/test';
import { clearArcPoint, legendIds, openLiveThreePasses } from './factsHelpers';
import { bandUnderBox, domeDrawn, enterScrubbing, golden, ha, headerEnd, hhmmss, homeAt, LABEL, leaveLive, openLegend, openSheet, savedDome, reenterLiveWithTheme, SPACE_3_PX, stripFilled, stubNetwork, T } from './liveHelpers';

test.describe('the live page', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('fills the viewport with the dome, shows the five fields, and counts what the Up now row counts', async ({ page }) => {
    const panelCount = await homeAt(page, T);
    expect(panelCount).toBe(1);

    await page.getByTestId('live-link').click();
    await expect(page).toHaveURL(/#live$/);
    await domeDrawn(page);

    // FR-LIVE-1 → R144 (FR-TONIGHT-9): the compact page is one viewport high and does not scroll; the box is what its rows leave.
    const box = await page.getByTestId('live-page').boundingBox();
    expect(Math.round(box?.height ?? 0)).toBe(844);
    expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(845);
    // R148 (FR-FULL-1, FR-FULL-2): the full form — the box is the viewport under the header (R232, FR-REV-1, D-1325),
    // which is the banner, and the head over the box's top-left.
    await expect(page.getByTestId('live-layout')).toHaveAttribute('data-shape', 'full');
    await expect(page.getByRole('banner')).toHaveCount(1);
    await expect(page.getByRole('banner').getByTestId('live-link')).toHaveAttribute('aria-current', 'page');
    await expect(page.getByTestId('live-head')).toBeVisible();
    const dome = await page.getByTestId('live-dome').boundingBox();
    expect(Math.round(dome?.width ?? 0)).toBe(390);
    expect(Math.round(dome?.height ?? 0)).toBe(844 - Math.round(await headerEnd(page)));
    // FR-FULL-4: the timeline (the track, the taps) and the view row are the sheet's, over the sky.
    await openSheet(page);
    await expect(page.getByTestId('live-sheet').getByTestId('live-timeline')).toBeVisible();
    // R121 (FR-WIN-4 as amended v2.5): no touch screen in this profile, and the control offers all three views all the same.
    await expect(page.getByRole('group', { name: 'Chart view' }).getByRole('button')).toHaveText(['Window', 'Polar', 'Dome']);

    // FR-LIVE-3 → R144 (FR-TONIGHT-7): the headline is the shown time with its `now` chip, ticking with the clock, and the
    // context line names the pass up — the ISS, which the `Up now` row counts — and what it does next.
    await stripFilled(page);
    await expect(page.getByTestId('shown-time')).toHaveText(new RegExp(`^Shown time: ${hhmmss(T).slice(0, 7)}\\d UTC ● live$`));
    await expect(page.getByTestId('shown-chip')).toHaveAttribute('data-kind', 'now');
    expect(panelCount).toBe(1);
    await expect(page.getByTestId('context-line')).toHaveAttribute('data-kind', 'up');
    await expect(page.getByTestId('context-line')).toHaveText(/^ISS \(Zarya\) · peaks [NESW]{1,3} \d+:\d\d$/);
    // No conditions line and no clock field over the sky; R237 (FR-REV-2, D-1326): `Clouds` and `Moon` are rows of the
    // sheet's `Up now`, as of the rail's, hidden while the sheet is closed.
    await expect(page.getByTestId('live-satellites').getByTestId('live-sky-rows')).toHaveCount(1);
    await expect(page.getByTestId('live-moon')).toBeHidden();
    // FR-LIVE-2 / FR-LIVE-10: the ISS is drawn on the chart, by the chart, named at its rise. (The search
    // window starts at now, so the pass under way is listed from this instant and its id is not the golden one.)
    // R45: the legend's rows carry the pass id too, so the drawing's are read inside the drawing.
    await expect(page.getByTestId('live-dome').locator('[data-drawing] [data-pass-id]').first()).toBeAttached();
    await expect(page.getByTestId('live-dome').locator('[data-drawing] [data-pass-id^="25544-"]')).toHaveCount(1);
    // R71 (FR-LEG-7): on a phone the list is one tap away.
    await openLegend(page);
    await expect(page.getByTestId('chart-legend').locator('button[data-pass-id^="25544-"]')).toContainText('ISS (Zarya)');
    // R233 (FR-REV-2, D-1326): the Moon is always a row, in the one form.
    await expect(page.getByTestId('chart-legend').locator('[data-body="moon"]')).toHaveText(/^Moon[NESW]{1,3}\d+° (up|below)$/);
    // FR-SHARE-1's live form.
    await expect(page.getByRole('button', { name: 'Share this sky' })).toBeVisible();

    // R222 (D-1230): live is a tab — Esc closes what is open on it (the sheet, R148, D-927) and goes nowhere after.
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('live-sheet')).toHaveAttribute('data-open', 'false');
    await page.keyboard.press('Escape');
    await expect(page).toHaveURL(/#live$/);
    await expect(page.getByTestId('live-page')).toHaveAttribute('data-state', 'live');
    // The satellites page is a tab away, with the same observer (FR-LAND-6).
    await page.evaluate(() => {
      location.hash = '#pass';
    });
    await expect(page.getByRole('banner')).toBeVisible();
    await expect(page.getByTestId('live-page')).toHaveCount(0);
    await expect(page.getByTestId('conditions')).toBeVisible();

    // …and the header's live link opens it again.
    await page.getByTestId('live-link').click();
    await expect(page.getByTestId('live-page')).toHaveAttribute('data-state', 'live');
  });

  test('a #live?… URL sets the observer and the shown instant, and a bad t falls back to real time (FR-LIVE-9)', async ({ page }) => {
    const { peak } = golden();
    await page.clock.install({ time: T });
    await page.clock.pauseAt(T);
    await stubNetwork(page);
    // R136 (FR-FLOW-14): the dome this spec measures is a saved view on a phone.
    await savedDome(page);
    await page.goto(`/#live?lat=${String(ha.observer.lat)}&lon=${String(ha.observer.lon)}&alt=0&t=${new Date(peak).toISOString().replace('.000Z', 'Z')}`);

    // The observer came out of the link: rounded label, no saved location involved (a fresh context has none). R148: the place is the sheet's head's.
    await expect(page.getByTestId('sheet-place').getByTestId('place-name')).toHaveText('−38.93, −67.99');
    await domeDrawn(page);
    // The shown instant is the link's, not the clock's: the headline is the held `HH:MM` with its offset (FR-TONIGHT-7), and FR-TONIGHT-1 never jumps from a link's `t`.
    await expect(page.getByTestId('shown-time')).toHaveText(new RegExp(`^Shown time: ${hhmmss(peak).slice(0, 5)} UTC \\+(\\d+ h )?\\d+ min$`));
    await expect(page.getByTestId('shown-chip')).toHaveAttribute('data-kind', 'ahead');
    // At the peak the ISS is up: the context line names it, once the passes are in.
    await expect(page.getByTestId('context-line')).toHaveAttribute('data-kind', 'up', { timeout: 60_000 });
    await expect(page.getByTestId('context-line')).toContainText('ISS');
    await stripFilled(page);
    // Real time was not touched by the link.
    await leaveLive(page);
    // R212: the home's Satellites door, which counted from real time, and its place line went with the home; the
    // satellites page lists from real time.
    await expect(page.getByTestId('pass-tonight')).toBeVisible();

    // A t that names no instant: the place is kept and the instant is real time. (A hash-only
    // navigation stays in the document; the reload is what makes it a fresh arrival on the link.)
    await page.goto(`/#live?lat=${String(ha.observer.lat)}&lon=${String(ha.observer.lon)}&alt=0&t=soon`);
    await page.reload();
    await expect(page.getByTestId('sheet-place').getByTestId('place-name')).toHaveText('−38.93, −67.99');
    // Real time: the installed clock, not the link — and the ISS up at it, so FR-TONIGHT-1's jump stays on now.
    await expect(page.getByTestId('shown-chip')).toHaveAttribute('data-kind', 'now');
    await expect(page.getByTestId('shown-time')).toHaveText(new RegExp(`^Shown time: ${hhmmss(T).slice(0, 7)}\\d UTC ● live$`));
  });

  // R89 (FR-LIVE-1 as amended v2.1): the states are told apart — `live-failures.spec.ts` follows each one's control.
  test('is inert with its state without an observer, and without elements (FR-LIVE-1)', async ({ page }) => {
    await page.clock.setFixedTime(T);
    await stubNetwork(page, 'down');
    await page.goto('/#live');
    const inert = page.getByTestId('live-inert');
    // R222 (FR-LAND-5): with no place and no example the box holds the place group under the tagline.
    await expect(inert.getByTestId('live-place-group')).toBeVisible();
    await expect(inert.getByTestId('live-tagline')).toBeVisible();
    await expect(page.getByTestId('live-page')).toHaveAttribute('data-state', 'inert');
    await expect(page.getByTestId('sky-chart')).toHaveCount(0);
    await expect(page.getByTestId('live-sky-rows')).toHaveCount(0);
    // R212 (FR-LAND-1): the load's own page has nothing to go back to, so it draws no Back.
    await expect(page.getByTestId('live-back')).toHaveCount(0);

    // An observer from a link, and CelesTrak down with nothing cached: no elements, so nothing to draw.
    // A hash-only navigation stays in the document, so the page is reloaded for `startApp` to read the link.
    await page.goto(`/#live?lat=${String(ha.observer.lat)}&lon=${String(ha.observer.lon)}`);
    await page.reload();
    await expect(page.getByTestId('live-place')).toHaveText('−38.93, −67.99');
    await expect(inert).toHaveAttribute('data-inert', 'failed', { timeout: 30_000 });
    await expect(page.getByTestId('failure-sentence')).toContainText('Could not load the orbital elements');
    await expect(page.getByTestId('sky-chart')).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('banner')).toBeVisible();
  });
});

/**
 * The captures for the PR: the live page at both widths, in both themes, in
 * English, and in Spanish at the phone width — the ISS up and marked, the
 * coming night's arcs in their series colours, the strip under the dome.
 */
for (const width of [390, 1280] as const) {
  test(`captures at ${String(width)} px, in both themes`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 800 });
    await homeAt(page, T, 'en', true);
    await page.getByTestId('live-link').click();
    await domeDrawn(page);
    await stripFilled(page);
    /*
     * R34 (FR-LIVE-7), R66 (FR-WIN-4): a desktop is offered no window. R61 (D-312), R71 (D-386): the side column
     * is under the box on the phone and beside it at every wide width, which `live-rail.spec.ts` measures.
     */
    const box = await page.getByTestId('chart-box').boundingBox();
    // R148 (FR-FULL-1, FR-FULL-4): on the phone the box is the viewport and the timeline is the sheet's; on wide the rail's head stands beside the box.
    if (width === 390) {
      expect(Math.round(box?.width ?? 0)).toBe(390);
      await openSheet(page);
      await expect(page.getByTestId('live-sheet').getByTestId('live-timeline')).toBeVisible();
    } else {
      const side = await page.getByTestId('live-rail-head').boundingBox();
      expect(side?.x).toBeGreaterThanOrEqual((box?.x ?? 0) + (box?.width ?? 0) - 1);
    }
    // R186 (FR-WIDE-2): the phone's row is 2.13's; the desk's is Globe, Window, Dome.
    await expect(page.getByRole('group', { name: 'Chart view' }).getByRole('button')).toHaveText(width === 390 ? ['Window', 'Polar', 'Dome'] : ['Globe', 'Window', 'Dome']);
    await page.screenshot({ path: `docs/screenshots/r32-live-${String(width)}-dark-en.png` });
    // R48 (D-244): the compact live page carries no theme switch, so the theme is set on the home page.
    await reenterLiveWithTheme(page, 'en', 'night');
    await page.clock.runFor(500);
    await page.screenshot({ path: `docs/screenshots/r32-live-${String(width)}-night-en.png` });
  });
}

test('captures in Spanish at 390 px: no English on the page (FR-I18N-2)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await homeAt(page, T, 'es', true);
  await page.getByTestId('live-link').click();
  await expect(page.getByTestId('live-link')).toHaveCount(0);
  await domeDrawn(page);
  await stripFilled(page);
  // R222 (D-1230): live is a tab, with no Back.
  await expect(page.getByRole('button', { name: LABEL.es.backCompact, exact: true })).toHaveCount(0);
  // R144 (FR-TONIGHT-7, FR-I18N-2): the headline's spoken name, the chip, the context line and the taps in Spanish.
  await expect(page.getByTestId('shown-time')).toHaveText(/^Hora mostrada: \d\d:\d\d:\d\d UTC ● en vivo$/);
  await expect(page.getByTestId('context-line')).toHaveAttribute('data-kind', 'up');
  await expect(page.getByTestId('context-line')).not.toContainText(/peaks|sets|fades/);
  // R148 (FR-FULL-2, FR-FULL-4): the taps and the share action are the sheet's; the page's name is the hidden `h1`.
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/^en vivo · /);
  await expect(page.getByRole('button', { name: 'controles', exact: true })).toBeVisible();
  await openSheet(page);
  await expect(page.getByTestId('live-taps').getByRole('button')).toHaveText(['▶ reproducir', 'noche', 'próximo', 'ahora']);
  // R150 (FR-GYRO-8, FR-GYRO-10), R224 (FR-CTRL-12): the `×` named "Cerrar", and the satellites' heading.
  await expect(page.getByRole('button', { name: 'Cerrar', exact: true })).toHaveText('×');
  await expect(page.getByTestId('live-satellites').getByRole('heading', { level: 2 })).toHaveText(/^Satélites \(\d+\)$/);
  await expect(page.getByRole('button', { name: 'Compartir este cielo' })).toBeVisible();
  await page.screenshot({ path: 'docs/screenshots/r32-live-390-dark-es.png' });
});

/**
 * R61 (FR-LIVE-7 as amended v1.2, FR-TRAJ-4 as amended, FR-LEG-2 as amended, D-312; F-59): the wide live page.
 * R54 (D-268) folded the rows under the box from five to two; the box was still the page's whole width, which
 * the drawing cannot fill — it is about 1.41 : 1 at the default tilt — so a third of it stayed blank at every
 * desktop size. The rows are a rail beside the box now, in the order the requirement lists them (the strip, the
 * stripe block, the playback row, the actions), under the legend and inside the chart's own side column, and the
 * box takes every row of the page's height. `live-rail.spec.ts` measures what the drawing then covers; this file
 * keeps the page's rows in their places. (F-53's legend reach needs an instant with several passes:
 * `r61-captures.spec.ts`.)
 */
test.describe('the wide live page (R61)', () => {
  const band = (inner: { y: number; height: number } | null, outer: { y: number; height: number } | null): void => {
    if (!inner || !outer) throw new Error('a row is missing');
    expect(inner.y).toBeGreaterThanOrEqual(outer.y - 1);
    expect(inner.y + inner.height).toBeLessThanOrEqual(outer.y + outer.height + 1);
  };
  const below = (lower: { y: number } | null, upper: { y: number; height: number } | null): void => {
    if (!lower || !upper) throw new Error('a row is missing');
    expect(lower.y).toBeGreaterThanOrEqual(upper.y + upper.height - 1);
  };
  const rightOf = (row: { x: number } | null, box: { x: number; width: number } | null): void => {
    if (!row || !box) throw new Error('a row is missing');
    expect(row.x).toBeGreaterThanOrEqual(box.x + box.width - 1);
  };
  // R121 (FR-SKY-2 as amended v2.5, V25-17, D-834): the readout stands in the box's top-left corner, over the
  // drawing, inside the layout's `readout` slot (R132, D-864; the slot pads a cell at each side).
  const inCorner = async (page: Page, box: { x: number; y: number; width: number; height: number } | null): Promise<void> => {
    const slot = await page.getByTestId('live-layout').locator('[data-slot="readout"]').boundingBox();
    const readout = await page.getByTestId('dome-readout').boundingBox();
    if (!slot || !readout || !box) throw new Error('a row is missing');
    expect(Math.abs(slot.x - box.x)).toBeLessThanOrEqual(1);
    expect(Math.abs(slot.y - box.y)).toBeLessThanOrEqual(1);
    expect(slot.x + slot.width).toBeLessThanOrEqual(box.x + box.width + 1);
    expect(slot.y + slot.height).toBeLessThanOrEqual(box.y + box.height + 1);
    band(readout, slot);
  };

  /**
   * The rail's rows, top to bottom, and every one of them beside the box rather than under it. R186 (FR-WIDE-1,
   * D-1098): the stripe block is the rail's `Time` group, with the playback row on its clock row (V12-13) and the
   * stripe under that; the actions are the page group under it, and the conditions follow the legend in the list.
   */
  const expectTheRail = async (page: Page, box: { x: number; y: number; width: number; height: number } | null): Promise<void> => {
    const strip = await page.getByTestId('live-sky-rows').boundingBox();
    const block = await page.getByTestId('stripe-block').boundingBox();
    const playback = await page.getByTestId('playback-row').boundingBox();
    // R216 (FR-NOW-1): `Layers` under `Time`, the conditions in `Up now` under it.
    const actions = await page.getByTestId('live-layers').boundingBox();
    for (const row of [strip, block, playback, actions]) rightOf(row, box);
    band(playback, block);
    const stripeRows = await page.getByTestId('time-stripe').boundingBox();
    below(stripeRows, playback);
    below(actions, block);
    below(strip, actions);
  };

  /** FR-TRAJ-4: whatever cadence the stripe's width buys, no label is drawn over the one beside it. */
  const expectLabelsClear = async (page: Page): Promise<void> => {
    const labels = await page.locator('[data-row="labels"] text').evaluateAll((els) => els.map((el) => el.getBoundingClientRect()).map(({ left, width }) => ({ left, right: left + width })));
    expect(labels.length).toBeGreaterThan(3);
    for (const [i, label] of labels.entries()) {
      const previous = labels[i - 1];
      if (previous) expect(label.left, `label ${String(i)} clears the one before it`).toBeGreaterThanOrEqual(previous.right);
    }
  };

  test('at 1920 × 1080: the view row in the rail beside the box, the strip and the actions with it, the stripe in the rail’s Time group with the playback on its clock row, nothing scrolls, no stepping row', async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await homeAt(page, T, 'en', true);
    await page.getByTestId('live-link').click();
    await domeDrawn(page);
    await stripFilled(page);
    // R77 (FR-WATCH-4): the stripe block is the scrubbing state's.
    await enterScrubbing(page);
    const toggle = await page.getByRole('group', { name: 'Chart view' }).boundingBox();
    const box = await page.getByTestId('chart-box').boundingBox();
    // R132 (FR-FLOW-4 wide): the view control is the rail's `View` row, beside the box; the readout in the box's corner (D-834).
    rightOf(toggle, box);
    await inCorner(page, box);
    await expectTheRail(page, box);
    await expectLabelsClear(page);
    // The hidden-objects toggle is with the actions in the rail (V12-13). R70 (FR-TRAJ-5 as amended v1.4,
    // V14-6): the stepping row is under the stripe on a pointer too — `pass ▶|` is a control a mouse has no
    // equivalent of — and the overview row is above it, in the block.
    await expect(page.getByTestId('live-layers').getByTestId('live-hidden-toggle')).toBeVisible();
    await expect(page.getByTestId('step-controls')).toBeVisible();
    await expect(page.getByRole('slider', { name: 'Night overview' })).toBeVisible();
    // R133 (FR-FLOW-9, D-850): the box is the room, down to the hint line — no band taller than a group gap under it
    // (it was the dome's 2.4 : 2.0, D-314, with the rest of the column blank); the rail's foot reaches the page's
    // bottom, and the page does not scroll.
    if (!box) throw new Error('no box');
    expect(await bandUnderBox(page, box)).toBeLessThanOrEqual(SPACE_3_PX);
    // R186 (FR-WIDE-1): the app's footer is under the layout, as on the stars page: the rail ends over it, and
    // the page is one viewport that does not scroll (R216, FR-CTRL-10: the rail is the column's one scroll).
    const foot = await page.getByTestId('live-layout').locator('[data-rail]').boundingBox();
    const footer = await page.locator('#root > footer').boundingBox();
    if (!foot || !footer) throw new Error('no list or footer');
    expect(foot.y + foot.height).toBeLessThanOrEqual(footer.y + 1);
    expect(await page.evaluate(() => document.documentElement.scrollHeight - document.documentElement.clientHeight)).toBeLessThanOrEqual(1);
  });

  /*
   * R71 (FR-LEG-6, V14-4, D-386): 1280 px was the one-column page — the box centred, the stripe and the legend
   * the page's whole width, the strip and the actions on a line under the frame. There is one wide layout now,
   * so this width gets the same rail as 1920 does, and this test fails on the old rule: it asserted
   * `data-columns='one'` and no `chart-aside`, and both are gone.
   */
  test('at 1280 × 800: the rail beside the box, the stripe in its Time group with the playback on its clock row, and no label over another', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await homeAt(page, T, 'en', true);
    await page.getByTestId('live-link').click();
    await domeDrawn(page);
    await stripFilled(page);
    await enterScrubbing(page);
    const toggle = await page.getByRole('group', { name: 'Chart view' }).boundingBox();
    const box = await page.getByTestId('chart-box').boundingBox();
    const stripe = await page.getByTestId('time-stripe').boundingBox();
    const clock = await page.getByTestId('time-readout').boundingBox();
    rightOf(toggle, box);
    await inCorner(page, box);
    await expectTheRail(page, box);
    // The legend is in that column too, under the page group (FR-LEG-2 as amended v1.4; R186: the `list` slot, above the conditions).
    const actions = await page.getByTestId('live-layers').boundingBox();
    const legend = await page.getByTestId('chart-legend-slot').boundingBox();
    rightOf(legend, box);
    below(legend, actions);
    // The block stacks: the clock readout over the stripe.
    below(stripe, clock);
    await expectLabelsClear(page);
    // R133 (FR-FLOW-9, D-850): the box is the room, down to the hint line.
    if (!box) throw new Error('no box');
    expect(await bandUnderBox(page, box)).toBeLessThanOrEqual(SPACE_3_PX);
    // R186 (FR-WIDE-1): the app's footer is under the layout, as on the stars page; at this height the rail runs past
    // the layout's foot and scrolls inside itself (the stars page's rail does the same), and the page does not scroll.
    expect(await page.evaluate(() => document.documentElement.scrollHeight - document.documentElement.clientHeight)).toBeLessThanOrEqual(1);
  });
});

/*
 * R188 (FR-FACT-2, US-53 AC3): on a desk a click on an arc highlights its pass and shows `This satellite` in the page
 * group, under `Facing`; `Esc` closes it and leaves the page where it was; a legend row's `Enter` does the same and
 * takes the focus to the group's heading.
 */
test.describe('the live page’s facts on a desk (R188)', () => {
  test.use({ viewport: { width: 1280, height: 800 }, hasTouch: false });

  test('FR-FACT-2: click the arc, the group; Esc, gone; Enter on a row, the group with its heading focused', async ({ page }) => {
    await openLiveThreePasses(page);
    const [first = '', second = ''] = await legendIds(page);
    const group = page.getByTestId('facts-group');
    await expect(group).toHaveCount(0);
    const on = await clearArcPoint(page, first);
    await page.mouse.click(on.x, on.y);
    await expect(group).toBeVisible({ timeout: 30_000 });
    await expect(group).toHaveAttribute('data-facts', 'satellite');
    await expect(group.getByRole('heading', { name: 'This satellite' })).toBeVisible();
    await expect(group.getByTestId('facts-name')).toHaveText(/^PERF \d$/);
    await expect(page.getByTestId('live-group').getByTestId('facts-group')).toBeVisible();
    // FR-LEG-4: the pick highlights the pass.
    await expect(page.getByTestId('chart-legend').locator(`button[data-pass-id="${first}"]`)).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('Escape');
    await expect(group).toHaveCount(0);
    await expect(page.getByTestId('live-page')).toBeVisible();
    await page.getByTestId('chart-legend').locator(`button[data-pass-id="${second}"]`).focus();
    await page.keyboard.press('Enter');
    await expect(group.getByRole('heading', { name: 'This satellite' })).toBeFocused({ timeout: 30_000 });
    await group.getByRole('button', { name: 'Close' }).click();
    await expect(group).toHaveCount(0);
  });
});
