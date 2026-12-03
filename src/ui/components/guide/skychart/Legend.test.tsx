/**
 * FR-NOW-2, FR-REV-2 (R217, R233; D-1239, D-1326): the legend's one form, `Up now` — the satellites above the horizon
 * as rows you pick, or `No satellite up`, then the Moon and the Sun at every altitude; a lead heads it (FR-LEG-3).
 */
import { readFileSync } from 'node:fs';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '../../../../i18n/useT';
import type { BodyLine, LegendRow } from '../../../../lib/legend';
import { Legend } from './Legend';

const T = Date.UTC(2026, 8, 11, 9, 48, 24);

const row = (i: number): LegendRow => ({
  key: String.fromCharCode(65 + i),
  passId: `pass-${String(i)}`,
  name: `SAT ${String(i)}`,
  colorToken: 'series-1',
  riseMs: T + i * 600_000,
  peakMs: T + i * 600_000 + 14_000,
  endMs: T + i * 600_000 + 38_000,
  state: 'ahead',
  highlighted: true,
});

const bodies: BodyLine[] = [
  { body: 'sun', azDeg: 93, altDeg: -10.6 },
  { body: 'moon', azDeg: 200, altDeg: 20 },
];

const noop = (): void => undefined;

describe('<Legend>: rows you pick (FR-CTRL-15)', () => {
  it('FR-CTRL-15: a row is a frameless button, the pinned one aria-pressed, a press pins it', () => {
    const onActivate = vi.fn();
    const at = { azDeg: 45, elDeg: 30 };
    render(
      <I18nProvider locale="en">
        <Legend rows={[{ ...row(0), at }, { ...row(1), at }]} bodies={[]} highlightedPassId="pass-1" onActivate={onActivate} onFocusRow={noop} />
      </I18nProvider>,
    );
    const [first, second] = within(screen.getByTestId('chart-legend')).getAllByRole('button');
    expect(first).toHaveAttribute('aria-pressed', 'false');
    expect(second).toHaveAttribute('aria-pressed', 'true');
    if (!first) throw new Error('no row');
    fireEvent.click(first);
    expect(onActivate).toHaveBeenCalledWith('pass-0');
  });

  it('FR-CTRL-15: the pinned name keeps its colour — the stylesheet paints no name in the accent', () => {
    expect(readFileSync('src/ui/components/guide/skychart/Legend.module.css', 'utf8')).not.toMatch(/--accent/);
  });

  it('FR-REV-2: no line is indented past the column’s edge — the three-cell indent went', () => {
    expect(readFileSync('src/ui/components/guide/skychart/Legend.module.css', 'utf8')).not.toMatch(/--cell\) \* 3/);
  });
});

describe('<Legend>: Up now, its one form (FR-NOW-2, FR-REV-2; D-1239, D-1326)', () => {
  const up = (i: number, at: { azDeg: number; elDeg: number } | null): LegendRow => ({ ...row(i), state: 'live', at });
  const upLegend = (listed: LegendRow[], locale: 'en' | 'es' = 'en', lines: BodyLine[] = bodies) =>
    render(
      <I18nProvider locale={locale}>
        <Legend rows={listed} bodies={lines} highlightedPassId={null} onActivate={noop} onFocusRow={noop} />
      </I18nProvider>,
    );
  const lineText = (el: Element): string[] => [...el.querySelectorAll('[class*="name"], [class*="point"], [class*="height"]')].map((cell) => cell.textContent);

  it('FR-NOW-2: with no satellite up, says so first, then the Moon and the Sun, in both languages', () => {
    const { unmount } = upLegend([up(0, { azDeg: 100, elDeg: -3 }), up(1, null)]);
    const list = screen.getByTestId('chart-legend');
    const items = within(list).getAllByRole('listitem');
    expect(items.map((item) => item.textContent)).toEqual(['No satellite up', 'MoonSSW20° up', 'SunE11° below']);
    expect(within(list).queryAllByRole('button')).toHaveLength(0);
    expect(screen.getByTestId('legend-up-none')).toBe(items[0]);
    unmount();
    upLegend([], 'es');
    expect(within(screen.getByTestId('chart-legend')).getAllByRole('listitem').map((item) => item.textContent)).toEqual(['Ningún satélite arriba', 'LunaSSO20° arriba', 'SolE11° abajo']); // R238: Spanish writes west as O
  });

  it('FR-NOW-2: with one up, lists it as a row you pick with its point and height, the columns as wide as their widest entry', () => {
    upLegend([up(0, { azDeg: 45, elDeg: 30.2 }), up(1, { azDeg: 300, elDeg: -2 })]);
    const list = screen.getByTestId('chart-legend');
    expect(screen.queryByTestId('legend-up-none')).toBeNull();
    const buttons = within(list).getAllByRole('button');
    expect(buttons).toHaveLength(1);
    const [only] = buttons;
    if (!only) throw new Error('no row');
    expect(only).toHaveAttribute('data-pass-id', 'pass-0');
    expect(only).toHaveAttribute('aria-pressed', 'false');
    expect(lineText(only)).toEqual(['SAT 0', 'NE', '30° up']);
    const bodiesListed = list.querySelectorAll('[data-body]');
    expect([...bodiesListed].map((item) => item.getAttribute('data-body'))).toEqual(['moon', 'sun']);
    // `SSW` and `11° below` are the widest entries.
    expect(list.style.getPropertyValue('--up-point')).toBe('3ch');
    expect(list.style.getPropertyValue('--up-height')).toBe('9ch');
  });

  it('FR-REV-2: nothing up, the Sun at −30° and the Moon below the horizon — the empty line, then both rows', () => {
    upLegend([up(0, { azDeg: 100, elDeg: -3 })], 'en', [
      { body: 'sun', azDeg: 10, altDeg: -30 },
      { body: 'moon', azDeg: 250, altDeg: -12 },
    ]);
    const items = within(screen.getByTestId('chart-legend')).getAllByRole('listitem');
    expect(items.map((item) => item.textContent)).toEqual(['No satellite up', 'MoonWSW12° below', 'SunN30° below']);
  });

  it('FR-REV-2: the compact form is gone — no key, no named times, no az/alt line', () => {
    upLegend([up(0, { azDeg: 45, elDeg: 30 })]);
    const list = screen.getByTestId('chart-legend');
    expect(list).not.toHaveTextContent(/rise|peak|az |alt /);
    expect(screen.queryByTestId('legend-empty')).toBeNull();
    expect(list).toHaveAttribute('data-up-only', 'true');
  });

  it('FR-LEG-3: a lead heads the list in its row’s place, with no empty line under it', () => {
    render(
      <I18nProvider locale="en">
        <Legend rows={[up(0, { azDeg: 45, elDeg: 30 })]} bodies={bodies} highlightedPassId={null} onActivate={noop} onFocusRow={noop} lead={{ passId: 'pass-0', node: <p>table</p> }} />
      </I18nProvider>,
    );
    const items = within(screen.getByTestId('chart-legend')).getAllByRole('listitem');
    expect(items.map((item) => item.textContent)).toEqual(['table', 'MoonSSW20° up', 'SunE11° below']);
    expect(screen.getByTestId('chart-legend')).toHaveAttribute('data-lead', 'true');
  });
});
