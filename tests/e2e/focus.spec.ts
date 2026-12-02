/**
 * v2.14.1 (FR-WIDE-14, V214-31; D-1141): one line on a focused field at 1280 × 800. Tabbing through the cold home's
 * place step, a set place's home with its place field opened, the settings page with its coordinates opened and the
 * stars page, every text field the focus reaches draws its own border in the ring's colour and no outline; a button
 * reached the same way keeps the ring (D-704). The colours are read as Chromium computes them.
 *
 * R228 (FR-REV-9, D-1330): a primitive with a drawn box wears the ring on it (`ring-box`), so a button's ring is read
 * there; at 390 × 844 the sheet's first option keeps its ring inside the body's clip, and `controls`' ring is its box's.
 */
import { expect, test, type Page } from '@playwright/test';
import { NINE_DAYS_ON, stubNetwork } from './liveHelpers';
import { openLiveSky } from './globeHelpers';
import { openFlowPage, PHONE } from './flowPages';

test.use({ viewport: { width: 1280, height: 800 }, hasTouch: false });

interface Seen {
  tag: string;
  name: string;
  outlineStyle: string;
  outlineWidth: string;
  outlineColor: string;
  borderColor: string;
  accent: string;
  /** A card's stretched button: the card wears the ring in its place (global.css, D-704). */
  inCard: boolean;
}

/** What the focused element draws, beside the accent as a computed colour (a probe's `color`). */
async function focused(page: Page): Promise<Seen | null> {
  return page.evaluate(() => {
    const el = document.activeElement;
    if (!(el instanceof HTMLElement) || el === document.body) return null;
    const probe = document.createElement('span');
    probe.style.color = 'var(--accent)';
    document.body.appendChild(probe);
    const accent = getComputedStyle(probe).color;
    probe.remove();
    const style = getComputedStyle(el);
    // R228 (FR-REV-9): a primitive's ring is on its drawn box.
    const ring = el.classList.contains('ring-host') ? el.querySelector(':scope > .ring-box') ?? el : el;
    const ringStyle = getComputedStyle(ring);
    return {
      tag: el.tagName.toLowerCase(),
      name: el.getAttribute('aria-label') ?? el.id,
      outlineStyle: ringStyle.outlineStyle,
      outlineWidth: ringStyle.outlineWidth,
      outlineColor: ringStyle.outlineColor,
      // R209 (FR-CTRL-7, D-1226): a `Field`'s input draws no border; its line is the frame after it.
      borderColor: el instanceof HTMLInputElement && el.nextElementSibling ? getComputedStyle(el.nextElementSibling).borderTopColor : style.borderTopColor,
      accent,
      inCard: el.parentElement?.hasAttribute('data-card') ?? false,
    };
  });
}

/** Tabs `presses` times from the top of the document, keeping what each stop draws. */
async function tabThrough(page: Page, presses: number): Promise<Seen[]> {
  await page.evaluate(() => {
    (document.activeElement as HTMLElement | null)?.blur();
  });
  const seen: Seen[] = [];
  for (let i = 0; i < presses; i += 1) {
    await page.keyboard.press('Tab');
    const now = await focused(page);
    if (now) seen.push(now);
  }
  return seen;
}

const FIELDS = new Set(['input', 'select', 'textarea']);

/** Every field reached draws one line — its border in the accent, no outline — and at least `min` were reached; every button reached keeps the ring. */
function oneLineOnEachField(seen: readonly Seen[], min: number): void {
  const fields = seen.filter((s) => FIELDS.has(s.tag));
  expect(fields.length, JSON.stringify(seen.map((s) => s.tag))).toBeGreaterThanOrEqual(min);
  for (const field of fields) {
    expect(field.outlineStyle === 'none' || field.outlineWidth === '0px', `${field.name}: no outline (${field.outlineStyle} ${field.outlineWidth})`).toBe(true);
    expect(field.borderColor, `${field.name}: the border in the ring's colour`).toBe(field.accent);
  }
  const buttons = seen.filter((s) => s.tag === 'button' && !s.inCard);
  expect(buttons.length).toBeGreaterThan(0);
  for (const button of buttons) {
    expect(button.outlineStyle, `${button.name}: the ring`).toBe('solid');
    expect(button.outlineWidth).toBe('2px');
    expect(button.outlineColor).toBe(button.accent);
  }
}

/* R212: the home's place step and its opened place field went with the home; the settings page holds the field. */
test('FR-WIDE-14: the settings page with no place — one line on the place field', async ({ page }) => {
  await page.clock.setFixedTime(NINE_DAYS_ON);
  await stubNetwork(page);
  await page.goto('/#settings');
  await expect(page.getByRole('combobox', { name: 'Place name' })).toBeVisible({ timeout: 30_000 });
  oneLineOnEachField(await tabThrough(page, 12), 1);
});

