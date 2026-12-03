/**
 * R8 (FR-WX-1..5, FR-LOC-3, US-7): the Neuquén flow with the Open-Meteo
 * forecast routed to the recorded response — every card and the Now panel
 * wear a cloud badge computed from it, the tooltip states the thresholds and
 * the provider, and every time on screen is in `America/Argentina/Salta`,
 * the zone the response carries. The page clock is the fixture's own fetch
 * time; the v1 window is 72 h and the recorded body stops three days in, so
 * the last night's cards read `unknown` (FR-OFF-3) and the rest are verdicts.
 * With the Open-Meteo route aborted (FR-X-4, US-7 AC4) the list still
 * renders, every badge reads unknown and times stay in UTC.
 */
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { withSettings } from './liveHelpers';

interface HaFixture {
  observer: { lat: number; lon: number };
}
interface ForecastMeta {
  fetchedAt: string;
  cell: { lat: number; lon: number };
}

const OMM_DATE = '2026-09-02';
const FORECAST = '2026-09-02-neuquen-forecast';
const ha = JSON.parse(readFileSync(`tests/fixtures/heavens-above/${OMM_DATE}-neuquen-iss.json`, 'utf8')) as HaFixture;
const meta = JSON.parse(readFileSync(`tests/fixtures/open-meteo/${FORECAST}.meta.json`, 'utf8')) as ForecastMeta;
const NEUQUEN = `${String(ha.observer.lat)}, ${String(ha.observer.lon)}`;
const ZONE = 'America/Argentina/Salta';
const STATES = ['clear', 'partly', 'obscured'];
/** The last hour the recorded body carries; past it every verdict is `unknown` (FR-OFF-3). */
const forecast = JSON.parse(readFileSync(`tests/fixtures/open-meteo/${FORECAST}.json`, 'utf8')) as { hourly: { time: number[] } };
const FORECAST_END_MS = (forecast.hourly.time.at(-1) ?? 0) * 1000;
/** No LEO pass above 10° lasts this long, so a pass starting this far inside the response peaks inside it too. */
const PEAK_MARGIN_MS = 30 * 60_000;

