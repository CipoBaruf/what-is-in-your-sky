/**
 * FR-LIVE-7 as amended (v1.2.1, D-312..D-315, F-59) and FR-LEG-6 (v1.4, V14-4,
 * D-386): the wide live page is the box with a rail beside it at *every* wide
 * width, and the box is cut to the drawing's own shape. The status strip, the
 * playback row and the share action are a rail beside the box, under the
 * legend; the stripe block is a row of its own under the box, the box's width,
 * at every wide width (V12-12), the playback controls on its clock's row
 * (V12-13); and the box is the largest rectangle of the
 * dome's own shape the frame leaves — as tall as the rows allow
 * or as wide as the space beside the rail, whichever binds first.
 *
 * What this measures is the thing the owner reported and no test could see:
 * how much of its box the drawing covers *across*. `dome-fit.spec.ts` (F-54)
 * holds FR-DOME-1's rule, which is about the box's shorter side — on the wide
 * page that is the height, and the drawing filled it while a third of the
 * width stayed blank. It cannot fill a box the page shapes: the dome is
 * 2.4 : 1.7 at the fit rule (about 1.41 : 1) and the old box was 1.96 : 1 at
 * 1920 x 1080 and wider above it. So the fix is the box's shape, and the
 * assertion is the drawing over the box's *width*.
 *
 * Measured on the old layout, which fails every `covers` case here: 65 % at
 * 1280 x 800, 66 % at 1920 x 1080, 68 % at 2560 x 1440, 69 % at 3840 x 2160.
 * With the cut box every size is held to FR-DOME-1's own 90 % (macOS Chromium;
 * a platform that rounds the glyph advance to a whole device pixel is held to
 * D-293's lower floor, as in `dome-fit.spec.ts`).
 *
 * The sizes are the four reference screens and, because a browser window is
 * never its screen, two real viewports: 1920 x 940 and 2560 x 1235, what a
 * 1080 p and a 1440 p monitor leave under the menu bar and the tabs (V12-10).
 *
 * R71 adds the four widths FR-LEG-6 names — 964 x 700 (the narrowest wide
 * viewport, FR-DESK-1's 100 cells), 1024 x 768, 1280 x 800 and 1660 x 900 —
 * where the page used to be one centred column with no rail at all. Every
 * assertion below runs at all of them, so the first three fail on the old rule:
 * there was no `chart-aside` to find.
 *
 * Every test sets its own viewport, so this file runs in the default project.
 *
 * R166 (FR-CLEAN-12, D-1003): from 1541 px the page is the home's 160-cell column, centred, so "hard against the
 * page's right edge" is the column's edge, not the viewport's.
 *
 * R186 (FR-WIDE-1, FR-WIDE-4, D-1098, D-1133): the shell's grid cuts the box beside the rail and the stripe block is the
 * rail's `Time` row, so the box is the same in both states and the rail is hard against the page's right edge.
 *
 * R216 (FR-NOW-1, FR-CTRL-10; D-1239): the rail reads strip, `View` with `[ Share ]`, `Time`, `Layers`, `Up now` (`Turn` and
 * `Up from` are empty until R222) and is the column's one scroll; the phone's sheet holds the same groups in that order.
 */
import { expect, test, type Locator, type Page } from '@playwright/test';
import { MIN_EXTENT_RATIO, painted, shorterSide, shorterSideFloor } from './domeInk';
import { bandUnderBox, domeDrawn, enterScrubbing, NINE_DAYS_ON, openSheet, seedStoredRun, sheetOrder, SPACE_3_PX, stripFilled, stubNetwork } from './liveHelpers';

/** The page's bottom padding plus the frame's gap: what may be left under the lowest row when the height binds. */
const UNDER_PX = 24;

async function openLive(page: Page): Promise<void> {
  await seedStoredRun(page, { settled: true });
  await page.getByTestId('live-link').click();
  await domeDrawn(page);
  await stripFilled(page);
  await boxSettled(page);
}

async function boxSettled(page: Page): Promise<void> {
  // The box is cut on a `ResizeObserver` and the raster re-fits it on another, so on a loaded machine the
  // rows can still be moving when the dome is first drawn. Two identical reads of the box is the page holding still.
  let last = '';
  await expect
    .poll(async () => {
      const rect = await page.getByTestId('chart-box').first().boundingBox();
      const now = rect ? [rect.x, rect.y, rect.width, rect.height].join(':') : '';
      const settled = now !== '' && now === last;
      last = now;
      return settled;
    })
    .toBe(true);
}

