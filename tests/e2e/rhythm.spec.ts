/**
 * R134 (FR-FLOW-10, F9; D-851): three gaps. At 390 × 844, in both languages, the vertical gap between consecutive
 * marked blocks (`data-rhythm="row" | "group" | "section"`) on the home, the live page, the pass
 * detail and the settings page is the lower block's token — `--space-1`, `--space-3` or `--space-5`, read off the
 * page — to a pixel, and no row gap is larger than a group gap, nor a group gap than a section gap.
 *
 * "Consecutive" is in document order among the blocks that share their nearest marked ancestor (or have none), so
 * the home's readings count across its two columns and a sky view's slots among themselves. A block the page has
 * not drawn (no box) is not one.
 *
 * R139 (FR-FLOW-10 as amended, D-885): the live page and the pass detail are measured in both views a phone opens
 * them on, the window (a fresh profile) and the dome (a saved `chartView`), and no gap is a known exception: the
 * dome's empty `picker` slot takes no gap, so its drawing and its hint stand one row apart.
 *
 * R165 (FR-CLEAN-8, D-1000): the pass detail (and until R222 the stars page) is the sky with a sheet on the phone, upright and
 * turned, so their rows are measured with the sheet open and with it closed at 390 × 844 and at 844 × 390. With the
 * sheet closed what stands over the sky may carry no mark at all; whatever is marked and drawn keeps the gaps.
 *
 *   npx playwright test rhythm --project=chromium
 */
import { expect, test, type Locator, type Page } from '@playwright/test';
import { openDeskPage } from './deskPages';
import { caseName, FLOW_CASES, LOCALES, openFlowPage, PHONE, SHEET_CASES, TURNED, type Locale, type SheetState } from './flowPages';
import { enterScrubbing, NINE_DAYS_ON, seedStoredRun, stubNetwork } from './liveHelpers';

type Rhythm = 'row' | 'group' | 'section';
const TOKEN: Record<Rhythm, string> = { row: '--space-1', group: '--space-3', section: '--space-5' };
/** R225 (FR-DS-12, D-1304): the settings page's groups are `--gap-group` apart, FR-DS-12's gap, at every width. */
const SETTINGS_TOKEN: Record<Rhythm, string> = { ...TOKEN, group: '--gap-group' };

interface Gap {
  above: string;
  below: string;
  rhythm: Rhythm;
  gap: number;
}

/** The tokens' values in px, and every gap between consecutive marked blocks under `root`. */
async function measure(root: Locator, tokenNames: Record<Rhythm, string>): Promise<{ tokens: Record<Rhythm, number>; gaps: Gap[] }> {
  return root.evaluate((el, tokenNames) => {
    const probe = document.createElement('div');
    document.body.append(probe);
    const tokens = Object.fromEntries(
      Object.entries(tokenNames).map(([rhythm, token]) => {
        probe.style.height = `var(${token})`;
        return [rhythm, probe.getBoundingClientRect().height];
      }),
    ) as Record<'row' | 'group' | 'section', number>;
    probe.remove();
    const label = (b: Element): string => b.getAttribute('data-slot') ?? b.getAttribute('data-testid') ?? b.getAttribute('data-reading') ?? b.tagName.toLowerCase();
    const drawn = (b: Element): boolean => {
      const r = b.getBoundingClientRect();
      return r.height > 0 && b.checkVisibility();
    };
    const blocks = Array.from(el.querySelectorAll('[data-rhythm]')).filter(drawn);
    const scopes = new Map<Element | null, Element[]>();
    for (const b of blocks) {
      // R239 (FR-REV-3): a sheet's group (`data-group`) is a scope of its own; the gaps between groups are FR-REV-3's case below.
      const scope = b.parentElement?.closest('[data-rhythm], [data-group]') ?? null;
      scopes.set(scope, [...(scopes.get(scope) ?? []), b]);
    }
    const gaps: { above: string; below: string; rhythm: 'row' | 'group' | 'section'; gap: number }[] = [];
    for (const list of scopes.values()) {
      for (let i = 1; i < list.length; i++) {
        const above = list[i - 1];
        const below = list[i];
        if (!above || !below) continue;
        gaps.push({
          above: label(above),
          below: label(below),
          rhythm: below.getAttribute('data-rhythm') as 'row' | 'group' | 'section',
          gap: below.getBoundingClientRect().top - above.getBoundingClientRect().bottom,
        });
      }
    }
    return { tokens, gaps };
  }, tokenNames);
}

/** The gaps under `root` are the three tokens, and row ≤ group ≤ section as measured; `some` asks for at least one gap. */
async function threeGaps(root: Locator, some: boolean, tokenNames: Record<Rhythm, string> = TOKEN): Promise<void> {
  const { tokens, gaps } = await measure(root, tokenNames);
  if (some) expect(gaps.length, 'marked blocks on the page').toBeGreaterThan(0);
  const wrong = gaps.filter(({ rhythm, gap }) => Math.abs(gap - tokens[rhythm]) > 1).map(({ above, below, rhythm, gap }) => `${above} → ${below}: ${gap.toFixed(1)} px, ${rhythm} is ${String(tokens[rhythm])} px`);
  expect(wrong).toEqual([]);
  // row ≤ group ≤ section, as measured.
  const widest = (r: Rhythm): number => Math.max(-Infinity, ...gaps.filter((g) => g.rhythm === r).map((g) => g.gap));
  const narrowest = (r: Rhythm): number => Math.min(Infinity, ...gaps.filter((g) => g.rhythm === r).map((g) => g.gap));
  expect(widest('row')).toBeLessThanOrEqual(narrowest('group') + 1);
  expect(widest('row')).toBeLessThanOrEqual(narrowest('section') + 1);
  expect(widest('group')).toBeLessThanOrEqual(narrowest('section') + 1);
}

