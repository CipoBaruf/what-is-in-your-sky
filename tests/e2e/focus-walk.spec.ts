/**
 * R239 (FR-REV-9's walk, FR-CTRL-17; D-1330, D-1373, D-1367): the keyboard walks every page. `Tab` from the top of `#live`,
 * `#pass` and `#settings` at 1280 × 800 and 390 × 844 (on the phone the live page's and the pass's sheet open and
 * closed) until the focus comes round; fields excepted (FR-CTRL-7: one line, not a ring), every stop has the ring, the
 * ring stands within 6 px of what the stop draws, no scrolling ancestor clips it, and `controls` is a stop on compact
 * `#live`. A primitive's drawn box (`ring-box`), a card and a row you pick draw their box; words draw their line
 * boxes; a stop that draws nothing of its own (the sky) is held to its own box.
 */
import { expect, test, type Page } from '@playwright/test';
import { openDeskPage } from './deskPages';
import { openFlowPage, PHONE, type SheetState } from './flowPages';
import { closeSheet, openSheet, seedStoredRun } from './liveHelpers';

/** What one `Tab` lands on: the ring's rectangle, the box the stop draws, and every clip the ring meets. */
interface Stop {
  name: string;
  testid: string | null;
  field: boolean;
  ring: boolean;
  /** The ring's outer rectangle and what the stop draws, as left, top, right, bottom. */
  outer: number[];
  drawn: number[];
  /** Each scrolling ancestor whose clip rectangle the ring crosses. */
  clipped: string[];
}

async function stopHere(page: Page): Promise<Stop | null> {
  return page.evaluate(() => {
    const el = document.activeElement;
    if (!(el instanceof HTMLElement) || el === document.body) return null;
    const label = (e: Element): string => e.getAttribute('data-testid') ?? e.getAttribute('aria-label') ?? (e.textContent ?? '').trim().slice(0, 30) ?? e.tagName;
    const field = el.matches('input, select, textarea');
    // Where the ring is drawn: a primitive's drawn box (D-1330), a card for its stretched button (D-704), else the element.
    const card = el.parentElement?.hasAttribute('data-card') ? el.parentElement : null;
    const target = el.classList.contains('ring-host') ? (el.querySelector(':scope > .ring-box') ?? el) : (card ?? el);
    const style = getComputedStyle(target);
    const ring = style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) >= 2;
    const out = ring ? parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset) : 0;
    const r = target.getBoundingClientRect();
    const outer = [r.left - out, r.top - out, r.right + out, r.bottom + out];
    // What the stop draws: its own box where it has an edge or a ground, else the union of what is drawn inside it.
    const paints = (e: Element): boolean => {
      const cs = getComputedStyle(e);
      const edge = ['Top', 'Right', 'Bottom', 'Left'].some((side) => cs.getPropertyValue(`border-${side.toLowerCase()}-style`) !== 'none' && parseFloat(cs.getPropertyValue(`border-${side.toLowerCase()}-width`)) > 0);
      const ground = cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent' && cs.backgroundColor !== getComputedStyle(document.body).backgroundColor;
      return edge || ground;
    };
    const rects: DOMRect[] = [];
    const walk = (e: Element): void => {
      if (!e.checkVisibility()) return;
      const b = e.getBoundingClientRect();
      if (b.width < 1 || b.height < 1) return;
      if (e !== target && (paints(e) || e.matches('svg, canvas, img, pre'))) {
        rects.push(b);
        return;
      }
      for (const node of Array.from(e.childNodes)) {
        if (node.nodeType === Node.TEXT_NODE && (node.textContent ?? '').trim() !== '') {
          const range = document.createRange();
          range.selectNodeContents(node);
          const t = range.getBoundingClientRect();
          // Words draw their line: the line box, not the glyphs' content area.
          const line = parseFloat(getComputedStyle(e).lineHeight) || t.height;
          const mid = (t.top + t.bottom) / 2;
          if (t.width >= 1) rects.push(new DOMRect(t.left, mid - line / 2, t.width, line));
        } else if (node instanceof Element) walk(node);
      }
    };
    // A primitive's drawn box (D-1330), a card, a scrolling region, and a row you pick (`PickRow`, its ground under the pointer and the pick) draw their box.
    const row = el.matches('button[class*="_row_"], a[class*="_row_"]');
    // A region that scrolls (the pass's numbers on a phone) shows its box's worth of what it holds.
    const scrolls = /(auto|scroll)/.test(style.overflowX + style.overflowY);
    if (target !== el || row || scrolls || paints(target)) rects.push(r);
    else walk(target);
    const drawn = rects.length === 0 ? [r.left, r.top, r.right, r.bottom] : [Math.min(...rects.map((b) => b.left)), Math.min(...rects.map((b) => b.top)), Math.max(...rects.map((b) => b.right)), Math.max(...rects.map((b) => b.bottom))];
    const clipped: string[] = [];
    for (let up = el.parentElement; up; up = up.parentElement) {
      const cs = getComputedStyle(up);
      if (!/(auto|scroll|hidden|clip)/.test(cs.overflowX + cs.overflowY)) continue;
      const c = up.getBoundingClientRect();
      const clip = [c.left + parseFloat(cs.borderLeftWidth), c.top + parseFloat(cs.borderTopWidth), c.right - parseFloat(cs.borderRightWidth), c.bottom - parseFloat(cs.borderBottomWidth)];
      // A ring past a scroller's edge it can scroll to is not clipped for good; only the one in view is measured.
      const [l, t, rr, b] = outer as [number, number, number, number];
      if (l < (clip[0] as number) - 0.5 || t < (clip[1] as number) - 0.5 || rr > (clip[2] as number) + 0.5 || b > (clip[3] as number) + 0.5) clipped.push(label(up));
    }
    return { name: label(el), testid: el.getAttribute('data-testid'), field, ring, outer, drawn, clipped };
  });
}