for (const [width, height] of [
  [964, 700],
  [1024, 768],
  [1280, 800],
  [1280, 720],
  [1660, 900],
  [1920, 1080],
  [1920, 940],
  [2560, 1440],
  [2560, 1235],
  [3840, 2160],
] as const) {
  test.describe(`at ${String(width)} x ${String(height)}`, () => {
    test.use({ viewport: { width, height } });

    test('cuts the box to the room the window leaves — down to the hint line — places the rows, and fills the box both ways', async ({ page }) => {
      await openLive(page);
      /*
       * R77 (FR-WATCH-5): watching, there is no scrub block under the box, so the box takes the height down to
       * the page's foot — and never smaller than the one the block leaves. The rest of this test is the scrubbing
       * page, where the block is under the box as FR-LIVE-7 has it. R133 (FR-FLOW-9, D-850): the box is the room,
       * not the dome's 2.4 : 2.0 cut from it (D-314): no band taller than a group gap stands under it.
       */
      const watching = await page.getByTestId('live-dome').getByTestId('chart-box').boundingBox();
      if (!watching) throw new Error('the page is not laid out');
      expect(await bandUnderBox(page, watching)).toBeLessThanOrEqual(SPACE_3_PX);
      await expect(page.getByTestId('stripe-block')).toHaveCount(0);
      await enterScrubbing(page);
      await boxSettled(page);
      // R186 (FR-WIDE-1, D-1098, D-1133): the rail and the box are the layout's; the layout's grid cuts the box (as on the
      // stars page), so the frame neither stacks nor cuts it, and has no aside.
      await expect(page.getByTestId('chart-frame')).toHaveAttribute('data-aside', 'false');
      await expect(page.getByTestId('chart-frame')).toHaveAttribute('data-stacked', 'false');
      await expect(page.getByTestId('chart-frame')).toHaveAttribute('data-box', 'false');
      await expect(page.getByTestId('live-page')).toHaveAttribute('data-scrub-placement', 'under');
      const box = await page.getByTestId('live-dome').getByTestId('chart-box').boundingBox();
      const block = await page.getByTestId('stripe-block').boundingBox();
      if (!box || !block) throw new Error('the page is not laid out');

      // The block is the rail's `Time` row, so the box gives it nothing: the same box in both states, to the grid's pixel.
      expect(box.width).toBeCloseTo(watching.width, 0);
      expect(Math.abs(watching.height - box.height), 'the box does not change between the states').toBeLessThanOrEqual(1);
      expect(await bandUnderBox(page, box)).toBeLessThanOrEqual(SPACE_3_PX);

      // D-312 → R216 (FR-NOW-1, D-1239): the rail is the layout's column beside the box — the strip, `View`, `Time`
      // with the stripe block, `Layers`, and `Up now` with the legend and the conditions — top to bottom.
      const rail = await page.getByTestId('live-layout').locator('[data-slot="strip"]').boundingBox();
      if (!rail) throw new Error('no rail');
      expect(rail.x).toBeGreaterThanOrEqual(box.x + box.width - 1);
      // FR-LEG-6 / FR-LEG-2 as amended v1.4: the legend shares that column.
      const legend = await page.getByTestId('chart-legend-slot').boundingBox();
      if (!legend) throw new Error('no legend');
      expect(legend.x, 'the legend is beside the box').toBeGreaterThanOrEqual(box.x + box.width - 1);
      let above = 0;
      for (const id of ['live-indicator', 'live-share', 'stripe-block', 'live-layers', 'chart-legend-slot', 'live-sky-rows']) {
        const row = await page.getByTestId(id).boundingBox();
        if (!row) throw new Error(`${id} is not laid out`);
        expect(row.x, `${id} is in the rail`).toBeGreaterThanOrEqual(rail.x - 1);
        expect(row.y, `${id} is under the row before it`).toBeGreaterThanOrEqual(above - 1);
        above = row.y + row.height;
      }
      const rightEdge: number = rail.x;
      // R166 (FR-CLEAN-12, D-1003): the page's right edge is its column's — `HOME_MAX_CELLS` from 1541 px, centred. R186:
      // the box is the room beside the rail, so the rail stands hard against that edge.
      const column = await page.getByTestId('live-page').boundingBox();
      if (!column) throw new Error('no page');
      expect(column.x + column.width - (rail.x + rail.width), 'the rail is hard against the page’s right edge').toBeLessThanOrEqual(UNDER_PX);

      // D-315 (V12-12): a row of the frame's own under the box at every wide width, the box's width. Its
      // cadence is the stripe's own (FR-TRAJ-4, `labelEveryHours` on the width it measures): every two hours
      // where twelve labels fit — eleven or twelve, one slot being the date at midnight — and every three
      // hours in a narrower box, eight or nine — six where `keepLabels` drops the ones that would touch, in the
      // short one-column window's 40-cell box. `live.spec.ts` holds that none overlap.
      // R186 (FR-WIDE-1): the block is the rail's `Time` row, beside the box and above `Layers` (R216).
      expect(block.x).toBeGreaterThanOrEqual(box.x + box.width - 1);
      const layersRow = await page.getByTestId('live-layers').boundingBox();
      if (!layersRow) throw new Error('no layers');
      expect(layersRow.y).toBeGreaterThanOrEqual(block.y + block.height - 1);
      /*
       * Never narrower than the box: the box's width, or the 44-cell floor of `.stripe`'s `max()` over a box
       * the window has cut smaller than that. R71 (D-386) brings the narrow wide widths here, where the second
       * case is the usual one — at 964 x 700 the stripe block is four rows and 282 px tall, so the box it
       * leaves is 292 px wide against the stripe's 424 — and the stripe cannot be centred *on* a box narrower
       * than itself. So: centred on the box where the box is the wider, and the box inside its span where it
       * is not. `live.spec.ts` holds the labels of that narrow stripe clear of one another.
       */
      expect(Math.abs(block.x - rail.x), `the stripe and the rail share a left edge: rail ${JSON.stringify(rail)}, stripe ${JSON.stringify(block)}`).toBeLessThanOrEqual(1);
      expect(await page.locator('[data-row="labels"] text').count()).toBeGreaterThanOrEqual(4);
      // D-318: the playback controls share the clock's row above the stripe, under the box — not the rail. Beside
      // the clock where the box is wide enough for both, wrapped under it where it is not, and in either case
      // above the stripe's rows and left of the rail.
      const clock = await page.getByTestId('time-readout').boundingBox();
      const playback = await page.getByTestId('playback-row').boundingBox();
      const stripe = await page.getByTestId('time-stripe').boundingBox();
      if (!clock || !playback || !stripe) throw new Error('the time row is not laid out');
      expect(playback.x).toBeGreaterThanOrEqual(rightEdge - 1);
      expect(playback.y + playback.height).toBeLessThanOrEqual(stripe.y + 1);
      const beside = playback.x >= clock.x + clock.width - 1 && playback.y < clock.y + clock.height && playback.y + playback.height > clock.y;
      const wrapped = playback.y >= clock.y + clock.height - 1 && Math.abs(playback.x - clock.x) <= 1;
      expect(beside || wrapped, `the playback row is beside the clock or wrapped under it (clock ${String(clock.x)},${String(clock.y)} ${String(clock.width)}×${String(clock.height)}; playback ${String(playback.x)},${String(playback.y)} ${String(playback.width)}×${String(playback.height)})`).toBe(true);

      // The page never scrolls to make room: the box was cut from what fits. R186 (FR-WIDE-1): the app's footer is under
      // the layout, inside the viewport, as on the stars page.
      expect(await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.scrollHeight])).toEqual([width, height]);

      // …and the drawing in it: at least 90 % of the box's shorter side (FR-DOME-1), centred, not two thirds of it with
      // the top cut off. R133 (FR-FLOW-9, D-850): the box is the room and not the drawing's own shape any more, so the
      // longer side is the box's margin — the floor is the shorter side's, scaled by the box's shape where the height
      // is the shorter and the box squarer than 2.4 : 2.0 (`shapes.spec.ts`'s rule). One load per size (FR-CI-1).
      const dome = page.getByTestId('live-dome');
      await expect
        .poll(async () => {
          const boxNow = await dome.getByTestId('chart-box').boundingBox();
          if (!boxNow) return 0;
          const { extent, layers } = await painted(dome.locator('[data-drawing="dome"]'));
          if (layers.length === 0) return 0;
          const side = shorterSide(boxNow);
          return (extent[side] / boxNow[side]) * (MIN_EXTENT_RATIO / shorterSideFloor(layers, boxNow));
        }, { message: 'the drawing over the shorter side of its box, at FR-DOME-1’s own floor' })
        .toBeGreaterThanOrEqual(MIN_EXTENT_RATIO);
      const { extent, layers } = await painted(dome.locator('[data-drawing="dome"]'));
      const cell = Math.max(...layers.map((layer) => layer.cellWidthPx)) * 2;
      expect(extent.x).toBeGreaterThanOrEqual(box.x - 1);
      expect(extent.x + extent.width).toBeLessThanOrEqual(box.x + box.width + 1);
      expect(extent.y).toBeGreaterThanOrEqual(box.y);
      expect(extent.y + extent.height).toBeLessThanOrEqual(box.y + box.height + 1);
      const blankAbove = extent.y - box.y;
      const blankBelow = box.y + box.height - extent.y - extent.height;
      expect(Math.abs(blankAbove - blankBelow), `blank above ${String(blankAbove)} px, below ${String(blankBelow)} px`).toBeLessThanOrEqual(cell);
    });
  });
}