for (const locale of LOCALES) {
  test.describe(`FR-FLOW-10 at 390 × 844, ${locale}`, () => {
    test.use({ viewport: PHONE });

    for (const flow of FLOW_CASES) {
      test(`the ${caseName(flow)} page keeps three gaps`, async ({ page }) => {
        await threeGaps(await openFlowPage(page, flow.page, locale, flow.view), true, flow.page === 'settings' ? SETTINGS_TOKEN : TOKEN);
      });
    }
  });
}

/** R165 (FR-CLEAN-8): the two sheets, open and closed, upright and turned (the open sheet upright is the case above). */
const SHEET_RUNS: readonly { viewport: typeof PHONE; sheet: SheetState }[] = [
  { viewport: PHONE, sheet: 'closed' },
  { viewport: TURNED, sheet: 'open' },
  { viewport: TURNED, sheet: 'closed' },
];

for (const locale of LOCALES) {
  for (const { viewport, sheet } of SHEET_RUNS) {
    test.describe(`FR-CLEAN-8 at ${String(viewport.width)} × ${String(viewport.height)}, the sheet ${sheet}, ${locale}`, () => {
      test.use({ viewport });

      for (const flow of SHEET_CASES) {
        test(`the ${caseName(flow)} page keeps three gaps`, async ({ page }) => {
          await threeGaps(await openFlowPage(page, flow.page, locale, flow.view, sheet), sheet === 'open');
        });
      }
    });
  }
}

/**
 * R166 (FR-CLEAN-15, V211-10): the settings page breathes on a desk. At 1280 × 800 in both languages the three
 * sections stand `--space-5` apart, each heading's rule `--space-2` above its first row, the rows inside a section
 * `--space-3` apart, and the footer's rule at least `--space-5` under the last section once the page is read to its
 * end. The phone's case above is unchanged (FR-SET-2's fit).
 * R225 (FR-DS-12, D-1304): the sections are `--gap-group` apart, and the browser's rows are FR-DS-12's case below.
 */
for (const locale of LOCALES) {
  test.describe(`FR-CLEAN-15 at 1280 × 800, ${locale}`, () => {
    test.use({ viewport: { width: 1280, height: 800 } });

    test('the settings page: sections --gap-group apart, the heading --space-2 over its first row, rows --space-3 apart', async ({ page }) => {
      await openFlowPage(page, 'settings', locale);
      const main = page.locator('#root > main');
      await main.evaluate((el) => {
        el.scrollTop = el.scrollHeight;
      });
      const measured = await main.evaluate((el) => {
        const probe = document.createElement('div');
        document.body.append(probe);
        const px = (token: string): number => {
          probe.style.height = `var(${token})`;
          return probe.getBoundingClientRect().height;
        };
        const tokens = { s2: px('--space-2'), s3: px('--space-3'), s5: px('--space-5'), group: px('--gap-group') };
        probe.remove();
        const drawn = (b: Element): boolean => b.getBoundingClientRect().height > 0 && b.checkVisibility();
        const gapsOf = (list: Element[]): number[] => list.slice(1).map((b, i) => b.getBoundingClientRect().top - (list[i] as Element).getBoundingClientRect().bottom);
        const groups = Array.from(el.querySelectorAll('[data-rhythm="group"]')).filter(drawn);
        const sections = Array.from(el.querySelectorAll('section')).filter(drawn);
        const headings: number[] = [];
        const rows: number[] = [];
        for (const section of sections) {
          const children = Array.from(section.children).filter(drawn);
          const [heading, ...rest] = children;
          if (!heading || heading.tagName !== 'H2' || !rest[0]) continue;
          headings.push(rest[0].getBoundingClientRect().top - heading.getBoundingClientRect().bottom);
          rows.push(...gapsOf(rest));
        }
        const last = groups.at(-1)?.getBoundingClientRect().bottom ?? NaN;
        // D-1023: the foot is the app's footer, its one row on a desk; measured to its rule, its first drawn line.
        const rule = document.querySelector('#root > footer > hr')?.getBoundingClientRect().top ?? NaN;
        return { tokens, sectionGaps: gapsOf(groups), headings, rows, foot: rule - last, scrolls: document.documentElement.scrollHeight - document.documentElement.clientHeight };
      });
      const { tokens } = measured;
      expect(measured.sectionGaps).toHaveLength(2);
      for (const gap of measured.sectionGaps) expect(Math.abs(gap - tokens.group), `a section gap of ${String(gap)} px`).toBeLessThanOrEqual(1);
      expect(measured.headings).toHaveLength(3);
      for (const gap of measured.headings) expect(Math.abs(gap - tokens.s2), `a heading gap of ${String(gap)} px`).toBeLessThanOrEqual(1);
      // R231 (V301-21): the place group is one form, its rows `--gap-row` apart (FR-DS-12, measured in the one place form's case below).
      expect(measured.rows.length).toBeGreaterThanOrEqual(3);
      for (const gap of measured.rows) expect(Math.abs(gap - tokens.s3), `a row gap of ${String(gap)} px`).toBeLessThanOrEqual(1);
      expect(measured.foot).toBeGreaterThanOrEqual(tokens.s5 - 1);
      // The page itself does not scroll: the pane does, where a short window asks it to.
      expect(measured.scrolls).toBeLessThanOrEqual(0);
    });

    test('the column is 60 cells inside the shell’s row: a saved place’s remove sits by its name', async ({ page }) => {
      await openFlowPage(page, 'settings', locale);
      const measured = await page.evaluate(() => {
        const probe = document.createElement('div');
        probe.style.width = 'calc(60 * var(--cell))';
        document.body.append(probe);
        const column = probe.getBoundingClientRect().width;
        probe.remove();
        const main = document.querySelector('#root > main');
        if (!main) throw new Error('no main');
        const left = main.getBoundingClientRect().left + parseFloat(getComputedStyle(main).paddingLeft);
        // D-1023: the footer is the shell's row now, D-120's one row across it like the home's, so only `main`'s blocks keep the column.
        const blocks = Array.from(main.querySelectorAll('[data-rhythm="group"]')).filter((b) => b.getBoundingClientRect().height > 0);
        return { column, left, rights: blocks.map((b) => b.getBoundingClientRect().right) };
      });
      expect(measured.rights.length).toBeGreaterThanOrEqual(3);
      for (const right of measured.rights) expect(right, 'a block runs past the 60-cell column').toBeLessThanOrEqual(measured.left + measured.column + 1);
    });

    test('the place field’s focus ring clears its label and its help line', async ({ page }) => {
      await openFlowPage(page, 'settings', locale);
      const input = page.locator('#root > main input').first();
      await input.focus();
      // The field's rows (its box, the help line once a place is picked) stand its row gap apart. R231 (V301-21): its
      // label is the place row's, in the label column beside it.
      const clear = await input.evaluate((el) => {
        const style = getComputedStyle(el);
        // R209 (D-1226): the input stands in its box, which is the field's row.
        const box = el.parentElement;
        const field = box?.parentElement;
        if (!field) throw new Error('the input has no field');
        // The label's words, not its column: the column runs to the control.
        const label = el.closest('[data-setting-row]')?.firstElementChild;
        const words = document.createRange();
        if (label) words.selectNodeContents(label);
        return {
          ring: parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset),
          gap: parseFloat(getComputedStyle(field).rowGap),
          beside: el.getBoundingClientRect().left - (label ? words.getBoundingClientRect().right : Infinity),
        };
      });
      expect(clear.ring).toBeGreaterThan(0);
      expect(clear.beside, 'the ring lies over the label').toBeGreaterThanOrEqual(clear.ring);
      expect(clear.gap, 'the ring lies over the help line').toBeGreaterThanOrEqual(clear.ring);
    });
  });
}