/** Tabs from the top until the focus comes back to the first stop (or `cap` presses), keeping every stop. */
async function walk(page: Page, cap = 160): Promise<Stop[]> {
  await page.evaluate(() => {
    (document.activeElement as HTMLElement | null)?.blur();
    window.scrollTo(0, 0);
  });
  const stops: Stop[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < cap; i += 1) {
    await page.keyboard.press('Tab');
    const stop = await stopHere(page);
    if (!stop) continue;
    const key = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement;
      const path: number[] = [];
      for (let e: Element | null = el; e?.parentElement; e = e.parentElement) path.push(Array.from(e.parentElement.children).indexOf(e));
      return path.join('.');
    });
    if (seen.has(key)) break;
    seen.add(key);
    stops.push(stop);
  }
  return stops;
}

/** Every stop but a field has a ring, within 6 px of what it draws, clipped by no scroller. */
function holds(stops: readonly Stop[]): string[] {
  const problems: string[] = [];
  for (const stop of stops.filter((s) => !s.field)) {
    if (!stop.ring) {
      problems.push(`${stop.name}: no ring`);
      continue;
    }
    const off = stop.outer.map((v, i) => Math.abs(v - (stop.drawn[i] as number)));
    if (Math.max(...off) > 6) problems.push(`${stop.name}: the ring ${off.map((v) => v.toFixed(0)).join('/')} px off what it draws`);
    if (stop.clipped.length > 0) problems.push(`${stop.name}: clipped by ${stop.clipped.join(', ')}`);
  }
  return problems;
}

async function openPage(page: Page, which: 'live' | 'pass' | 'settings', sheet: SheetState | null): Promise<void> {
  if (which === 'settings') {
    await openFlowPage(page, 'settings', 'en');
    return;
  }
  if (which === 'live' && sheet === null) {
    // The desk's live page, on the globe a fresh desk opens.
    await openDeskPage(page, 'live');
    return;
  }
  if (which === 'live') {
    await openFlowPage(page, 'live', 'en', 'window');
    if (sheet === 'closed') await closeSheet(page);
    return;
  }
  if (sheet === null) {
    // The desk's pass page, a pass picked from its list.
    await seedStoredRun(page, { settled: true });
    await expect(page.locator('article[data-pass-id]').first()).toBeVisible({ timeout: 30_000 });
    return;
  }
  await openFlowPage(page, 'detail', 'en', 'window', sheet);
  if (sheet === 'open') await openSheet(page);
}

test.describe('FR-REV-9 the walk at 1280 × 800', () => {
  test.use({ viewport: { width: 1280, height: 800 }, hasTouch: false });

  for (const which of ['live', 'pass', 'settings'] as const) {
    test(`FR-REV-9: every stop of #${which} has its ring on what it draws, unclipped`, async ({ page }) => {
      await openPage(page, which, null);
      const stops = await walk(page);
      expect(stops.length, 'the walk has stops').toBeGreaterThan(3);
      expect(holds(stops)).toEqual([]);
    });
  }
});

test.describe('FR-REV-9 the walk at 390 × 844', () => {
  test.use({ viewport: PHONE, hasTouch: false });

  for (const which of ['live', 'pass'] as const) {
    for (const sheet of ['open', 'closed'] as const) {
      test(`FR-REV-9: every stop of #${which}, the sheet ${sheet}, has its ring on what it draws, unclipped`, async ({ page }) => {
        await openPage(page, which, sheet);
        const stops = await walk(page);
        expect(stops.length, 'the walk has stops').toBeGreaterThan(2);
        expect(holds(stops)).toEqual([]);
        if (which === 'live') expect(stops.map((s) => s.testid), 'controls is a stop').toContain('live-controls');
      });
    }
  }

  test('FR-REV-9: every stop of #settings has its ring on what it draws, unclipped', async ({ page }) => {
    await openPage(page, 'settings', null);
    const stops = await walk(page);
    expect(stops.length, 'the walk has stops').toBeGreaterThan(3);
    expect(holds(stops)).toEqual([]);
  });
});