/**
 * FR-CTRL-10's check: every element under `root` whose `overflow-y` is `auto` or `scroll` and whose content is taller than
 * its box, and that has an ancestor (`root` included) with the same — a scroll inside a scroll. Named for the message.
 */
async function nestedScrolls(page: Page, root: string): Promise<string[]> {
  return page.locator(root).first().evaluate((top) => {
    const scrolls = (el: Element): boolean => {
      const y = getComputedStyle(el).overflowY;
      return (y === 'auto' || y === 'scroll') && el.scrollHeight > el.clientHeight + 1;
    };
    const found: string[] = [];
    for (const el of top.querySelectorAll('*')) {
      if (!scrolls(el)) continue;
      for (let up = el.parentElement; up !== null; up = up.parentElement) {
        if (scrolls(up)) {
          found.push(`${el.tagName.toLowerCase()}[${el.getAttribute('data-testid') ?? el.getAttribute('data-slot') ?? String(el.className)}] ${String(el.scrollHeight)} > ${String(el.clientHeight)}`);
          break;
        }
        if (up === top) break;
      }
    }
    return found;
  });
}

/** Every element inside `root` (not `root`) that scrolls down: `overflow-y` `auto` or `scroll` with content taller than its box. */
async function scrollersInside(page: Page, root: string): Promise<string[]> {
  return page.locator(root).first().evaluate((top) =>
    [...top.querySelectorAll('*')]
      .filter((el) => {
        const y = getComputedStyle(el).overflowY;
        return (y === 'auto' || y === 'scroll') && el.scrollHeight > el.clientHeight + 1;
      })
      .map((el) => `${el.tagName.toLowerCase()}[${el.getAttribute('data-testid') ?? el.getAttribute('data-slot') ?? String(el.className)}] ${String(el.scrollHeight)} > ${String(el.clientHeight)}`),
  );
}