/**
 * R225 (FR-DS-12, US-65 AC8; D-1304): one rhythm. In a column — the settings page's `main`, a wide page's rail, a
 * phone's sheet — every group's first box stands at the column's left edge, and every run of rows (the `SettingRow`s
 * of one parent, the layer toggles) has equal heights and `--gap-row` between rows, to the pixel; a `SettingRow`'s
 * control stands `--label-col` right of its label, so the labels are one column.
 *
 * R228 (FR-DS-12 as amended, V301-16; D-1330): a group or a control that starts with an option is measured by the
 * option's first word, not its box: an option that is on hangs its block `--control-pad` into the gutter.
 */
interface OneRhythm {
  problems: string[];
  rows: number;
}

async function oneRhythm(page: Page, column: { selector: string; up: number }, groups: string): Promise<OneRhythm> {
  return page.evaluate(
    ({ selector, up, groups }) => {
      const probe = document.createElement('div');
      document.body.append(probe);
      probe.style.height = 'var(--gap-row)';
      probe.style.width = 'var(--label-col)';
      const gapRow = probe.getBoundingClientRect().height;
      const labelCol = probe.getBoundingClientRect().width;
      probe.remove();
      let col = document.querySelector(selector);
      for (let i = 0; i < up; i++) col = col?.parentElement ?? null;
      if (!col) throw new Error(`no column at ${selector}`);
      const drawn = (b: Element): boolean => b.getBoundingClientRect().height > 0 && b.checkVisibility();
      const name = (b: Element): string => b.getAttribute('data-slot') ?? b.getAttribute('data-testid') ?? b.firstElementChild?.getAttribute('data-testid') ?? b.tagName.toLowerCase();
      const left = col.getBoundingClientRect().left + parseFloat(getComputedStyle(col).paddingLeft);
      // FR-DS-12 as amended: where a box starts with an option, its x is the option's first word.
      const OPTION = 'button[aria-pressed], button[aria-checked]';
      const startX = (el: Element): number => {
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.textContent?.trim() && n.parentElement?.checkVisibility() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP) });
        const text = walker.nextNode();
        if (!text?.parentElement?.closest(OPTION) || !el.contains(text.parentElement.closest(OPTION))) return el.getBoundingClientRect().left;
        const range = document.createRange();
        range.selectNodeContents(text);
        return range.getBoundingClientRect().left;
      };
      const problems: string[] = [];
      for (const group of Array.from(col.querySelectorAll(groups)).filter(drawn)) {
        // A slot drawn as `display: contents` (the chart's view control) has no box: its children are the group's.
        const boxes = (el: Element): Element[] => Array.from(el.children).flatMap((c) => (getComputedStyle(c).display === 'contents' ? boxes(c) : [c]));
        const first = boxes(group).find(drawn);
        const x = startX(first ?? group);
        if (Math.abs(x - left) > 1) problems.push(`${name(group)} starts at ${x.toFixed(1)} px, the column at ${left.toFixed(1)} px`);
      }
      const runs = new Map<Element, Element[]>();
      for (const row of Array.from(col.querySelectorAll('[data-setting-row], [data-testid="stars-layers"] > *')).filter(drawn)) {
        const parent = row.parentElement;
        if (parent) runs.set(parent, [...(runs.get(parent) ?? []), row]);
      }
      let rows = 0;
      for (const run of runs.values()) {
        rows += run.length;
        const boxes = run.map((r) => r.getBoundingClientRect());
        const heights = boxes.map((b) => b.height);
        if (Math.max(...heights) - Math.min(...heights) > 1) problems.push(`${name(run[0] as Element)}'s rows are ${heights.map((h) => h.toFixed(1)).join(', ')} px tall`);
        for (let i = 1; i < boxes.length; i++) {
          const gap = (boxes[i] as DOMRect).top - (boxes[i - 1] as DOMRect).bottom;
          if (Math.abs(gap - gapRow) > 1) problems.push(`${name(run[i] as Element)}: a row gap of ${gap.toFixed(1)} px, --gap-row is ${String(gapRow)} px`);
        }
        for (const row of run.filter((r) => r.hasAttribute('data-setting-row'))) {
          const [label, control] = Array.from(row.children).map((c) => c.getBoundingClientRect().left);
          if (label === undefined || control === undefined) continue;
          if (Math.abs(control - label - labelCol) > 1) problems.push(`${name(row)}: the control stands ${(control - label).toFixed(1)} px right of its label, --label-col is ${String(labelCol)} px`);
          if (Math.abs(label - left) > 1) problems.push(`${name(row)}: the label starts at ${label.toFixed(1)} px, the column at ${left.toFixed(1)} px`);
          const controlBox = row.children[1];
          if (controlBox && Math.abs(startX(controlBox) - control) > 1) problems.push(`${name(row)}: the control's first word starts at ${startX(controlBox).toFixed(1)} px, its column at ${control.toFixed(1)} px`);
        }
      }
      return { problems, rows };
    },
    { ...column, groups },
  );
}

