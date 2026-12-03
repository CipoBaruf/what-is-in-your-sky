import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'jest-axe';
import { describe, expect, it, vi } from 'vitest';
import { MOON_FIXTURE, NO_MOON_AT_PEAK } from '../../../../tests/support/moonFixtures';
import { I18nProvider } from '../../../i18n/useT';
import type { Pass, WeatherSnapshot } from '../../../model';
import { PassCard } from './PassCard';

const samplePass: Pass = {
  id: '25544-1789120094063',
  noradId: 25544,
  name: 'ISS (Zarya)',
  start: { t: 1789120094063, azDeg: 46.44, elDeg: 10.0, rangeKm: 1513 },
  peak: { t: 1789120118376, azDeg: 53.33, elDeg: 10.16, rangeKm: 1505 },
  end: { t: 1789120142063, azDeg: 60.03, elDeg: 10.01, rangeKm: 1516 },
  startReason: 'horizon',
  endReason: 'horizon',
  durationS: 48,
  peakMagnitude: 0.48,
  sunAltAtPeakDeg: -10.6,
  twilight: true,
  track: [],
  elementsEpochMs: 1788291742677,
  ...NO_MOON_AT_PEAK, // the Moon reaches the card in R30 (FR-MOON-2)
};

const HOUR = 3_600_000;
const peakHour = Math.floor(samplePass.peak.t / HOUR) * HOUR;
const forecast: WeatherSnapshot = {
  provider: 'open-meteo',
  lat: -38.9,
  lon: -68,
  cellKey: '-38.9,-68.0',
  fetchedAt: samplePass.start.t - 2 * HOUR,
  timeZone: 'America/Argentina/Salta',
  hourly: [
    { t: peakHour, totalPct: 20, lowPct: 10, midPct: 10, highPct: 40 },
    { t: peakHour + HOUR, totalPct: 20, lowPct: 10, midPct: 10, highPct: 40 },
  ],
};