/**
 * R216 (FR-NOW-1, FR-CTRL-10) and R222 (FR-LAND-3, D-1240): the rail's groups in order, the stars page's three among
 * them — `Turn` (on the globe, wide only), `Layers` with the stars' layers, and `Up from <place>`.
 */
test.describe('R216, R222: the live rail, in order (FR-NOW-1, FR-LAND-3, FR-CTRL-10)', () => {
  test.describe('at 1280 × 800', () => {
    test.use({ viewport: { width: 1280, height: 800 }, hasTouch: false });

    test('FR-NOW-1, FR-LAND-3: the rail reads all seven groups — strip, View with Share, Time, Turn, Layers, Up now, Up from — and nothing inside it scrolls (FR-CTRL-10)', async ({ page }) => {
      await openLive(page);
      const layout = page.getByTestId('live-layout');
      // On the dome `Turn` is not drawn: it turns the globe alone (FR-LAND-3).
      const slots = () => layout.locator('[data-rail] > [data-slot]').evaluateAll((els) => els.map((el) => el.getAttribute('data-slot')));
      expect(await slots(), 'on the dome').toEqual(['strip', 'view', 'time', 'layers', 'upNow', 'upFrom']);
      await layout.locator('[data-slot="view"]').getByRole('group', { name: 'Chart view' }).getByRole('button', { name: 'Globe' }).click();
      await expect(page.getByTestId('sky-chart')).toHaveAttribute('data-view', 'globe');
      for (const held of [false, true]) {
        if (held) await enterScrubbing(page);
        const order = await slots();
        expect(order, `held ${String(held)}`).toEqual(['strip', 'view', 'time', 'turn', 'layers', 'upNow', 'upFrom']);
        // The groups top to bottom, each under the one before it.
        let above = 0;
        for (const name of order) {
          const box = await layout.locator(`[data-rail] > [data-slot="${name ?? ''}"]`).boundingBox();
          if (!box) throw new Error(`${name ?? ''} is not laid out`);
          expect(box.y, `${name ?? ''} is under the group before it`).toBeGreaterThanOrEqual(above - 1);
          above = box.y + box.height;
        }
        // `View`: the views, `[ Share ]` at the group's right; `Layers`: `[x] stars` and `Hidden objects`; `Up now`: the legend.
        const view = layout.locator('[data-slot="view"]');
        await expect(view.getByRole('heading', { name: 'View' })).toBeVisible();
        const share = await view.getByTestId('live-share').boundingBox();
        const control = await view.getByRole('group', { name: 'Chart view' }).boundingBox();
        const rail = await layout.locator('[data-rail]').boundingBox();
        if (!share || !control || !rail) throw new Error('the view row is not laid out');
        expect(share.x, 'Share is right of the views').toBeGreaterThan(control.x + control.width);
        expect(rail.x + rail.width - (share.x + share.width), 'Share is at the group’s right').toBeLessThanOrEqual(24);
        const layers = layout.locator('[data-slot="layers"]');
        await expect(layers.getByRole('heading', { name: 'Layers' })).toBeVisible();
        for (const layer of ['stars', 'figures', 'planets', 'names', 'faint']) await expect(layers.locator(`[data-layer="${layer}"]`), layer).toBeVisible();
        await expect(layers.getByTestId('live-hidden-toggle')).toBeVisible();
        const turn = layout.locator('[data-slot="turn"]');
        await expect(turn.getByRole('heading', { name: 'Turn' })).toBeVisible();
        await expect(turn.getByRole('button', { name: 'with you' })).toHaveAttribute('aria-pressed', 'true');
        await expect(layout.locator('[data-slot="upFrom"]').getByRole('heading', { name: /Up from / })).toBeVisible();
        await expect(layout.locator('[data-slot="upNow"]').getByTestId('chart-legend-slot')).toBeAttached();
        if (!held) await expect(layout.locator('[data-slot="time"]').getByTestId('live-scrub')).toBeVisible();
        // FR-CTRL-10: the rail is the column's one scroll; no element inside it scrolls, and none sits in another scroll.
        expect(await scrollersInside(page, '[data-testid="live-layout"] [data-rail]'), `held ${String(held)}: scrolling elements inside the rail`).toEqual([]);
        expect(await nestedScrolls(page, 'body'), `held ${String(held)}: a scroll inside a scroll`).toEqual([]);
      }
    });

    test('FR-REV-13: at real time `Time` holds ❚❚ pause and the four speeds, 1× pressed, and the pause holds the clock', async ({ page }) => {
      await openLive(page);
      const time = page.getByTestId('live-layout').locator('[data-rail] > [data-slot="time"]');
      await expect(time.getByTestId('time-control')).toHaveAttribute('data-state', 'watching');
      const play = time.getByTestId('live-play');
      await expect(play).toBeVisible();
      await expect(play).toHaveAttribute('data-playing', 'true');
      await expect(play).toContainText('❚❚');
      const speeds = time.getByTestId('playback-controls').getByRole('button').filter({ hasText: /×$/ });
      await expect(speeds).toHaveText(['1×', '60×', '600×', '3600×']);
      for (const [i, pressed] of ['true', 'false', 'false', 'false'].entries()) await expect(speeds.nth(i)).toHaveAttribute('aria-pressed', pressed);
      await play.click();
      // The pause holds the second on screen (D-1253): the indicator says held, the button is play, and keeps the focus.
      await expect(page.getByTestId('live-indicator')).toHaveAttribute('data-state', 'held');
      await expect(time.getByTestId('live-play')).toHaveAttribute('data-playing', 'false');
      await expect(time.getByTestId('live-play')).toBeFocused();
      const stripe = time.getByTestId('time-stripe');
      const held = await stripe.getAttribute('aria-valuenow');
      await page.waitForTimeout(2_000);
      await expect(stripe).toHaveAttribute('aria-valuenow', held ?? '');
      await expect(time.getByTestId('held-offset')).toHaveText(/^ · [+−]\d+ min$/);
    });
  });

  test.describe('at 390 × 844', () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

    test('FR-NOW-1, FR-LAND-3: the sheet holds the same groups in the same order, no Turn, and the sheet’s body is its one scroll (FR-CTRL-10)', async ({ page }) => {
      await seedStoredRun(page, { settled: true });
      await page.getByTestId('live-link').click();
      await domeDrawn(page);
      await openSheet(page);
      const groups = await page.getByTestId('sheet-body').locator(':scope > [data-group]').evaluateAll((els) => els.map((el) => el.getAttribute('data-group')));
      expect(groups).toEqual(['strip', 'view', 'time', 'layers', 'upNow', 'upFrom']);
      const rows = (await sheetOrder(page)).filter((id) => id !== 'live-follow');
      expect(rows).toEqual(['live-context', 'live-view-row', 'live-facing', 'live-timeline', 'live-layers', 'live-satellites', 'live-up-from', 'app-footer']);
      await expect(page.getByTestId('live-view-row').getByTestId('live-share')).toBeVisible();
      await expect(page.getByTestId('live-layers').getByTestId('live-hidden-toggle')).toBeAttached();
      expect(await scrollersInside(page, '[data-testid="sheet-body"]'), 'scrolling elements inside the sheet').toEqual([]);
      expect(await nestedScrolls(page, 'body'), 'a scroll inside a scroll').toEqual([]);
    });
  });
});