const RHYTHM_SIZES = [
  { width: 1280, height: 800 },
  { width: 390, height: 844 },
] as const;

for (const size of RHYTHM_SIZES) {
  const wide = size.width >= 964;
  for (const locale of LOCALES) {
    test.describe(`FR-DS-12 at ${String(size.width)} × ${String(size.height)}, ${locale}`, () => {
      test.use({ viewport: size });

      test('FR-DS-12, US-65 AC8: the settings page’s browser group is rows of one height, --gap-row apart, the labels in one column', async ({ page }) => {
        await openFlowPage(page, 'settings', locale);
        const measured = await oneRhythm(page, { selector: '#root > main', up: 0 }, '[data-rhythm="group"]');
        expect(measured.problems).toEqual([]);
        expect(await page.locator('[data-testid="settings-browser"] [data-setting-row]').count()).toBeGreaterThanOrEqual(2);
      });

      for (const which of ['live', 'pass'] as const) {
        test(`FR-DS-12: the ${which} rail’s groups start at its left edge and their rows keep one rhythm`, async ({ page }) => {
          test.skip(wide && locale === 'es', 'the desk pages open in English (deskPages.ts)');
          if (wide) await openDeskPage(page, which);
          else await openFlowPage(page, which === 'live' ? 'live' : 'detail', locale, 'window');
          const column = wide ? { selector: `[data-testid="${which}-layout"] [data-slot="view"]`, up: 1 } : { selector: '[data-testid="sheet-body"]', up: 0 };
          const measured = await oneRhythm(page, column, wide ? ':scope > [data-slot]' : ':scope > *');
          expect(measured.problems).toEqual([]);
          if (which === 'live') expect(measured.rows, 'the layer toggles at least').toBeGreaterThanOrEqual(2);
        });
      }
    });
  }
}

/**
 * R228 (FR-DS-12 as amended, V301-16; D-1330): an option alone on its row has its word at the row's start, on or off —
 * `seguir el teléfono` and `Ocultos` in the phone's sheet — and in the settings page's browser group the first words of
 * the two rows (`English` off, `Oscuro` on) share an x to the pixel.
 */
async function wordAt(locator: Locator): Promise<{ word: number; row: number; text: string }> {
  return locator.evaluate((button) => {
    const walker = document.createTreeWalker(button, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.textContent?.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP) });
    const text = walker.nextNode();
    if (!text) throw new Error('the option has no words');
    const range = document.createRange();
    range.selectNodeContents(text);
    const parent = button.parentElement;
    if (!parent) throw new Error('the option has no row');
    return { word: range.getBoundingClientRect().left, row: parent.getBoundingClientRect().left + parseFloat(getComputedStyle(parent).paddingLeft), text: text.textContent ?? '' };
  });
}

test.describe('FR-DS-12 as amended at 390 × 844, es', () => {
  test.use({ viewport: PHONE, hasTouch: true });

  test('FR-DS-12: seguir el teléfono and Ocultos, alone on their rows, have their word at the row’s start, off and on', async ({ page }) => {
    await openFlowPage(page, 'live', 'es', 'window');
    const body = page.getByTestId('sheet-body');
    for (const id of ['follow-toggle', 'live-hidden-toggle']) {
      const toggle = body.getByTestId(id);
      await toggle.scrollIntoViewIfNeeded();
      for (const state of ['off', 'on'] as const) {
        if (state === 'on') {
          // A press of follow asks for the sensor; the state the word is measured in is what the press leaves.
          await toggle.click();
        }
        const at = await wordAt(toggle);
        expect(Math.abs(at.word - at.row), `${at.text} (${state}) starts ${(at.word - at.row).toFixed(1)} px from its row`).toBeLessThanOrEqual(1);
      }
    }
  });

  test('FR-DS-12: the settings browser group’s first words, English off and Oscuro on, share an x', async ({ page }) => {
    await openFlowPage(page, 'settings', 'es');
    const rows = page.locator('[data-testid="settings-browser"] [data-setting-row]');
    const english = rows.getByRole('radio', { name: 'English', exact: true }).or(rows.getByRole('button', { name: 'English', exact: true })).first();
    const dark = rows.getByRole('radio', { name: 'Oscuro', exact: true }).or(rows.getByRole('button', { name: 'Oscuro', exact: true })).first();
    const on = (l: Locator): Promise<boolean> => l.evaluate((b) => (b.getAttribute('aria-checked') ?? b.getAttribute('aria-pressed')) === 'true');
    expect(await on(english), 'English is off in Spanish').toBe(false);
    expect(await on(dark), 'Oscuro is on, the default theme').toBe(true);
    const [a, b] = [await wordAt(english), await wordAt(dark)];
    expect(Math.abs(a.word - b.word), `English at ${a.word.toFixed(1)} px, Oscuro at ${b.word.toFixed(1)} px`).toBeLessThanOrEqual(0.5);
    expect(Math.abs(a.word - a.row)).toBeLessThanOrEqual(1);
  });
});

