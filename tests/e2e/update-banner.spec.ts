/**
 * R28 (FR-OFF-1, OQ-14): a version waiting, offered and not taken until the
 * button is pressed.
 *
 * R240 (FR-REV-15, D-1329): the waiting worker is the browser's own. The spec
 * lets the built `sw.js` install and take this page, then serves the next
 * request for it as the same bytes plus a comment — the shape a release gives
 * it — and brings the page back into view, which is when the app asks for the
 * file again (FR-UPD-1). If the browser does not route the worker script
 * through the context, the case skips and says so, and the fake
 * `navigator.serviceWorker` of 3.0 below stays as the fallback.
 *
 * The fake replaces `navigator.serviceWorker` before any of our code runs. It
 * is what can still check the one thing a real worker hides from the page: the
 * message the bar posts is `SKIP_WAITING` and nothing else, and the reload
 * waits for the `controllerchange` that follows (D-126).
 *
 * `tests/e2e/pwa.spec.ts` holds the first install and the offline shell.
 *
 * R212 (D-1237, FR-UPD-2): the bar is the shell's, drawn under the header on every page.
 * R220 (FR-UPD-1, FR-UPD-2; US-66 AC1): the bar is on `#live`, `#pass` and `#settings` within 10 s of the tab
 * coming back into view, at 390 × 844 and 1280 × 800, and outside the sky's box.
 */
/// <reference lib="dom" />
import { expect, test, type Page } from '@playwright/test';
import { seedStoredRun } from './liveHelpers';

const APPLIED_KEY = 'fake-sw-applied';

/** What the fake puts on `window`: the release, and whether the app has registered yet. */
interface FakeRelease {
  __fakeSw: { registered: boolean; deploy: () => void };
}

/**
 * A `ServiceWorkerContainer` with nothing waiting at load. It reports a
 * controller, so a worker that installs reads as an update rather than as this
 * page's first install. `deploy()` is the release: from then on the
 * registration's `update()` finds a new worker, which installs and waits — the
 * shape the browser gives a changed `sw.js`. The worker's `postMessage` records
 * what it was sent and then does what a worker that skipped waiting does —
 * takes control, which the browser reports as `controllerchange`. After that
 * the mark in `sessionStorage` survives the reload and no update is found
 * again, which is exactly the shape of a real update having been applied.
 */
async function fakeServiceWorker(page: Page): Promise<void> {
  await page.addInitScript((key: string) => {
    type Listener = (event: Event) => void;
    const on = (map: Map<string, Listener[]>, type: string, listener: Listener): void => {
      map.set(type, [...(map.get(type) ?? []), listener]);
    };
    const fire = (map: Map<string, Listener[]>, type: string): void => {
      for (const listener of map.get(type) ?? []) listener(new Event(type));
    };
    const containerListeners = new Map<string, Listener[]>();
    const registrationListeners = new Map<string, Listener[]>();
    let deployed = false;
    let found = false;
    const registration = {
      waiting: null as unknown,
      installing: null as unknown,
      addEventListener: (type: string, listener: Listener) => {
        on(registrationListeners, type, listener);
      },
      update: () => {
        if (deployed && !found && sessionStorage.getItem(key) === null) {
          found = true;
          const workerListeners = new Map<string, Listener[]>();
          const worker = {
            state: 'installing',
            addEventListener: (type: string, listener: Listener) => {
              on(workerListeners, type, listener);
            },
            postMessage: (message: unknown) => {
              sessionStorage.setItem(key, JSON.stringify(message));
              fire(containerListeners, 'controllerchange');
            },
          };
          registration.installing = worker;
          fire(registrationListeners, 'updatefound');
          setTimeout(() => {
            worker.state = 'installed';
            registration.installing = null;
            registration.waiting = worker;
            fire(workerListeners, 'statechange');
          }, 50);
        }
        return Promise.resolve(registration);
      },
    };
    const fake = { registered: false, deploy: () => (deployed = true) };
    (window as unknown as FakeRelease).__fakeSw = fake;
    const container = {
      controller: {},
      addEventListener: (type: string, listener: Listener) => {
        on(containerListeners, type, listener);
      },
      register: () => {
        fake.registered = true;
        return Promise.resolve(registration);
      },
    };
    Object.defineProperty(navigator, 'serviceWorker', { configurable: true, get: () => container });
  }, APPLIED_KEY);
}

