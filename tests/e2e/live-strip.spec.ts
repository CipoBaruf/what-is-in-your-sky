/**
 * R213 (FR-STRIP-1, FR-STRIP-2, FR-STRIP-3, FR-STRIP-5, FR-DARK-3; US-63 AC1..AC3, US-62 AC4; D-1232): the next-pass
 * strip on a phone and on a desk, by day at Neuquén with nothing up and tonight's passes ahead
 * (`live-tonight.spec.ts`'s seed). R229 (FR-STRIP-1 as amended, FR-STRIP-7, US-67 AC3, AC5; D-1323): on a phone the
 * strip is two rows, the name whole, idle and playing, in both languages; the example's city opens the place dialog.
 */
import { expect, test, type Page } from '@playwright/test';
import { TONIGHT_LEAD_MS } from '../../src/lib/tonightJump';
import { NEUQUEN } from './observers';
import { domeDrawn, NINE_DAYS_ON, recomputeEnded, seedStoredRun, shownOnTrack, stripFilled, stubNetwork } from './liveHelpers';

/** 15:51 UTC, 12:51 at Neuquén. */
const MIDDAY = NINE_DAYS_ON + 12 * 3_600_000;
/**
 * R229: 08:50 UTC the next morning, before dawn at Neuquén. Next rise: `Titan 4B R/B` (12 cells, faint at +4.5) at
 * 09:04:09, and `SL-16 R/B (Cosmos 2369)` (bright, past the clamp) six seconds later.
 */
const DAWN = MIDDAY + (16 * 60 + 59) * 60_000;
const SIZES = [
  { width: 390, height: 844 },
  { width: 1280, height: 800 },
] as const;

async function openLive(page: Page, { locale = 'en', at = MIDDAY, showFaint = false, zoned = false }: { locale?: 'en' | 'es'; at?: number; showFaint?: boolean; zoned?: boolean } = {}): Promise<void> {
  // R229: `zoned` gives the place its zone, as a picked place has; the seed's coordinates have none, so its times say UTC.
  const observer = zoned ? { observer: { ...NEUQUEN, timeZone: 'America/Argentina/Salta' } } : {};
  await seedStoredRun(page, { settled: true, locale, prefs: { chartView: 'dome', showFaint, ...observer } });
  await page.clock.setFixedTime(at);
  await page.reload();
  await recomputeEnded(page);
  await page.clock.install({ time: at });
  await page.clock.pauseAt(at + 1_000);
  await page.evaluate(() => {
    window.location.hash = '#live';
  });
  await domeDrawn(page);
  await stripFilled(page);
  await expect
    .poll(async () => {
      await page.clock.runFor(100);
      return page.getByTestId('live-strip').getAttribute('data-kind');
    }, { timeout: 15_000 })
    .toBe('next');
}