/**
 * R219 (FR-NOW-2, FR-NOW-3, US-65 AC9; D-1239): `Up now` is the legend's up-only form — the satellites up, then the
 * Moon and the Sun on one edge, `No satellite up` at the column's — and then `Clouds` and `Moon` rows.
 */
async function expectUpNow(page: Page, label: string, bodies: readonly string[] | 'any' = 'any'): Promise<void> {
  const upNow = page.getByTestId('live-layout').locator('[data-slot="upNow"]');
  const legend = upNow.locator('[data-testid="chart-legend"][data-up-only="true"]');
  await expect(legend, label).toBeVisible();
  const heading = await upNow.getByRole('heading', { name: 'Up now' }).boundingBox();
  if (!heading) throw new Error(`${label}: no Up now heading`);
  // Each row's first ink — the swatch, or the words of `No satellite up` — and the column's left edge.
  const starts = await legend.locator(':scope > li').evaluateAll((items) =>
    items.map((li) => {
      const swatch = li.querySelector('[data-color]');
      if (swatch) return { body: li.getAttribute('data-body'), none: false, x: swatch.getBoundingClientRect().x };
      const range = document.createRange();
      range.selectNodeContents(li);
      return { body: li.getAttribute('data-body'), none: true, x: range.getBoundingClientRect().x };
    }),
  );
  // The bodies are listed while the drawing carries them (D-1281): the Moon above the horizon, the Sun above −18°.
  const listed = starts.map((row) => row.body).filter(Boolean);
  if (bodies === 'any') expect(['moon', 'sun'].filter((body) => listed.includes(body)), `${label}: the Moon before the Sun`).toEqual(listed);
  else expect(listed, `${label}: the bodies`).toEqual(bodies);
  // `No satellite up` at the column's left edge, the heading's (FR-NOW-2); the satellites', the Moon's and the Sun's
  // swatches on one edge, a pickable row's padding in, which the body lines indent by (US-65 AC9, D-1282).
  for (const row of starts.filter((start) => start.none)) expect(Math.abs(row.x - heading.x), `${label}: No satellite up at the column's left edge`).toBeLessThanOrEqual(1);
  const rows = starts.filter((start) => !start.none);
  const edge = rows[0]?.x ?? heading.x;
  expect(edge - heading.x, `${label}: the rows' edge, one cell in`).toBeGreaterThanOrEqual(0);
  expect(edge - heading.x, `${label}: the rows' edge, one cell in`).toBeLessThanOrEqual(12);
  for (const row of rows) expect(Math.abs(row.x - edge), `${label}: ${row.body ?? 'a satellite'} on the rows' edge`).toBeLessThanOrEqual(1);
  // The two rows after the legend, `Clouds` then `Moon`, and no status line.
  const legendBottom = await legend.evaluate((el) => el.getBoundingClientRect().bottom);
  const cloud = await upNow.getByTestId('live-cloud').boundingBox();
  const moon = await upNow.getByTestId('live-moon').boundingBox();
  if (!cloud || !moon) throw new Error(`${label}: the sky rows are not laid out`);
  expect(cloud.y, `${label}: Clouds after the legend`).toBeGreaterThanOrEqual(legendBottom - 1);
  expect(moon.y, `${label}: Moon after Clouds`).toBeGreaterThanOrEqual(cloud.y + cloud.height - 1);
  await expect(upNow.getByTestId('live-cloud')).toContainText('Clouds');
  await expect(upNow.getByTestId('live-moon')).toContainText(/Moon.*% lit/);
  await expect(page.getByTestId('status-strip')).toHaveCount(0);
}