/**
 * R231 (FR-OPEN-5, FR-LAND-4 as amended, V301-21; FR-REV-3, FR-REV-19; D-1373): one place form. In the place dialog at
 * 390 × 844 and 1280 × 800 every row of the form starts at the group's left edge — the place row's label, `Use my
 * location`'s drawn box, the coordinate field's box, `continue`'s drawn box and the note — and `continue`'s hit box is
 * within a cell of its drawn box's width. The device's progress and failure lines stand `--gap-row` under its drawn box,
 * in the dialog and on the settings page alike. On the settings page with the example (no stored place) no saved-places
 * slot is drawn and the place and browser groups are `--gap-group` apart.
 */
const FORM_SIZES = [PHONE, { width: 1280, height: 800 }] as const;
const EXAMPLE_ZONE = 'America/Argentina/Buenos_Aires';

/** The example as the observer (no stored place), and a device location that never answers until the test refuses it. */
async function openExample(page: Page, locale: Locale): Promise<void> {
  await page.addInitScript((lang) => {
    sessionStorage.setItem('wiys:followAsked:v1', '1');
    if (localStorage.getItem('wiys:prefs:v1') === null) localStorage.setItem('wiys:prefs:v1', JSON.stringify({ locale: lang }));
    // The press waits; the test refuses it (`__geoRefuse`) once the progress line is measured.
    const w = window as unknown as { __geoRefuse?: () => void };
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: {
        getCurrentPosition: (_ok: unknown, fail: (e: { code: number; message: string }) => void) => {
          w.__geoRefuse = () => {
            fail({ code: 1, message: 'denied' });
          };
        },
      },
    });
  }, locale);
  await page.clock.setFixedTime(NINE_DAYS_ON);
  await stubNetwork(page);
  await page.route('**/e', (route) => route.fulfill({ status: 204 }));
}

async function openPlaceDialog(page: Page, locale: Locale): Promise<Locator> {
  await openExample(page, locale);
  await page.goto('/');
  await expect(page.getByRole('main')).toBeVisible({ timeout: 60_000 });
  // A desk's `change` is the header's; a phone's is the satellites list's head.
  if ((page.viewportSize()?.width ?? 0) < 964) {
    await page.evaluate(() => {
      location.hash = '#pass';
    });
  }
  await page.getByTestId('place-change').first().click({ timeout: 60_000 });
  const dialog = page.getByTestId('place-dialog');
  await expect(dialog).toBeVisible();
  return dialog;
}

/** The gap from the device button's drawn box to the line under it, and `--gap-row` in px. */
async function lineGap(scope: Locator, role: 'status' | 'alert'): Promise<{ gap: number; gapRow: number; overrun: number }> {
  const actions = scope.getByTestId('location-actions');
  await expect(actions.getByRole(role).filter({ hasText: /\S/ })).toBeVisible();
  return actions.evaluate((el, which) => {
    const probe = document.createElement('div');
    probe.style.height = 'var(--gap-row)';
    document.body.append(probe);
    const gapRow = probe.getBoundingClientRect().height;
    probe.remove();
    const drawn = el.querySelector('button > span');
    const line = Array.from(el.querySelectorAll(`[role="${which}"]`)).find((s) => s.textContent?.trim());
    // The column the form sits in: the dialog's frame, or the settings page's main column.
    const column = el.closest('[data-testid="place-dialog"], main');
    if (!drawn || !line || !column) throw new Error('no drawn box, no line or no column');
    // The line wraps in the column: neither it nor the actions row passes the column's right edge or the viewport's.
    const right = Math.min(column.getBoundingClientRect().right, document.documentElement.clientWidth);
    const overrun = Math.max(el.getBoundingClientRect().right, line.getBoundingClientRect().right) - right;
    return { gap: line.getBoundingClientRect().top - drawn.getBoundingClientRect().bottom, gapRow, overrun };
  }, role);
}

async function deviceLines(page: Page, scope: Locator): Promise<void> {
  const device = scope.getByRole('button', { name: /Use my location|Usar mi ubicación/ });
  await device.click();
  const progress = await lineGap(scope, 'status');
  expect(Math.abs(progress.gap - progress.gapRow), `the progress line stands ${progress.gap.toFixed(1)} px under the drawn box`).toBeLessThanOrEqual(1);
  await page.evaluate(() => {
    (window as unknown as { __geoRefuse?: () => void }).__geoRefuse?.();
  });
  const failure = await lineGap(scope, 'alert');
  expect(Math.abs(failure.gap - failure.gapRow), `the failure line stands ${failure.gap.toFixed(1)} px under the drawn box`).toBeLessThanOrEqual(1);
  expect(failure.overrun, `the failure line runs ${failure.overrun.toFixed(1)} px past the column`).toBeLessThanOrEqual(1);
}

