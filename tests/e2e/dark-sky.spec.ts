/**
 * R232 (FR-DARK-3 as amended, US-67 AC4; D-1325): on a phone the daytime line is in the sky's box with the sheet
 * closed, never in the sheet, and the context line opens on the clouds; in twilight the line is not drawn. Neuquén's
 * seed (`live-strip.spec.ts`'s), at noon and at a twilight instant worked out from the Sun, in Spanish.
 */
import { expect, test, type Page } from '@playwright/test';
import { skyBodiesAt } from '../../src/lib/skyBodies';
import { es } from '../../src/i18n/es';
import { NEUQUEN, NINE_DAYS_ON } from './observers';
import { aimedAt, stubOrientation } from './orientation';
import { domeDrawn, openSheet, recomputeEnded, seedStoredRun, stripFilled } from './liveHelpers';

/** 15:51 UTC, 12:51 at Neuquén. */
const MIDDAY = NINE_DAYS_ON + 12 * 3_600_000;

/** The first instant after noon with the Sun between −0.5° and −6°: civil twilight, the day line gone. */
function twilight(): number {
  for (let t = MIDDAY; t < MIDDAY + 24 * 3_600_000; t += 60_000) {
    const alt = skyBodiesAt(t, NEUQUEN).sun.altDeg;
    if (alt < -0.5 && alt > -6) return t;
  }
  throw new Error('no twilight in the span');
}

async function openLive(page: Page, at: number): Promise<void> {
  await seedStoredRun(page, { settled: true, locale: 'es', prefs: { chartView: 'dome' } });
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
}

test.describe('390 × 844', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test('FR-DARK-3: at noon the daytime line is in the sky’s box with the sheet closed, not in the sheet; the context opens on the clouds', async ({ page }) => {
    await openLive(page, MIDDAY);
    await expect(page.getByTestId('live-sheet')).toHaveAttribute('data-open', 'false');
    const line = page.getByTestId('daytime-line');
    await expect(line).toHaveText(es.live.daytime);
    await expect(line).toBeInViewport({ ratio: 1 });
    const box = await page.getByTestId('chart-box').boundingBox();
    const drawn = await line.boundingBox();
    if (!box || !drawn) throw new Error('not laid out');
    expect(drawn.y, 'under the box’s top').toBeGreaterThanOrEqual(box.y - 0.5);
    expect(drawn.y + drawn.height, 'over the box’s foot').toBeLessThanOrEqual(box.y + box.height + 0.5);
    expect(drawn.x).toBeGreaterThanOrEqual(box.x - 0.5);
    expect(drawn.x + drawn.width).toBeLessThanOrEqual(box.x + box.width + 0.5);
    // It stands over the strip, the strip's top under its foot.
    const strip = await page.getByTestId('live-strip').boundingBox();
    if (strip) expect(drawn.y + drawn.height).toBeLessThanOrEqual(strip.y + 0.5);
    await openSheet(page);
    await expect(page.getByTestId('live-sheet')).not.toContainText('De día');
    // FR-DARK-3 as amended: no sky word; the line starts with the clouds.
    const clouds = Object.values(es.live.context.cloudWord).map((word) => word.replace('/', '\\/')).join('|');
    await expect(page.getByTestId('context-line')).toHaveText(new RegExp(`^(${clouds}) · `));
  });

  test('FR-DARK-3, D-987, D-1345: by day a follow refusal takes the hint’s row only; the daytime line stays, over the refusal’s line', async ({ page }) => {
    await stubOrientation(page, { answer: 'denied', readings: [aimedAt(200, 40)] });
    await page.addInitScript(() => {
      sessionStorage.setItem('wiys:followAsked:v1', '1');
    });
    await openLive(page, MIDDAY);
    await page.getByTestId('live-follow-control').click();
    const refused = page.getByTestId('live-follow-refused');
    await expect(refused).toBeVisible();
    await expect(page.getByTestId('sky-hint')).toHaveCount(0);
    const line = page.getByTestId('daytime-line');
    await expect(line).toBeVisible();
    await expect(page.getByTestId('live-hint-area')).toHaveAttribute('data-over-refusal', 'true');
    const drawn = await line.boundingBox();
    const refusal = await refused.boundingBox();
    const box = await page.getByTestId('chart-box').boundingBox();
    if (!drawn || !refusal || !box) throw new Error('not laid out');
    expect(drawn.y + drawn.height, 'the day line over the refusal’s line').toBeLessThanOrEqual(refusal.y + 0.5);
    expect(drawn.y, 'under the box’s top').toBeGreaterThanOrEqual(box.y - 0.5);
  });

  test('FR-DARK-3: in twilight the daytime line is not drawn', async ({ page }) => {
    await openLive(page, twilight());
    await expect(page.getByTestId('live-strip')).toBeVisible();
    await expect(page.getByTestId('daytime-line')).toHaveCount(0);
    await openSheet(page);
    await expect(page.getByTestId('live-sheet')).not.toContainText('De día');
  });
});