/** The tab goes to the background, `whileAway` runs (the release lands), and the reader comes back to it. */
async function awayAndBack(page: Page, whileAway: () => unknown): Promise<void> {
  const show = (hidden: boolean): Promise<void> =>
    page.evaluate((isHidden) => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => isHidden });
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (isHidden ? 'hidden' : 'visible') });
      document.dispatchEvent(new Event('visibilitychange'));
    }, hidden);
  await show(true);
  await whileAway();
  await show(false);
}

/**
 * D-1329: every request for `sw.js` goes through the context — the browser makes it, not the page — and is
 * answered with the built bytes until `release()`, then with the same bytes plus a comment. `routed()` counts
 * the requests seen, so a browser that fetched the script without routing it is told apart from one that did.
 */
async function serveWorker(page: Page): Promise<{ release: () => void; routed: () => number }> {
  let released = false;
  let seen = 0;
  await page.context().route('**/sw.js', async (route) => {
    seen += 1;
    const response = await route.fetch();
    const body = await response.text();
    await route.fulfill({ response, body: released ? `${body}\n// R240: the next release\n` : body });
  });
  return {
    release: () => {
      released = true;
    },
    routed: () => seen,
  };
}

/** The bar is up, says the release, sits under the header and off the sky's box, and nothing is drawn over it. */
async function expectBarPlaced(page: Page, shot: string): Promise<void> {
  const bar = page.getByTestId('update-banner');
  await expect(bar).toBeVisible({ timeout: 10_000 });
  await expect(bar).toContainText('New version ready · reload');
  const barBox = await bar.boundingBox();
  if (barBox === null) throw new Error('the bar has no box');
  // Under the header: the page's `banner` landmark ends at or above the bar's top.
  const header = await page.getByRole('banner').first().boundingBox();
  if (header !== null) expect(barBox.y).toBeGreaterThanOrEqual(header.y + header.height - 1);
  // FR-REV-15: never over the sky; every visible sky box starts at or below the bar's bottom edge.
  for (const drawing of await page.locator('[data-slot="drawing"]').all()) {
    const box = await drawing.boundingBox();
    if (box === null || box.height === 0) continue;
    expect(box.y, `the bar (${JSON.stringify(barBox)}) is not above the sky's box (${JSON.stringify(box)})`).toBeGreaterThanOrEqual(barBox.y + barBox.height - 0.5);
  }
  // What the reader sees is the bar, not something drawn over it.
  const reload = page.getByRole('button', { name: 'reload', exact: true });
  const hit = await reload.boundingBox();
  if (hit === null) throw new Error('reload has no box');
  const topmost = await page.evaluate(([x, y]) => document.elementFromPoint(x ?? 0, y ?? 0)?.closest('[data-testid="update-banner"]') !== null, [hit.x + hit.width / 2, hit.y + hit.height / 2]);
  expect(topmost).toBe(true);
  await page.screenshot({ path: `test-results/${shot}.png` });
}

/** A page-lifetime mark, then the click: the reload is observed rather than assumed, and the page is the same one. */
async function reloadFromBar(page: Page, route: string): Promise<void> {
  await page.evaluate(() => {
    (window as unknown as { __beforeReload?: boolean }).__beforeReload = true;
  });
  await page.getByRole('button', { name: 'reload', exact: true }).click();
  await expect(page.getByTestId('update-banner')).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => (window as unknown as { __beforeReload?: boolean }).__beforeReload)).toBeUndefined();
  // A desk's `#pass` carries the pass it opened (`#pass=<id>`).
  await expect(page).toHaveURL(new RegExp(`#${route}(=[^#]*)?$`));
}

async function goTo(page: Page, route: string): Promise<void> {
  if (route === 'pass') return;
  await page.evaluate((hash) => {
    location.hash = hash;
  }, route);
}

const SIZES = [
  { name: 'phone', width: 390, height: 844 },
  { name: 'desk', width: 1280, height: 800 },
] as const;
const PAGES = ['live', 'pass', 'settings'] as const;