/** The search's progress line under the place input's drawn box: the geocoder never answers, so it stays on «Searching». */
async function searchLine(page: Page, scope: Locator): Promise<void> {
  await page.route('https://geocoding-api.open-meteo.com/**', () => undefined);
  await scope.getByRole('combobox').fill('Bue');
  const status = scope.getByTestId('place-search-status');
  await expect(status).toHaveText(/\S/, { timeout: 10_000 });
  const measured = await status.evaluate((line) => {
    const probe = document.createElement('div');
    probe.style.height = 'var(--gap-row)';
    document.body.append(probe);
    const gapRow = probe.getBoundingClientRect().height;
    probe.remove();
    const frame = line.closest('[data-setting-row]')?.querySelector('input + span');
    return { gap: line.getBoundingClientRect().top - (frame?.getBoundingClientRect().bottom ?? NaN), gapRow };
  });
  expect(Math.abs(measured.gap - measured.gapRow), `the search line stands ${measured.gap.toFixed(1)} px under the input's box`).toBeLessThanOrEqual(1);
}

for (const size of FORM_SIZES) {
  for (const locale of LOCALES) {
    test.describe(`R231 the one place form at ${String(size.width)} × ${String(size.height)}, ${locale}`, () => {
      test.use({ viewport: size, timezoneId: EXAMPLE_ZONE, serviceWorkers: 'block' });

      test('FR-OPEN-5 as amended, FR-DS-12, FR-REV-19: the dialog’s rows start at the group’s edge, and continue is its own width', async ({ page }) => {
        const dialog = await openPlaceDialog(page, locale);
        await dialog.getByTestId('coords-disclosure').click();
        const measured = await dialog.getByTestId('location-form').evaluate((form) => {
          const probe = document.createElement('div');
          probe.style.width = 'var(--cell)';
          document.body.append(probe);
          const cell = probe.getBoundingClientRect().width;
          probe.remove();
          const left = form.getBoundingClientRect().left;
          const at = (el: Element | null | undefined): number => el?.getBoundingClientRect().left ?? NaN;
          const go = form.querySelector('[data-testid="place-dialog-continue"]');
          const lefts = {
            placeLabel: at(form.querySelector('[data-setting-row] > span')),
            device: at(form.querySelector('[data-testid="location-actions"] button > span')),
            coords: at(form.querySelector('[data-testid="location-coords"] input + span')),
            continue: at(go?.querySelector('span')),
            note: at(form.lastElementChild),
          };
          return { left, cell, lefts, hit: go?.getBoundingClientRect().width ?? NaN, drawn: go?.querySelector('span')?.getBoundingClientRect().width ?? NaN };
        });
        const off = Object.entries(measured.lefts)
          .filter(([, x]) => !(Math.abs(x - measured.left) <= 1))
          .map(([name, x]) => `${name} at ${x.toFixed(1)} px, the group at ${measured.left.toFixed(1)} px`);
        expect(off).toEqual([]);
        expect(measured.hit - measured.drawn, `continue’s hit box is ${measured.hit.toFixed(1)} px around a ${measured.drawn.toFixed(1)} px box`).toBeLessThanOrEqual(measured.cell + 1);
      });

      test('FR-LAND-4: a dialog taller than the window, eight saved places and the coordinates open, scrolls its last row into view', async ({ page }) => {
        await page.setViewportSize({ width: size.width, height: size.width >= 964 ? 720 : 667 });
        const places = Array.from({ length: 8 }, (_, i) => {
          const observer = { lat: -30 - i, lon: -60 - i, altM: 0, label: `${String(-30 - i)}.00, ${String(-60 - i)}.00`, source: 'coords', timeZone: EXAMPLE_ZONE };
          return { cellKey: `${String(-30 - i)},${String(-60 - i)}`, observer, addedAt: NINE_DAYS_ON - 1_000 * (i + 1), lastUsedAt: NINE_DAYS_ON - 1_000 * (i + 1) };
        });
        await page.addInitScript(
          ([lang, saved]) => {
            localStorage.setItem('wiys:prefs:v1', JSON.stringify({ locale: lang, favourites: saved }));
          },
          [locale, places] as const,
        );
        const dialog = await openPlaceDialog(page, locale);
        await dialog.getByTestId('coords-disclosure').click();
        await expect(dialog.getByTestId('favourites')).toBeVisible();
        const reach = await dialog.evaluate((frame) => {
          const last = frame.querySelector('[data-testid="favourites"]')?.lastElementChild;
          if (!last) throw new Error('no saved-place rows');
          last.scrollIntoView({ block: 'end' });
          return { bottom: last.getBoundingClientRect().bottom, view: window.innerHeight, tall: frame.scrollHeight > window.innerHeight };
        });
        expect(reach.tall, 'the dialog is taller than the window').toBe(true);
        expect(reach.bottom, `the last saved place ends at ${reach.bottom.toFixed(1)} px in a ${String(reach.view)} px window`).toBeLessThanOrEqual(reach.view + 1);
      });

      test('FR-REV-19: in the dialog the device’s progress and failure lines and the search’s stand --gap-row under the drawn box', async ({ page }) => {
        const dialog = await openPlaceDialog(page, locale);
        await deviceLines(page, dialog);
        await searchLine(page, dialog);
      });

      test('FR-REV-3, FR-REV-19: settings with the example — no saved-places slot, the groups --gap-group apart, the lines --gap-row under the box', async ({ page }) => {
        await openExample(page, locale);
        await page.goto('/#settings');
        const main = page.locator('#root > main');
        await expect(page.getByTestId('settings-browser')).toBeVisible({ timeout: 60_000 });
        await expect(page.getByTestId('favourites')).toHaveCount(0);
        const measured = await main.evaluate((el) => {
          const probe = document.createElement('div');
          probe.style.height = 'var(--gap-group)';
          document.body.append(probe);
          const group = probe.getBoundingClientRect().height;
          probe.remove();
          const boxes = Array.from(el.querySelectorAll('[data-rhythm="group"]')).map((g) => g.getBoundingClientRect());
          return { group, count: boxes.length, gaps: boxes.slice(1).map((b, i) => b.top - (boxes[i] as DOMRect).bottom) };
        });
        expect(measured.count, 'the place and browser groups, no empty slot between').toBe(2);
        for (const gap of measured.gaps) expect(Math.abs(gap - measured.group), `a group gap of ${gap.toFixed(1)} px`).toBeLessThanOrEqual(1);
        await deviceLines(page, main);
        await searchLine(page, main);
      });

      test('FR-REV-3: settings with a place — every pair of groups --gap-group apart, saved places drawn or not', async ({ page }) => {
        await openFlowPage(page, 'settings', locale);
        const main = page.locator('#root > main');
        const group = await cssPx(page, 'var(--gap-group)');
        const boxes = await main.locator('[data-rhythm="group"]').evaluateAll((els) => els.filter((g) => g.getBoundingClientRect().height > 0).map((g) => ({ name: g.getAttribute('data-testid') ?? '', top: g.getBoundingClientRect().top, bottom: g.getBoundingClientRect().bottom })));
        expect(boxes.length, 'the place and browser groups at least').toBeGreaterThanOrEqual(2);
        for (let i = 1; i < boxes.length; i++) {
          const gap = (boxes[i]?.top ?? 0) - (boxes[i - 1]?.bottom ?? 0);
          expect(Math.abs(gap - group), `${boxes[i - 1]?.name ?? ''} → ${boxes[i]?.name ?? ''}: ${gap.toFixed(1)} px`).toBeLessThanOrEqual(1);
        }
      });
    });
  }
}