for (const viewport of SIZES) {
  const wide = viewport.width >= 964;
  test.describe(`${String(viewport.width)} × ${String(viewport.height)}`, () => {
    test.use({ viewport, hasTouch: !wide });

    const shown = async (page: Page): Promise<number> => (wide ? Number(await page.getByTestId('time-stripe').getAttribute('aria-valuenow')) : shownOnTrack(page));

    test('US-62 AC4 (FR-STRIP-1, FR-STRIP-5): opening, no card and no dialog covers the sky; the strip is there, whole', async ({ page }) => {
      await openLive(page);
      await expect(page.locator('[role="dialog"][aria-modal="true"]')).toHaveCount(0);
      await expect(page.getByTestId('live-card')).toHaveCount(0);
      // What is under the middle of the box is the sky's own.
      const box = await page.getByTestId('chart-box').boundingBox();
      if (!box) throw new Error('no box');
      const onSky = await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest('[data-testid="live-dome"]') !== null, [box.x + box.width / 2, box.y + box.height / 2] as const);
      expect(onSky, 'the middle of the box is the sky').toBe(true);

      const strip = await page.getByTestId('live-strip').boundingBox();
      if (!strip) throw new Error('no strip');
      expect(strip.x).toBeGreaterThanOrEqual(0);
      expect(strip.x + strip.width).toBeLessThanOrEqual(viewport.width + 0.5);
      expect(strip.y + strip.height).toBeLessThanOrEqual(viewport.height + 0.5);
      if (wide) {
        await expect(page.getByTestId('live-rail-head').getByTestId('live-strip')).toBeVisible();
        expect(strip.x, 'in the rail, beside the box').toBeGreaterThanOrEqual(box.x + box.width - 0.5);
      } else {
        // D-1323: two text rows at the box's foot, its button a target that lies on the screen and is the top thing there.
        expect(strip.height).toBeLessThanOrEqual(49);
        expect(strip.y).toBeGreaterThan(box.y + box.height - 72);
        // What stands over the strip stands clear of it.
        const controls = await page.getByTestId('live-controls').boundingBox();
        if (!controls) throw new Error('no controls');
        expect(controls.y + controls.height).toBeLessThanOrEqual(strip.y + 0.5);
        const watch = await page.getByTestId('live-watch').boundingBox();
        if (!watch) throw new Error('no watch');
        expect(watch.height).toBeGreaterThanOrEqual(43.5);
        expect(watch.y + watch.height).toBeLessThanOrEqual(viewport.height + 0.5);
      }
      await page.getByTestId('live-watch').click({ trial: true });
    });

    test('US-63 AC1, AC2 (FR-STRIP-2, FR-STRIP-3): ▶ watch plays the pass, ● back to live returns to now', async ({ page }) => {
      await openLive(page);
      const strip = page.getByTestId('live-strip');
      if (wide) await expect(strip.getByTestId('next-event-label')).toHaveText(/^Next up · in /);
      else {
        await expect(strip.getByTestId('strip-lead')).toHaveText(/ · Next$/);
        await expect(strip.getByTestId('strip-pass')).toHaveText(/^.+ · \d\d:\d\d( UTC)? · in \d+ h \d\d$/);
      }
      const watch = strip.getByTestId('live-watch');
      await expect(watch).toHaveText('▶ watch');
      // The rise the strip offers (R229: the list's first bright one, FR-REV-4, so not the track's first tick).
      const rise = Number(await strip.getAttribute('data-rise'));
      const set = Number(await strip.getAttribute('data-set'));
      expect(rise).toBeGreaterThan(MIDDAY);
      // R235 (FR-STRIP-2 as amended, D-1327): the pass's visible part lasts 10 s of the clock, between 1× and 60×.
      const rate = Math.min(60, Math.max(1, (set - rise) / 10_000));

      await watch.click();
      await expect(page.getByTestId('live-play')).toHaveAttribute('data-playing', 'true');
      const from = rise - TONIGHT_LEAD_MS;
      const before = await shown(page);
      expect(before).toBe(from);
      // The pace: a second of the clock is `rate` seconds of the pass, on both shells, whatever the automatic speed says.
      await page.clock.runFor(1000);
      const moved = (await shown(page)) - before;
      expect(moved).toBeGreaterThan(rate * 850);
      expect(moved).toBeLessThan(rate * 1150);
      if (wide) await expect(page.getByRole('group', { name: 'Playback speed' }).locator('[aria-pressed="true"]')).toHaveCount(0);
      // At the set it holds 2 s, then starts again a minute before the rise.
      await page.clock.runFor(Math.ceil((set - from) / rate) - 1000 + 300);
      expect(await shown(page)).toBe(set);
      await page.clock.runFor(1200);
      expect(await shown(page)).toBe(set);
      await page.clock.runFor(1000);
      expect(await shown(page)).toBeLessThan(from + rate * 1000);
      await expect(page.getByTestId('live-play')).toHaveAttribute('data-playing', 'true');

      const back = strip.getByTestId('live-now');
      await expect(back).toHaveText('● back to live');
      await back.click();
      await page.clock.runFor(600);
      await expect(page).toHaveURL(/#live$/);
      await expect(back).toHaveCount(0);
      if (wide) {
        // Real time at 1×, running: the clock's seconds move and the line ends `● live`.
        await expect(page.getByTestId('live-indicator')).toHaveAttribute('data-state', 'live');
        await expect(page.getByTestId('live-mark')).toHaveText('● live');
        const clock = await page.getByTestId('live-clock').textContent();
        await page.clock.runFor(2000);
        await expect(page.getByTestId('live-clock')).not.toHaveText(clock ?? '');
      } else {
        // Real time, paused at now.
        await expect(page.getByTestId('shown-chip')).toHaveText('● live');
        await expect(page.getByTestId('live-play')).toHaveAttribute('data-playing', 'false');
        expect(Math.abs((await shown(page)) - MIDDAY)).toBeLessThan(20_000);
      }
    });

    test('US-63 AC3: leaving and coming back shows the strip again, and the second time asks nothing either', async ({ page }) => {
      await openLive(page);
      // R212 (FR-LAND-1): an empty hash is the live page itself, so the visit leaves by the satellites page.
      await page.evaluate(() => {
        window.location.hash = '#pass';
      });
      await expect(page.getByTestId('live-page')).toHaveCount(0);
      await page.evaluate(() => {
        window.location.hash = '#live';
      });
      await domeDrawn(page);
      await expect(page.getByTestId('live-watch')).toBeVisible();
      await expect(page.locator('[role="dialog"][aria-modal="true"]')).toHaveCount(0);
    });

    // R232 (FR-DARK-3 as amended): on a phone the line is in the sky's box, with nothing opened (`dark-sky.spec.ts`).
    test('FR-DARK-3: at noon the daytime line says satellites show after dusk', async ({ page }) => {
      await openLive(page);
      await expect(page.getByTestId('daytime-line')).toHaveText('Daytime · satellites show after dusk');
      await expect(page.getByTestId('daytime-line')).toBeInViewport();
    });
  });
}