/** FR-LAND-4: the sheet's head opens on the place line, the `×` at its end; no page link (R232, FR-REV-1). */
async function expectPlaceFirst(page: Page, kind: 'example' | 'set'): Promise<void> {
  await openSheet(page);
  const head = page.getByTestId('sheet-head');
  const line = head.getByTestId('place-line');
  await expect(line).toHaveAttribute('data-place', kind);
  await expect(line.getByTestId('place-change')).toBeVisible();
  expect(await head.evaluate((el) => el.firstElementChild?.getAttribute('data-testid'))).toBe('sheet-place');
  const place = await page.getByTestId('sheet-place').boundingBox();
  const close = await page.getByTestId('sheet-close').boundingBox();
  if (!place || !close) throw new Error('the head is not laid out');
  await expect(page.getByTestId('sheet-links')).toHaveCount(0);
  expect(close.x, 'the × after the place line').toBeGreaterThanOrEqual(place.x + place.width - 1);
}

test.describe('R219: what is up now, as rows (FR-NOW-2, FR-NOW-3, FR-LAND-4)', () => {
  test.describe('at 1280 × 800', () => {
    test.use({ viewport: { width: 1280, height: 800 }, hasTouch: false });

    test('FR-NOW-2, FR-NOW-3: with a pass up and with nothing up, the Moon and the Sun at the left edge, Clouds and Moon after', async ({ page }) => {
      await openLive(page);
      await enterScrubbing(page);
      const legend = page.getByTestId('chart-legend');
      // A pass's rise, then two minutes on: the pass is up.
      await page.getByRole('button', { name: 'Next pass' }).click();
      await page.getByTestId('time-stripe').focus();
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('ArrowRight');
      await expect(legend.locator('[data-pass-id]').first()).toBeVisible();
      await expect(legend.getByTestId('legend-up-none')).toHaveCount(0);
      await expectUpNow(page, 'a pass up');
      // Three minutes back, before the rise: nothing up, and the first line says so.
      for (let step = 0; step < 3; step += 1) await page.keyboard.press('ArrowLeft');
      await expect(legend.getByTestId('legend-up-none')).toHaveText('No satellite up');
      await expect(legend.locator('[data-pass-id]')).toHaveCount(0);
      await expectUpNow(page, 'nothing up');
      // An hour at a time into the day, until the Moon and the Sun are both listed: their rows at the edge too. The
      // bodies are worked out at most once a second of wall time (FR-LIVE-5), so each hour waits for them.
      const both = async (): Promise<boolean> => (await legend.locator('[data-body="moon"]').count()) + (await legend.locator('[data-body="sun"]').count()) === 2;
      for (let hour = 0; hour < 24 && !(await both()); hour += 1) {
        for (let step = 0; step < 6; step += 1) await page.keyboard.press('Shift+ArrowRight');
        await page.waitForTimeout(1_200);
      }
      await expectUpNow(page, 'the Moon and the Sun up', ['moon', 'sun']);
    });
  });

  test.describe('at 390 × 844', () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

    test('FR-LAND-4: the sheet opens on the place line with the example', async ({ browser }) => {
      // The example is the zone's city (FR-OPEN-1), so the context has `examplePages.spec.ts`'s zone.
      const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, timezoneId: 'America/Argentina/Buenos_Aires', serviceWorkers: 'block' });
      const page = await context.newPage();
      await page.addInitScript(() => {
        sessionStorage.setItem('wiys:followAsked:v1', '1');
      });
      await page.clock.setFixedTime(NINE_DAYS_ON);
      await stubNetwork(page);
      await page.route('**/e', (route) => route.fulfill({ status: 204 }));
      await page.goto('/');
      await expect(page.getByTestId('live-page')).toHaveAttribute('data-state', 'live', { timeout: 60_000 });
      await expectPlaceFirst(page, 'example');
      await expect(page.getByTestId('sheet-place')).toContainText('Buenos Aires · example');
      await context.close();
    });

    test('FR-LAND-4: the sheet opens on the place line with a place', async ({ page }) => {
      await seedStoredRun(page, { settled: true });
      await page.getByTestId('live-link').click();
      await domeDrawn(page);
      await expectPlaceFirst(page, 'set');
    });
  });
});