/**
 * R239 (FR-REV-3, V301-9; D-1365): one rhythm, measured where it broke. A group's extent is what it draws — its words'
 * line boxes, its rules and drawings, a control's drawn box (`ring-box`), never a hit box (FR-DS-12: the hit area
 * aside) — and two consecutive groups are `--gap-group` apart, extent to extent: the compact sheet's groups at
 * 390 × 844, and every pair of the wide live rail at 1280 × 800 and 1024 × 768, with nothing up and with a pass up.
 * Each row of `Up now` and of `Up from` has its first drawn box (the swatch) at the column's edge, and on wide a row
 * of the pass list is `--control-h` tall.
 */
interface Extent {
  name: string;
  top: number;
  bottom: number;
}

async function extents(column: Locator, groups: string): Promise<{ group: number; extents: Extent[] }> {
  return column.evaluate((col, groups) => {
    const probe = document.createElement('div');
    probe.style.height = 'var(--gap-group)';
    document.body.append(probe);
    const group = probe.getBoundingClientRect().height;
    probe.remove();
    const shown = (el: Element): boolean => el.checkVisibility({ visibilityProperty: true });
    const leaves = (el: Element, out: DOMRect[]): DOMRect[] => {
      if (!shown(el)) return out;
      const r = el.getBoundingClientRect();
      if (r.width <= 1 || r.height === 0) return out;
      if (el.classList.contains('ring-host')) {
        const box = el.querySelector(':scope > .ring-box');
        if (box && shown(box)) out.push(box.getBoundingClientRect());
        return out;
      }
      if (el.matches('svg, hr, img, canvas, pre, input')) {
        out.push(r);
        return out;
      }
      if (Array.from(el.childNodes).some((n) => n.nodeType === Node.TEXT_NODE && (n.textContent ?? '').trim() !== '')) out.push(r);
      for (const child of Array.from(el.children)) leaves(child, out);
      return out;
    };
    const found: { name: string; top: number; bottom: number }[] = [];
    for (const g of Array.from(col.querySelectorAll(groups))) {
      const rects = leaves(g, []);
      if (rects.length === 0) continue;
      found.push({ name: g.getAttribute('data-slot') ?? g.getAttribute('data-group') ?? g.tagName, top: Math.min(...rects.map((r) => r.top)), bottom: Math.max(...rects.map((r) => r.bottom)) });
    }
    return { group, extents: found };
  }, groups);
}

function gapProblems({ group, extents: list }: { group: number; extents: Extent[] }): string[] {
  const problems: string[] = [];
  for (let i = 1; i < list.length; i++) {
    const above = list[i - 1] as Extent;
    const below = list[i] as Extent;
    const gap = below.top - above.bottom;
    if (Math.abs(gap - group) > 1) problems.push(`${above.name} → ${below.name}: ${gap.toFixed(1)} px, --gap-group is ${String(group)} px`);
  }
  return problems;
}