/** R229 (D-1323): the strip's rows and its name, measured in the page. */
async function stripRows(page: Page): Promise<{ nameWhole: boolean; leadTop: number; passTop: number; leadHeight: number; passHeight: number; riseVisible: boolean; rise: string | null }> {
  return page.evaluate(() => {
    const q = (id: string): HTMLElement => {
      const el = document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
      if (el === null) throw new Error(id);
      return el;
    };
    const name = q('strip-name');
    const [lead, pass] = [q('strip-lead').getBoundingClientRect(), q('strip-pass').getBoundingClientRect()];
    // The rise time is read when its part stands on row 2's one line, whole: a part with no room wraps out of sight.
    const time = q('strip-time').getBoundingClientRect();
    const riseVisible = time.width > 0 && time.top < pass.top + 1 && time.right <= pass.right + 0.5;
    const match = /\d\d:\d\d/.exec(q('strip-time').textContent ?? '');
    return { nameWhole: name.scrollWidth <= name.clientWidth, leadTop: lead.top, passTop: pass.top, leadHeight: lead.height, passHeight: pass.height, riseVisible, rise: match?.[0] ?? null };
  });
}

const PHONES = [
  { width: 390, height: 844 },
  { width: 360, height: 740 },
] as const;

for (const viewport of PHONES) {
  for (const locale of ['en', 'es'] as const) {
    test.describe(`R229 ${locale} at ${String(viewport.width)} × ${String(viewport.height)}`, () => {
      test.use({ viewport, hasTouch: true });

      test('US-67 AC3 (FR-STRIP-1, D-1323): two rows, the name whole and the rise time visible, idle and playing', async ({ page }) => {
        await openLive(page, { locale, at: DAWN, showFaint: true, zoned: true });
        await expect(page.getByTestId('strip-name')).toHaveText('Titan 4B R/B');
        const check = async (when: string): Promise<void> => {
          const m = await stripRows(page);
          expect(m.nameWhole, `${when}: the name whole`).toBe(true);
          expect(m.rise, `${when}: a rise time`).not.toBeNull();
          expect(m.riseVisible, `${when}: the rise time visible`).toBe(true);
          // Two line boxes, one a row under the other.
          expect(Math.max(m.leadHeight, m.passHeight), `${when}: a row each`).toBeLessThanOrEqual(25);
          expect(m.passTop - m.leadTop, `${when}: two rows`).toBeGreaterThanOrEqual(m.leadHeight - 0.5);
        };
        await check('idle');
        await page.getByTestId('live-watch').click();
        await expect(page.getByTestId('live-play')).toHaveAttribute('data-playing', 'true');
        await page.clock.runFor(200);
        await expect(page.getByTestId('live-now')).toHaveText(locale === 'en' ? '● back to live' : '● volver a en vivo');
        await expect(page.getByTestId('live-strip')).toHaveAttribute('data-kind', 'next');
        await check('playing');
      });
    });
  }
}