/**
 * R237 (FR-REV-2, D-1326): one `Up now` at both widths — the sheet's satellites group is the rail's, headed
 * `Arriba ahora`, the legend's one form with the Sun's and the Moon's rows, then `Nubes` and `Luna`; the star count and
 * the planets line are the first lines of `Sobre <place>`, under its heading. Both widths open the same stored run at
 * the same fixed instant, so the texts are compared whole.
 */
async function oneUpNow(page: Page, upNow: Locator, label: string): Promise<string[]> {
  const legend = upNow.getByTestId('chart-legend');
  await expect(legend.locator('[data-body="sun"]'), `${label}: the Sun's row`).toHaveCount(1);
  await expect(legend.locator('[data-body="moon"]'), `${label}: the Moon's row`).toHaveCount(1);
  await expect(upNow.getByTestId('live-moon'), `${label}: the Moon's light`).toContainText(/% iluminada|% lit/);
  expect(await upNow.evaluate((el) => el.firstElementChild?.tagName), `${label}: the heading first`).toBe('H2');
  const upFrom = page.getByTestId('live-up-from').getByTestId('stars-field');
  // The count lines straight under the heading, and the list under them.
  expect(await upFrom.evaluate((el) => [...el.children].slice(0, 2).map((child) => child.getAttribute('data-testid') ?? child.tagName)), `${label}: Up from's order`).toEqual(['H2', 'globe-count']);
  await upFrom.scrollIntoViewIfNeeded();
  const heading = await upFrom.getByRole('heading').first().boundingBox();
  const count = await upFrom.getByTestId('globe-count').boundingBox();
  if (!heading || !count) throw new Error(`${label}: Up from is not laid out`);
  expect(count.y, `${label}: the count line under Up from's heading`).toBeGreaterThanOrEqual(heading.y + heading.height - 1);
  return [
    ...(await upNow.getByRole('heading').first().evaluate((el) => [(el.textContent ?? '').replace(/\s+/g, ' ').trim()])),
    ...(await legend.locator(':scope > li').evaluateAll((items) => items.map((li) => (li.textContent ?? '').replace(/\s+/g, ' ').trim()))),
    ...(await upNow.getByTestId('live-sky-rows').evaluate((el) => [...el.children].map((row) => (row.textContent ?? '').replace(/\s+/g, ' ').trim()))),
    ...(await upFrom.evaluate((el, n) => [...el.children].slice(0, n).map((child) => (child.textContent ?? '').replace(/\s+/g, ' ').trim()), 2)),
  ];
}