test('FR-WIDE-14: the settings page, the coordinates opened — one line on every field', async ({ page }) => {
  await page.clock.setFixedTime(NINE_DAYS_ON);
  await stubNetwork(page);
  await page.goto('/#settings');
  await expect(page.getByTestId('settings-back')).toBeVisible({ timeout: 30_000 });
  const disclosure = page.getByTestId('coords-disclosure');
  if ((await disclosure.getAttribute('aria-expanded')) === 'false') await disclosure.click();
  await expect(page.getByLabel('Coordinates · e.g. -38.93, -67.99')).toBeVisible();
  oneLineOnEachField(await tabThrough(page, 40), 2);
  // FR-CTRL-7: the box drawn is as wide as the input under it, the coordinates' 22 cells included.
  const strays = await page.locator('input:visible').evaluateAll((inputs) => inputs.map((el) => Math.abs(el.getBoundingClientRect().width - (el.nextElementSibling?.getBoundingClientRect().width ?? 0))).filter((off) => off >= 1));
  expect(strays).toEqual([]);
});

// R222 (FR-LAND-3): the stars page folded into live; its groups are the live page's rail, tabbed here.
test('FR-WIDE-14: the live page with the stars\' groups — no field draws a ring, its buttons keep theirs', async ({ page }) => {
  await openLiveSky(page);
  const seen = await tabThrough(page, 30);
  // The live page has no text field today; any it gains is held to the same line.
  oneLineOnEachField(seen, 0);
});

/**
 * R228 (FR-REV-9, D-1330): at 390 × 844 the ring is the drawn box's and no scroller clips it. The sheet is closed and
 * opened from the keyboard, so the focus it moves is a keyboard's and shows its ring.
 */
interface Ring {
  /** The ring's outer rectangle: the drawn box grown by the outline's width and offset. */
  ring: { left: number; top: number; right: number; bottom: number; width: number; height: number };
  box: { width: number; height: number };
  /** The hit box's own outline, which the ring left. */
  hostOutline: string;
  /** The nearest scrolling ancestor's clip rectangle (its padding box), or null. */
  clip: { left: number; top: number; right: number; bottom: number } | null;
  testid: string | null;
}

async function focusedRing(page: Page): Promise<Ring> {
  return page.evaluate(() => {
    const el = document.activeElement;
    if (!(el instanceof HTMLElement)) throw new Error('nothing is focused');
    const drawn = el.classList.contains('ring-host') ? el.querySelector(':scope > .ring-box') ?? el : el;
    const style = getComputedStyle(drawn);
    const out = style.outlineStyle === 'none' ? 0 : parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset);
    const r = drawn.getBoundingClientRect();
    let scroller: Element | null = el.parentElement;
    while (scroller && !/(auto|scroll|hidden|clip)/.test(getComputedStyle(scroller).overflowY + getComputedStyle(scroller).overflowX)) scroller = scroller.parentElement;
    const clip = scroller ? (() => { const c = scroller.getBoundingClientRect(); const cs = getComputedStyle(scroller); return { left: c.left + parseFloat(cs.borderLeftWidth), top: c.top + parseFloat(cs.borderTopWidth), right: c.right - parseFloat(cs.borderRightWidth), bottom: c.bottom - parseFloat(cs.borderBottomWidth) }; })() : null;
    return {
      ring: { left: r.left - out, top: r.top - out, right: r.right + out, bottom: r.bottom + out, width: r.width + 2 * out, height: r.height + 2 * out },
      box: { width: r.width, height: r.height },
      hostOutline: drawn === el ? 'self' : getComputedStyle(el).outlineStyle,
      clip,
      testid: el.getAttribute('data-testid'),
    };
  });
}

test.describe('FR-REV-9 at 390 × 844', () => {
  test.use({ viewport: PHONE, hasTouch: false });

  test('FR-REV-9: the sheet's focused option keeps its ring inside the body; closed, controls' ring is its box plus 4 px', async ({ page }) => {
    await openFlowPage(page, 'live', 'en', 'window');
    // Close from the keyboard: the focus goes back to controls, a keyboard's focus.
    await page.getByTestId('sheet-close').focus();
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('live-controls')).toBeFocused();
    const closed = await focusedRing(page);
    expect(closed.hostOutline, 'the hit box draws no ring of its own').toBe('none');
    expect(closed.ring.width - closed.box.width).toBeCloseTo(8, 0);
    expect(closed.ring.height - closed.box.height).toBeCloseTo(8, 0);
    // Not the hit box's ~114 × 54: the drawn box is a control high.
    expect(closed.ring.height).toBeLessThan(40);

    await page.keyboard.press('Enter');
    await expect(page.getByTestId('sheet-body')).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.activeElement?.closest('[data-testid="sheet-body"]') !== null)).toBe(true);
    const opened = await focusedRing(page);
    expect(opened.clip, 'the body scrolls').not.toBeNull();
    const clip = opened.clip ?? { left: 0, top: 0, right: 0, bottom: 0 };
    expect(opened.ring.left, JSON.stringify(opened)).toBeGreaterThanOrEqual(clip.left - 0.5);
    expect(opened.ring.top, JSON.stringify(opened)).toBeGreaterThanOrEqual(clip.top - 0.5);
    expect(opened.ring.right, JSON.stringify(opened)).toBeLessThanOrEqual(clip.right + 0.5);
    expect(opened.ring.bottom, JSON.stringify(opened)).toBeLessThanOrEqual(clip.bottom + 0.5);
  });
});