test.describe('R229 at 390 × 844', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test('FR-REV-4, D-1323: the strip skips a faint pass; a name past the clamp ends in an ellipsis at 14 cells', async ({ page }) => {
    await openLive(page, { at: DAWN, zoned: true });
    const name = page.getByTestId('strip-name');
    // `Titan 4B R/B` (+4.5, 09:04) rises first and is faint, so the strip names the next bright pass; the list does
    // too, since the next-event pass is picked among the bright ones while the faint ones are hidden (D-1374).
    await expect(name).toHaveText('SL-16 R/B (Cosmos 2369)');
    const cut = await name.evaluate((el) => {
      const probe = document.createElement('span');
      probe.textContent = '0'.repeat(14);
      el.parentElement?.append(probe);
      const width = probe.getBoundingClientRect().width;
      probe.remove();
      return { box: el.getBoundingClientRect().width, cells: width, overflow: getComputedStyle(el).textOverflow };
    });
    expect(Math.abs(cut.box - cut.cells)).toBeLessThan(1);
    expect(cut.overflow).toBe('ellipsis');
    // The rise time beside it is still read.
    expect((await stripRows(page)).riseVisible).toBe(true);
    await listAgrees(page);
  });
});

test.describe('R229 at 1280 × 800', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('D-1374, FR-REV-4: the rail’s head block, the strip and the list name the same bright pass', async ({ page }) => {
    await openLive(page, { at: DAWN, zoned: true });
    const strip = page.getByTestId('live-strip');
    await expect(page.getByTestId('live-watch')).toHaveAttribute('aria-label', /^watch: SL-16 R\/B \(Cosmos 2369\),/);
    // The head block counts down to the strip's pass: its time is that pass's rise.
    const rise = Number(await strip.getAttribute('data-rise'));
    const clock = new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Argentina/Salta', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(rise);
    await expect(strip.getByTestId('next-event-time')).toContainText(clock);
    await listAgrees(page);
  });

  test('D-1374: with the faint passes shown, the strip names Titan and the list leads with it, untagged', async ({ page }) => {
    await openLive(page, { at: DAWN, zoned: true, showFaint: true });
    await expect(page.getByTestId('live-watch')).toHaveAttribute('aria-label', /^watch: Titan 4B R\/B,/);
    await page.evaluate(() => {
      window.location.hash = '#pass';
    });
    const first = page.locator('article[data-pass-card]').first();
    await expect(first).toContainText('Titan 4B R/B');
    await expect(first.getByTestId('card-faint')).toHaveCount(0);
  });
});

/** D-1374: on the satellites page the list's first card is the strip's bright pass, not the faint Titan before it. */
async function listAgrees(page: Page): Promise<void> {
  await page.evaluate(() => {
    window.location.hash = '#pass';
  });
  const first = page.locator('article[data-pass-card]').first();
  await expect(first).toContainText('SL-16 R/B (Cosmos 2369)', { timeout: 15_000 });
  // Titan is behind the switch with the other faint passes, not a card.
  await expect(page.getByTestId('faint-toggle')).toHaveText(/^show \d+ faint$/);
}

test.describe('R229 the example at 390 × 844', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, serviceWorkers: 'block', timezoneId: 'America/Argentina/Buenos_Aires' });

  test('FR-STRIP-7, US-67 AC5: a tap on the example’s city opens the place dialog', async ({ page }) => {
    await page.addInitScript(() => {
      sessionStorage.setItem('wiys:followAsked:v1', '1');
    });
    await page.clock.setFixedTime(NINE_DAYS_ON);
    await stubNetwork(page);
    await page.route('**/e', (route) => route.fulfill({ status: 204 }));
    await page.goto('/');
    const place = page.getByTestId('strip-place');
    await expect(place).toBeVisible({ timeout: 60_000 });
    await expect(place).toHaveText(/^\[example\] \S/);
    await place.tap();
    await expect(page.getByTestId('place-dialog')).toBeVisible();
  });

  test('FR-STRIP-7: with a place set the strip’s place name is not a link', async ({ page }) => {
    await openLive(page);
    await expect(page.getByTestId('strip-lead')).toHaveText(`${NEUQUEN.label} · Next`);
    await expect(page.getByTestId('strip-place')).toHaveCount(0);
  });
});