/** Whether this page is controlled by an activated worker, after the first install. */
const controlled = (page: Page): Promise<boolean> => page.evaluate(() => navigator.serviceWorker.controller !== null);

for (const size of SIZES) {
  for (const route of PAGES) {
    test(`FR-REV-15, US-66 AC1, FR-UPD-2: a real waiting worker is said on #${route} at ${size.name} within 10 s of coming back, under the header and above the sky's box, and reloads on the click`, async ({ page }) => {
      await page.setViewportSize({ width: size.width, height: size.height });
      const worker = await serveWorker(page);
      // Ends on `#pass` with a place and a settled list; the other pages keep the store.
      await seedStoredRun(page, { settled: true });
      // `clientsClaim` is off (D-79): the first worker takes the page only from its next load, and an update
      // is told from a first install by there being a controller.
      await expect.poll(async () => page.evaluate(async () => (await navigator.serviceWorker.ready).active?.state)).toBe('activated');
      test.skip(worker.routed() === 0, "D-1329: this browser fetched sw.js without routing it through the context, so the spec cannot change it; the fake below is the fallback");
      // D-1329: Chromium routes the registration's fetch of sw.js but may make the update check in the browser
      // process, past every route; one unchanged check, before the release, says which this browser does.
      const first = worker.routed();
      await page.evaluate(async () => {
        await (await navigator.serviceWorker.getRegistration())?.update();
      });
      test.skip(
        worker.routed() === first,
        'D-1329: Chromium routed the registration fetch of sw.js but not the update check (made in the browser process, past page, context and browser-level CDP Fetch routes), so the spec cannot serve a changed sw.js; the faked worker below is the fallback',
      );
      if (!(await controlled(page))) await page.reload();
      await expect.poll(() => controlled(page)).toBe(true);
      await goTo(page, route);
      await expect(page.locator('[data-update-bar]')).toBeAttached();
      // Nothing waits until the release: the loads' own checks found the same bytes.
      await expect(page.getByTestId('update-banner')).toHaveCount(0);

      const checked = worker.routed();
      await awayAndBack(page, worker.release);
      await expectBarPlaced(page, `r240-update-bar-${route}-${size.name}`);
      // The bar came from the browser's own check of `sw.js`, and the browser holds a worker waiting.
      expect(worker.routed()).toBeGreaterThan(checked);
      expect(await page.evaluate(async () => (await navigator.serviceWorker.getRegistration())?.waiting?.state)).toBe('installed');

      await reloadFromBar(page, route);
      // The waiting worker is the one in charge now, and nothing waits behind it.
      expect(await page.evaluate(async () => (await navigator.serviceWorker.getRegistration())?.waiting ?? null)).toBeNull();
    });
  }

  // The fallback keeps R220's three pages, since the real case above skips wherever the update check is not routed.
  for (const route of PAGES) {
    test(`FR-REV-15 fallback, FR-OFF-1: with a faked worker on #${route} at ${size.name}, the bar posts SKIP_WAITING only on the click and reloads on the controllerchange`, async ({ page }) => {
      await page.setViewportSize({ width: size.width, height: size.height });
      await fakeServiceWorker(page);
      await seedStoredRun(page, { settled: true });
      await goTo(page, route);
      await expect(page.locator('[data-update-bar]')).toBeAttached();
      await expect(page.getByTestId('update-banner')).toHaveCount(0);

      await page.waitForFunction(() => (window as unknown as FakeRelease).__fakeSw.registered);
      await awayAndBack(page, () => page.evaluate(() => (window as unknown as FakeRelease).__fakeSw.deploy()));
      await expectBarPlaced(page, `r240-update-bar-fake-${route}-${size.name}`);
      // Offered, not taken: nothing was posted to the waiting worker by rendering it.
      expect(await page.evaluate((key) => sessionStorage.getItem(key), APPLIED_KEY)).toBeNull();

      await reloadFromBar(page, route);
      expect(await page.evaluate((key) => sessionStorage.getItem(key), APPLIED_KEY)).toBe(JSON.stringify({ type: 'SKIP_WAITING' }));
    });
  }
}