test.describe('R237: one Up now at both widths (FR-REV-2, D-1326)', () => {
  test('FR-REV-2: the rail at 1280 × 800 and the 390 × 844 sheet carry the same Up now and the count under Up from', async ({ browser }) => {
    const read = async (phone: boolean): Promise<string[]> => {
      const context = await browser.newContext(phone ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } : { viewport: { width: 1280, height: 800 }, hasTouch: false });
      const page = await context.newPage();
      await seedStoredRun(page, { locale: 'es', settled: true });
      await page.getByTestId('live-link').click();
      await domeDrawn(page);
      if (phone) await openSheet(page);
      const upNow = phone ? page.getByTestId('sheet-body').getByTestId('live-satellites') : page.getByTestId('live-layout').locator('[data-slot="upNow"]').getByTestId('live-group');
      const lines = await oneUpNow(page, upNow, phone ? 'the sheet' : 'the rail');
      // The legend's compact form is gone (D-1326): no `Satélites (n)` heading anywhere on the page.
      await expect(page.getByRole('heading', { name: /^Satélites \(/ })).toHaveCount(0);
      await context.close();
      return lines;
    };
    const rail = await read(false);
    const sheet = await read(true);
    expect(rail[0]).toBe('Arriba ahora');
    expect(rail.some((line) => line.startsWith('Nubes'))).toBe(true);
    expect(rail.some((line) => line.startsWith('Luna'))).toBe(true);
    expect(rail.some((line) => line.startsWith('Sobre '))).toBe(true);
    expect(sheet, 'the same heading and row texts').toEqual(rail);
  });
});