/** Each row of `Up now` and of `Up from` under `column`: its first drawn box (a swatch, or its first words) against the column's edge. */
async function rowEdges(column: Locator, groups: string): Promise<{ rows: number; problems: string[] }> {
  return column.evaluate((col, groups) => {
    const left = col.getBoundingClientRect().left + parseFloat(getComputedStyle(col).paddingLeft);
    const problems: string[] = [];
    let rows = 0;
    for (const row of Array.from(col.querySelectorAll(groups)).flatMap((g) => Array.from(g.querySelectorAll('li, [data-setting-row]')))) {
      if (!row.checkVisibility() || row.getBoundingClientRect().height === 0) continue;
      const walker = document.createTreeWalker(row, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
      let x: number | null = null;
      for (let node = walker.nextNode(); node && x === null; node = walker.nextNode()) {
        if (node.nodeType === Node.TEXT_NODE) {
          if ((node.textContent ?? '').trim() === '' || !node.parentElement?.checkVisibility()) continue;
          const range = document.createRange();
          range.selectNodeContents(node);
          const r = range.getBoundingClientRect();
          if (r.width > 1) x = r.left;
        } else {
          const el = node as Element;
          const r = el.getBoundingClientRect();
          // A box that draws and holds nothing: the swatch.
          const empty = el.children.length === 0 && (el.textContent ?? '').trim() === '';
          if ((el.matches('svg, canvas') || empty) && r.width > 1 && r.height > 1 && el.checkVisibility()) x = r.left;
        }
      }
      if (x === null) continue;
      rows += 1;
      if (Math.abs(x - left) > 1) problems.push(`${(row.textContent ?? '').trim().slice(0, 24)}: starts ${(x - left).toFixed(1)} px in`);
    }
    return { rows, problems };
  }, groups);
}

/** On the wide live page: a pass's rise, then two minutes on, so `Up now` lists the pass (as `live-rail.spec.ts` does). */
async function passUp(page: Page): Promise<void> {
  await enterScrubbing(page);
  await page.getByRole('button', { name: 'Next pass' }).click();
  await page.getByTestId('time-stripe').focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(page.getByTestId('chart-legend').locator('[data-pass-id]').first()).toBeVisible();
  await page.evaluate(() => {
    (document.activeElement as HTMLElement | null)?.blur();
  });
}

async function cssPx(page: Page, value: string): Promise<number> {
  return page.evaluate((value) => {
    const probe = document.createElement('div');
    probe.style.height = value;
    document.body.append(probe);
    const h = probe.getBoundingClientRect().height;
    probe.remove();
    return h;
  }, value);
}

for (const size of [
  { width: 1280, height: 800 },
  { width: 1024, height: 768 },
] as const) {
  test.describe(`FR-REV-3 the wide rail at ${String(size.width)} × ${String(size.height)}`, () => {
    test.use({ viewport: size, hasTouch: false });

    for (const state of ['nothing up', 'a pass up'] as const) {
      test(`FR-REV-3: with ${state}, every pair of groups is --gap-group apart and the rows of Up now and Up from start at the edge`, async ({ page }) => {
        const layout = await openDeskPage(page, 'live');
        if (state === 'a pass up') await passUp(page);
        else await expect(page.getByTestId('chart-legend').getByTestId('legend-up-none')).toBeVisible();
        const rail = layout.locator('[data-rail]');
        const measured = await extents(rail, ':scope > [data-slot]');
        expect(measured.extents.map((e) => e.name)).toEqual(expect.arrayContaining(['strip', 'view', 'time', 'layers', 'upNow', 'upFrom']));
        expect(gapProblems(measured)).toEqual([]);
        const edges = await rowEdges(rail, ':scope > [data-slot="upNow"], :scope > [data-slot="upFrom"]');
        expect(edges.problems).toEqual([]);
        expect(edges.rows, 'the sky rows and Up from’s list at least').toBeGreaterThanOrEqual(4);
      });
    }

    test('FR-REV-3: a row of the pass list is --control-h tall', async ({ page }) => {
      await seedStoredRun(page, { settled: true });
      const rows = page.locator('[data-rail] li:has(> article[data-card])');
      await expect(rows.first()).toBeVisible({ timeout: 30_000 });
      const heights = await rows.evaluateAll((els) => els.filter((el) => el.checkVisibility()).map((el) => el.getBoundingClientRect().height));
      const controlH = await cssPx(page, 'var(--control-h)');
      expect(heights.length).toBeGreaterThanOrEqual(2);
      for (const h of heights) expect(Math.abs(h - controlH), `a row ${h.toFixed(1)} px tall, --control-h is ${String(controlH)} px`).toBeLessThanOrEqual(0.5);
    });
  });
}

for (const locale of LOCALES) {
  test.describe(`FR-REV-3 the compact sheet at 390 × 844, ${locale}`, () => {
    test.use({ viewport: PHONE, hasTouch: true, isMobile: true });

    test('FR-REV-3: View and Time have their headings, the groups --gap-group apart, the rows of Up now and Up from at the edge', async ({ page }) => {
      await openFlowPage(page, 'live', locale, 'window');
      const body = page.getByTestId('sheet-body');
      const words = locale === 'en' ? { view: 'View', time: 'Time' } : { view: 'Vista', time: 'Hora' };
      await expect(body.locator('[data-group="view"]').getByRole('heading', { name: new RegExp(`^[─ ]*${words.view}[─ ]*$`) })).toBeVisible();
      await expect(body.locator('[data-group="time"]').getByRole('heading', { name: new RegExp(`^[─ ]*${words.time}[─ ]*$`) })).toBeVisible();
      const measured = await extents(body, ':scope > [data-group]');
      expect(measured.extents.length).toBeGreaterThanOrEqual(4);
      expect(gapProblems(measured)).toEqual([]);
      const edges = await rowEdges(body, ':scope > [data-group="upNow"], :scope > [data-group="upFrom"]');
      expect(edges.problems).toEqual([]);
      expect(edges.rows).toBeGreaterThanOrEqual(2);
    });
  });
}