describe('<PassCard> (FR-FIRST-10)', () => {
  it('is two lines: the start time and the name, then the duration, the peak and the magnitude (US-5 AC1)', () => {
    render(<PassCard pass={{ ...samplePass, durationS: 372, peakMagnitude: -3.44, peak: { ...samplePass.peak, elDeg: 67.6, azDeg: 2 } }} timeZone={null} />);
    const card = screen.getByRole('article', { name: 'ISS (Zarya)' });
    expect(within(card).getByTestId('card-first-line')).toHaveTextContent(/^09:48 UTC\s*ISS \(Zarya\)$/);
    expect(within(card).getByTestId('card-detail')).toHaveTextContent('6 min · peak 68° N · mag −3.4');
  });

  it('reads the start in the observer zone when one is known', () => {
    render(<PassCard pass={samplePass} timeZone="America/Argentina/Buenos_Aires" />);
    expect(screen.getByTestId('card-first-line')).toHaveTextContent(/^06:48\s*ISS/);
  });

  it('FR-OPEN-13: under the example the height is a word and the brightness its phrase — no degree, no mag; a set place keeps the figures', () => {
    const { unmount } = render(<PassCard pass={samplePass} timeZone={null} plain />);
    expect(screen.getByTestId('card-detail')).toHaveTextContent('1 min · peak low NE · like a bright star');
    expect(screen.getByTestId('card-detail').textContent).not.toMatch(/°|mag/);
    unmount();
    render(<PassCard pass={samplePass} timeZone={null} />);
    expect(screen.getByTestId('card-detail')).toHaveTextContent('1 min · peak 10° NE · mag +0.5');
  });

  it('is Spanish under a Spanish provider', () => {
    render(
      <I18nProvider locale="es">
        <PassCard pass={samplePass} timeZone={null} tag="Próxima ISS" />
      </I18nProvider>,
    );
    expect(screen.getByTestId('card-detail')).toHaveTextContent('1 min · máx. 10° NE · mag +0,5');
    expect(screen.getByTestId('next-tag')).toHaveTextContent('Próxima ISS');
  });

  it('writes west as O in Spanish, W in English (R238, FR-I18N-4 as amended, D-1328)', () => {
    const pass = { ...samplePass, peak: { ...samplePass.peak, azDeg: 247.5 } };
    const { unmount } = render(<PassCard pass={pass} timeZone={null} />);
    expect(screen.getByTestId('card-detail')).toHaveTextContent('1 min · peak 10° WSW · mag +0.5');
    unmount();
    render(
      <I18nProvider locale="es">
        <PassCard pass={pass} timeZone={null} />
      </I18nProvider>,
    );
    expect(screen.getByTestId('card-detail')).toHaveTextContent('1 min · máx. 10° OSO · mag +0,5');
  });

  it('dense, is one line — the time, the name, the peak and the brightness, no minutes — in both languages (V214-38)', () => {
    const pass = { ...samplePass, durationS: 600, peakMagnitude: 3.6, peak: { ...samplePass.peak, elDeg: 32, azDeg: 112.5 } };
    const { unmount } = render(<PassCard pass={pass} timeZone={null} dense />);
    const line = screen.getByTestId('card-first-line');
    expect(line).toHaveTextContent(/^09:48 UTC\s*ISS \(Zarya\)\s*peak 32° ESE · mag \+3\.6$/);
    expect(within(line).getByTestId('card-detail')).toHaveTextContent('peak 32° ESE · mag +3.6');
    expect(line).not.toHaveTextContent('min');
    expect(screen.getAllByTestId('card-detail')).toHaveLength(1);
    unmount();
    render(
      <I18nProvider locale="es">
        <PassCard pass={pass} timeZone={null} dense plain />
      </I18nProvider>,
    );
    expect(screen.getByTestId('card-detail')).toHaveTextContent(/^máx\. a media altura ESE · \S/);
    expect(screen.getByTestId('card-first-line')).not.toHaveTextContent('min');
  });

  it('carries a tag on its first line only when given one (§8 rank 1 as amended)', () => {
    const { rerender } = render(<PassCard pass={samplePass} timeZone={null} />);
    expect(screen.queryByTestId('next-tag')).toBeNull();
    rerender(<PassCard pass={samplePass} timeZone={null} tag="Next ISS" />);
    expect(within(screen.getByTestId('card-first-line')).getByTestId('next-tag')).toHaveTextContent('Next ISS');
  });

  it('carries the "sky still bright" label only when the pass is a twilight one (FR-VIS-7)', () => {
    const { rerender } = render(<PassCard pass={samplePass} timeZone={null} />);
    expect(screen.getByRole('article')).toHaveTextContent('sky still bright');
    rerender(<PassCard pass={{ ...samplePass, twilight: false }} timeZone={null} />);
    expect(screen.getByRole('article')).not.toHaveTextContent('sky still bright');
  });

  it('carries the "[moon glare]" label only when the pass has the verdict (FR-MOON-2)', () => {
    const { rerender } = render(<PassCard pass={{ ...samplePass, moonAtPeak: MOON_FIXTURE, moonGlare: { glare: true, separationDeg: 8.2 } }} timeZone={null} />);
    const card = screen.getByRole('article');
    expect(within(card).getByText('[moon glare]').parentElement).toHaveAccessibleDescription(/at least 50 % lit and closer than 30°/);
    rerender(<PassCard pass={samplePass} timeZone={null} />);
    expect(card).not.toHaveTextContent('moon glare');
  });

  /**
   * R84 (US-18 AC1 as amended v2.1, FR-FIRST-10, F-77): three lines and no
   * Moon sentence. The Moon at the peak is the guide's; the card keeps only the
   * `[moon glare]` tag, on the cloud line.
   */
  it('has no Moon line, with the Moon up or not; the glare tag is on the cloud line', () => {
    const upNoGlare = { ...samplePass, twilight: false, moonAtPeak: MOON_FIXTURE, moonGlare: { glare: false, separationDeg: 120 } };
    const { rerender } = render(<PassCard pass={upNoGlare} timeZone={null} weather={forecast} />);
    const card = screen.getByRole('article');
    expect(within(card).queryByTestId('moon-at-peak')).toBeNull();
    expect(card).not.toHaveTextContent(/Moon at the peak|waning gibbous/);

    rerender(<PassCard pass={{ ...upNoGlare, twilight: true, moonGlare: { glare: true, separationDeg: 8.2 } }} timeZone={null} weather={forecast} />);
    expect(within(card).queryByTestId('moon-at-peak')).toBeNull();
    const flags = within(card).getByTestId('card-flags');
    expect(flags).toHaveTextContent(/^\[clear\].*sky still bright.*moon glare/);
    // The first line, the detail and the flags: three lines, nothing after them but the control.
    expect([...card.children].map((child) => child.getAttribute('data-testid') ?? child.tagName)).toEqual(['card-first-line', 'card-detail', 'card-flags']);
  });

  // R84 (FR-FIRST-10 as amended v2.1, D-548, F-85): the whole box is the one control.
  it('is one tab stop when it opens; the tags are text inside it, not controls of their own', () => {
    const withAll = { ...samplePass, moonAtPeak: MOON_FIXTURE, moonGlare: { glare: true, separationDeg: 8.2 } };
    const { container } = render(<PassCard pass={withAll} timeZone="America/Argentina/Salta" weather={forecast} onOpen={vi.fn()} />);
    const card = screen.getByRole('article');
    const tabStops = card.querySelectorAll('button, a[href], input, [tabindex]:not([tabindex="-1"])');
    expect([...tabStops]).toEqual([screen.getByRole('button', { name: 'Open guide → ISS (Zarya)' })]);
    // The stretched control comes last, so its box lies over the tags and the cloud line.
    expect(card.lastElementChild).toBe(screen.getByRole('button'));
    expect(within(card).getByText('[clear]').parentElement).not.toHaveAttribute('tabindex');
    expect(within(card).getByText('[moon glare]').parentElement).not.toHaveAttribute('tabindex');
    expect(container.querySelector('[tabindex="0"]')).toBeNull();
  });

  it('wears the cloud tag at the peak when given a forecast, [no forecast] for null, and none when omitted (FR-WX-3, US-7 AC2)', () => {
    const { rerender } = render(<PassCard pass={samplePass} timeZone="America/Argentina/Salta" weather={forecast} />);
    const card = screen.getByRole('article');
    // max(10, 10, 0.7·40) = 28 %: clear, the figure in the tooltip (D-1028).
    expect(within(card).getByText('[clear]').parentElement).toHaveAttribute('data-state', 'clear');
    expect(within(card).getByRole('tooltip')).toHaveTextContent('28 % effective cloud at the pass peak.');
    expect(within(card).getByRole('tooltip')).toHaveTextContent('fetched 2026-09-11 04:48:14 GMT-3');
    rerender(<PassCard pass={samplePass} timeZone={null} weather={null} />);
    expect(within(card).getByText('[no forecast]').parentElement).toHaveAttribute('data-state', 'unknown');
    rerender(<PassCard pass={samplePass} timeZone={null} />);
    expect(within(card).queryByTestId('cloud-tag')).toBeNull();
  });

  // R234 (FR-REV-5, FR-CTRL-14): the cloud forecast is a `Tag` in its tone, in both languages, not words in `--danger`.
  it('FR-REV-5: the cloud forecast is a tag in each state, its explanation the tag description', () => {
    const cloudy = (pct: number): WeatherSnapshot => ({ ...forecast, hourly: forecast.hourly.map((h) => ({ ...h, totalPct: pct, lowPct: pct })) });
    const cases = [
      [20, 'clear', '[clear]', '[despejado]'],
      [50, 'partly', '[partly]', '[parcial]'],
      [95, 'obscured', '[obscured]', '[cubierto]'],
    ] as const;
    for (const [pct, state, en, es] of cases) {
      const { unmount } = render(<PassCard pass={samplePass} timeZone={null} weather={cloudy(pct)} />);
      const tag = screen.getByTestId('cloud-tag');
      expect(tag).toHaveTextContent(en);
      expect(tag.parentElement).toHaveAttribute('data-state', state);
      expect(tag.parentElement).toHaveAccessibleDescription(/effective cloud at the pass peak/);
      unmount();
      const r = render(
        <I18nProvider locale="es">
          <PassCard pass={samplePass} timeZone={null} weather={cloudy(pct)} />
        </I18nProvider>,
      );
      expect(screen.getByTestId('cloud-tag')).toHaveTextContent(es);
      r.unmount();
    }
  });

  it('is one control, named after the pass, only when it can open; the open card is marked', async () => {
    const onOpen = vi.fn();
    const { rerender, container } = render(<PassCard pass={samplePass} timeZone={null} />);
    expect(screen.queryByRole('button')).toBeNull();
    rerender(<PassCard pass={samplePass} timeZone={null} onOpen={onOpen} selected />);
    await userEvent.click(screen.getByRole('button', { name: 'Open guide → ISS (Zarya)' }));
    expect(onOpen).toHaveBeenCalledWith(samplePass.id);
    // R221 (FR-CTRL-15): the control is the picked row, `aria-current`; the article keeps `data-selected` for the pass cursor.
    expect(screen.getByRole('button', { name: 'Open guide → ISS (Zarya)' })).toHaveAttribute('aria-current', 'true');
    expect(screen.getByRole('article')).toHaveAttribute('data-selected', 'true');
    expect(screen.getByRole('article')).not.toHaveAttribute('aria-current');
    expect(await axe(container)).toHaveNoViolations();
  });
});