/** What `lib/timeFormat` prints for `t` in `zone`: "2026-09-02 21:05:10 GMT-3" (same Intl data in Node and Chromium). */
function localStamp(t: number, zone: string): string {
  const p = new Map(new Intl.DateTimeFormat('en-GB', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23', timeZoneName: 'short' }).formatToParts(t).map((x) => [x.type, x.value]));
  return `${p.get('year') ?? ''}-${p.get('month') ?? ''}-${p.get('day') ?? ''} ${p.get('hour') ?? ''}:${p.get('minute') ?? ''}:${p.get('second') ?? ''} ${p.get('timeZoneName') ?? ''}`;
}

test.beforeEach(async ({ page }) => {
  await page.route('https://celestrak.org/**', async (route) => {
    const url = new URL(route.request().url());
    await route.fulfill({
      path: `tests/fixtures/omm/${OMM_DATE}-${url.searchParams.get('GROUP') ?? 'unknown'}.json`,
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*' },
    });
  });
});

test('cloud words from the recorded forecast on every card and the conditions table, times in America/Argentina/Salta', async ({ page }) => {
  const t = Date.parse(meta.fetchedAt);
  await page.clock.setFixedTime(t);
  const forecastRequests: URL[] = [];
  await page.route('https://api.open-meteo.com/**', async (route) => {
    forecastRequests.push(new URL(route.request().url()));
    await route.fulfill({ path: `tests/fixtures/open-meteo/${FORECAST}.json`, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' } });
  });

  // R212 (FR-LAND-6, D-1135): the 72 h list is the phone's satellites page; a desk's pass page lists the next 24 h.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#pass');
  await withSettings(page, async () => {
    await page.getByLabel('Coordinates · e.g. -38.93, -67.99').fill(NEUQUEN);
  });
  const status = page.getByRole('region', { name: 'Upcoming passes' }).getByRole('status');
  await expect(status).toHaveText(/\d+ visible passes in 72 h/, { timeout: 30_000 });

  // FR-WX-1 / PLAN §7.3: one request, for the 0.1° cell, with exactly the four hourly variables over four days (FR-OFF-3).
  expect(forecastRequests).toHaveLength(1);
  const [req] = forecastRequests;
  expect(req?.searchParams.get('latitude')).toBe(meta.cell.lat.toFixed(1));
  expect(req?.searchParams.get('longitude')).toBe(meta.cell.lon.toFixed(1));
  expect(req?.searchParams.get('hourly')?.split(',')).toEqual(['cloud_cover', 'cloud_cover_low', 'cloud_cover_mid', 'cloud_cover_high']);
  expect(req?.searchParams.get('forecast_days')).toBe('4');
  expect(req?.searchParams.get('timezone')).toBe('auto');
  expect(req?.searchParams.get('timeformat')).toBe('unixtime');

  // Every card: a three-state badge while the response covers the pass and `unknown` past its last hour (FR-OFF-3 —
  // the recorded body stops three days in, and the v1 window is 72 h), and a start time in the Salta zone either way.
  const cards = page.locator('article[data-pass-id]');
  const count = await cards.count();
  expect(count).toBeGreaterThan(0);
  let covered = 0;
  for (let i = 0; i < count; i++) {
    const card = cards.nth(i);
    const badge = card.locator('[data-state]');
    await expect(badge).toHaveCount(1);
    const startMs = Number((await card.getAttribute('data-pass-id'))?.split('-')[1]);
    if (startMs > FORECAST_END_MS) {
      await expect(badge).toHaveAttribute('data-state', 'unknown');
      await expect(badge).toHaveText('[no forecast]');
    } else if (startMs + PEAK_MARGIN_MS <= FORECAST_END_MS) {
      // The badge reads the peak, which is minutes after the start; well inside the response it must have a verdict.
      covered += 1;
      expect(STATES).toContain(await badge.getAttribute('data-state'));
      // R81 (FR-FIRST-10): the card's cloud tag (R234, FR-REV-5), its percentage in the tooltip behind it (US-7 AC3).
      await expect(badge).toHaveText(/^\[(clear|partly|obscured)\]$/);
      await expect(card.locator('[role="tooltip"]')).toContainText(/^(\[Clouds\] )?\d+ % effective cloud at the pass peak\./);
    }
    // The start on the card's first line is the Salta clock time (`21:14`); the zone's name is the forecast stamp's.
    await expect(card.getByTestId('card-first-line')).toContainText(localStamp(startMs, ZONE).slice(11, 16));
    await expect(card.locator('[role="tooltip"]')).toContainText('GMT-3');
    await expect(card).not.toContainText('UTC');
  }
  expect(covered).toBeGreaterThan(0);

  // US-7 AC2/AC3: the thresholds, the provider and the fetch time. R84 (D-557): on a card the cloud word is text
  // inside the card's one control, not a tab stop of its own, so they are its description rather than a
  // tooltip opened from the keyboard; the When table's word below is still the focusable trigger.
  const firstBadge = cards.first().locator('[data-state]');
  await expect(firstBadge).not.toHaveAttribute('tabindex');
  await expect(firstBadge).toHaveAccessibleDescription(/Clear below 30 %, partly cloudy 30–70 %, likely obscured above 70 %/);
  await expect(firstBadge).toHaveAccessibleDescription(new RegExp(`Forecast by Open-Meteo, fetched ${localStamp(t, ZONE).replace(/[+]/g, '\\+')}`));

  // FR-WX-3 as amended v2.0.2: the current cloud cover is the When table's Clouds now row — the word, and
  // behind it the percentage and the forecast's local fetch time (the Now panel's "as of" was local too).
  const clouds = page.getByTestId('conditions').locator('[data-row="clouds"]');
  await expect(clouds.getByRole('term')).toHaveText('Clouds now');
  await expect(clouds.locator('[data-state]')).toHaveText(/^(Clear|Partly cloudy|Likely obscured)$/);
  await expect(clouds.locator('[role="tooltip"]')).toContainText(/\d+ % effective cloud right now\./);
  await expect(clouds.locator('[role="tooltip"]')).toContainText(`Forecast by Open-Meteo, fetched ${localStamp(t, ZONE)}`);
  // …and there the tooltip opens from the keyboard (US-7 AC3).
  await clouds.locator('[data-state]').focus();
  await expect(clouds.getByRole('tooltip')).toBeVisible();
});

test('with Open-Meteo unreachable the list still renders, every badge reads unknown and times stay in UTC (FR-X-4, US-7 AC4)', async ({ page }) => {
  const t = Date.parse(meta.fetchedAt);
  await page.clock.setFixedTime(t);
  await page.route('https://api.open-meteo.com/**', (route) => route.abort('failed'));

  // R212 (FR-LAND-6, D-1135): the 72 h list is the phone's satellites page; a desk's pass page lists the next 24 h.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#pass');
  await withSettings(page, async () => {
    await page.getByLabel('Coordinates · e.g. -38.93, -67.99').fill(NEUQUEN);
  });
  const status = page.getByRole('region', { name: 'Upcoming passes' }).getByRole('status');
  await expect(status).toHaveText(/\d+ visible passes in 72 h/, { timeout: 30_000 });

  const cards = page.locator('article[data-pass-id]');
  const count = await cards.count();
  expect(count).toBeGreaterThan(0);
  const badges = page.locator('article[data-pass-id] [data-state]');
  await expect(badges).toHaveCount(count);
  for (let i = 0; i < count; i++) {
    await expect(badges.nth(i)).toHaveAttribute('data-state', 'unknown');
    await expect(badges.nth(i)).toHaveText('[no forecast]');
    await expect(cards.nth(i)).toContainText(' UTC');
  }
  // The Clouds now row reads unknown too, and the Dark row's times stay in UTC (the Now panel's "as of" did).
  const table = page.getByTestId('conditions');
  await expect(table.locator('[data-row="clouds"] [data-state]')).toHaveText('Weather unknown');
  await expect(table.getByTestId('dark-window')).toContainText(' UTC');
});
