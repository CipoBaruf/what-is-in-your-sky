// @vitest-environment jsdom
/**
 * R213 (FR-STRIP-1, FR-STRIP-2, FR-STRIP-3; US-63): the next-pass strip on its own: each kind in both forms, the
 * example's tag on compact, which of the two buttons stands, where the focus goes when one leaves, both languages.
 * R229 (FR-STRIP-1 as amended, FR-STRIP-7, FR-REV-14; D-1323): the two rows, the city's link, the name's clamp, `held`.
 */
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { axe } from 'jest-axe';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { goldenPassFixture } from '../../../../tests/support/catalogFixtures';
import { I18nProvider } from '../../../i18n/useT';
import { compassPoint } from '../../../lib/compass';
import { STRIP_NAME_MAX_CH, type NextPassStrip as StripFacts } from '../../../lib/nextPassStrip';
import { StateIndicator } from './StateIndicator';
import { interpolateTrack } from '../../../lib/skyGeometry';
import { formatShortClock } from '../../../lib/timeFormat';
import type { Locale, Pass } from '../../../model';
import { NextPassStrip, type NextPassStripProps } from './NextPassStrip';

afterEach(cleanup);

const ZONE = 'America/Argentina/Salta';
const MIN = 60_000;
const pass: Pass = { ...goldenPassFixture(), name: 'ISS' };
const RISE = formatShortClock(pass.start.t, ZONE, 'en');
const SET = formatShortClock(pass.end.t, ZONE, 'en');
const NEXT: StripFacts<Pass> = { kind: 'next', pass };
const UP: StripFacts<Pass> = { kind: 'up', pass };
const NONE: StripFacts<Pass> = { kind: 'none' };
/** An hour and ten before the rise (US-63 AC1's countdown). */
const BEFORE = pass.start.t - 70 * MIN;
const DURING = pass.start.t + 30_000;

const element = (over: Partial<NextPassStripProps>, locale: Locale = 'en') => (
  <I18nProvider locale={locale}>
    <NextPassStrip strip={NEXT} t={BEFORE} timeZone={ZONE} form="row" live onWatch={() => undefined} onLive={() => undefined} {...over} />
  </I18nProvider>
);
const strip = (): HTMLElement => screen.getByTestId('live-strip');
const line = (): HTMLElement => screen.getByTestId('strip-text');
/** R229 (D-1323): the two rows, read apart. */
const rows = (): [string, string] => [screen.getByTestId('strip-lead').textContent ?? '', screen.getByTestId('strip-pass').textContent ?? ''];
const buttons = (): (string | null)[] => within(strip()).queryAllByRole('button').map((b) => b.getAttribute('data-testid'));

describe('<NextPassStrip> (FR-STRIP-1)', () => {
  it('reads `Next` over `ISS · HH:MM · in 1 h 10` with ▶ watch while nothing is up (US-63 AC1, D-1323)', async () => {
    const onWatch = vi.fn();
    const { container } = render(element({ onWatch }));
    expect(strip()).toHaveAttribute('data-kind', 'next');
    expect(rows()).toEqual(['Next', `ISS · ${RISE} · in 1 h 10`]);
    const watch = screen.getByRole('button', { name: 'watch: ISS, from a minute before its rise' });
    expect(watch).toHaveTextContent(/^▶ watch$/);
    expect(buttons()).toEqual(['live-watch']);
    fireEvent.click(watch);
    expect(onWatch).toHaveBeenCalledWith(pass);
    expect(await axe(container)).toHaveNoViolations();
  });

  it('reads `Up now` over `ISS · sets HH:MM · look <direction>` while the pass is up, with no watch', () => {
    render(element({ strip: UP, t: DURING }));
    expect(strip()).toHaveAttribute('data-kind', 'up');
    expect(rows()).toEqual(['Up now', `ISS · sets ${SET} · look ${compassPoint(interpolateTrack(pass.track, DURING).azDeg)}`]);
    expect(buttons()).toEqual([]);
  });

  it('says there is no visible pass in the next 24 h, and not before the passes are in', () => {
    const { rerender } = render(element({ strip: NONE }));
    expect(strip()).toHaveAttribute('data-kind', 'none');
    expect(line()).toHaveTextContent(/^No visible pass in the next 24 h$/);
    expect(buttons()).toEqual([]);
    rerender(element({ strip: NONE, pending: true }));
    expect(line()).not.toHaveTextContent('No visible pass');
  });

  it('names the zone with the time where the place has none', () => {
    render(element({ timeZone: null }));
    expect(line()).toHaveTextContent(/· \d\d:\d\d UTC · in 1 h 10$/);
  });

  it('starts with `[example] Salta` on compact while the example is the observer, whatever the kind (V30-32, G70)', () => {
    const { rerender } = render(element({ exampleCity: 'Salta' }));
    expect(rows()).toEqual(['[example] Salta · Next', `ISS · ${RISE} · in 1 h 10`]);
    rerender(element({ strip: NONE, exampleCity: 'Salta' }));
    expect(rows()).toEqual(['[example] Salta', 'No visible pass in the next 24 h']);
    rerender(element({ strip: UP, t: DURING, exampleCity: 'Salta' }));
    expect(rows()[0]).toBe('[example] Salta · Up now');
    rerender(element({}));
    expect(rows()[0]).toBe('Next');
  });

  it('FR-STRIP-7: the example’s `[example] Salta` is one link that opens the place dialog; a place set has no link', () => {
    const onPlace = vi.fn();
    const { rerender } = render(element({ exampleCity: 'Salta', onPlace }));
    const link = screen.getByRole('button', { name: 'example Salta, set your place' });
    expect(link).toHaveTextContent(/^\[example\] Salta$/);
    expect(link).toHaveAttribute('data-testid', 'strip-place');
    fireEvent.click(link);
    expect(onPlace).toHaveBeenCalledTimes(1);
    rerender(element({ onPlace }));
    expect(screen.queryByTestId('strip-place')).toBeNull();
  });

  it('FR-STRIP-1 as amended: without the example the place’s name stands in for the tag and city, and is no link', () => {
    render(element({ placeName: 'Neuquén' }));
    expect(rows()).toEqual(['Neuquén · Next', `ISS · ${RISE} · in 1 h 10`]);
    expect(screen.queryByTestId('strip-place')).toBeNull();
  });

  it('FR-STRIP-1 as amended: the parts give way in order — the tail’s end, its time, the lead, the place — never the tag or the name', () => {
    const { rerender } = render(element({ placeName: 'Neuquén' }));
    const order = (): string[] =>
      [...strip().querySelectorAll('[data-give]')].sort((a, b) => Number(a.getAttribute('data-give')) - Number(b.getAttribute('data-give'))).map((el) => el.textContent ?? '');
    expect(order()).toEqual([' · in 1 h 10', ` · ${RISE}`, 'Next', 'Neuquén']);
    rerender(element({ strip: UP, t: DURING, exampleCity: 'Salta' }));
    expect(order()).toEqual([` · look ${compassPoint(interpolateTrack(pass.track, DURING).azDeg)}`, ` · sets ${SET}`, 'Up now']);
    for (const id of ['strip-name', 'strip-place']) expect(screen.getByTestId(id)).not.toHaveAttribute('data-give');
  });

  it('D-1323: the name is clamped at STRIP_NAME_MAX_CH, not given first', () => {
    render(element({ exampleCity: 'Salta' }));
    expect(strip().style.getPropertyValue('--strip-name-max')).toBe(String(STRIP_NAME_MAX_CH));
    expect(screen.getByTestId('strip-name')).toHaveTextContent(/^ISS$/);
  });

  it('is the wide rail’s block with the button under it, and adds the sets and look line while up (V30-30)', () => {
    const block = <p data-testid="block">the block</p>;
    const { rerender } = render(element({ form: 'head', block }));
    expect(screen.queryByTestId('strip-text')).toBeNull();
    expect(screen.getByTestId('block').compareDocumentPosition(screen.getByTestId('live-watch'))).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(screen.queryByTestId('strip-up')).toBeNull();
    rerender(element({ form: 'head', block, strip: UP, t: DURING }));
    expect(screen.getByTestId('strip-up')).toHaveTextContent(new RegExp(`^sets ${SET} · look [NSEW]{1,3}$`));
  });

  it('ends with ● back to live while held: in watch’s place on compact, beside it on wide (FR-STRIP-3, D-1268)', () => {
    const onLive = vi.fn();
    const { rerender } = render(element({ live: false, onLive }));
    expect(buttons()).toEqual(['live-now']);
    const back = screen.getByRole('button', { name: 'back to live' });
    expect(back).toHaveTextContent(/^● back to live$/);
    fireEvent.click(back);
    expect(onLive).toHaveBeenCalledTimes(1);
    rerender(element({ form: 'head', live: false }));
    expect(buttons()).toEqual(['live-watch', 'live-now']);
    rerender(element({ strip: NONE, live: false }));
    expect(buttons()).toEqual(['live-now']);
  });

  it('hands the focus on when the button pressed leaves, never to the page', () => {
    const { rerender } = render(element({}));
    const watch = screen.getByTestId('live-watch');
    watch.focus();
    fireEvent.click(watch);
    rerender(element({ live: false }));
    const back = screen.getByTestId('live-now');
    expect(back).toHaveFocus();
    fireEvent.click(back);
    rerender(element({ live: true, strip: NONE }));
    expect(strip()).toHaveFocus();
  });

  it('speaks Spanish (FR-I18N-2)', () => {
    const { rerender } = render(element({ exampleCity: 'Salta' }, 'es'));
    expect(rows()).toEqual(['[ejemplo] Salta · Próximo', `ISS · ${formatShortClock(pass.start.t, ZONE, 'es')} · en 1 h 10`]);
    expect(screen.getByRole('button', { name: 'ejemplo Salta, elegí tu lugar' })).toBeInTheDocument();
    expect(screen.getByTestId('live-watch')).toHaveTextContent(/^▶ ver$/);
    rerender(element({ strip: NONE, live: false }, 'es'));
    expect(line()).toHaveTextContent(/^Ningún pase visible en las próximas 24 h$/);
    expect(screen.getByRole('button', { name: 'volver a en vivo' })).toHaveTextContent(/^● volver a en vivo$/);
  });

  it('writes west as O in Spanish: `mirar al NO` (R238, FR-I18N-4 as amended, D-1328)', () => {
    const northwest: Pass = { ...pass, track: pass.track.map((point) => ({ ...point, azDeg: 315 })) };
    const { unmount } = render(element({ strip: { kind: 'up', pass: northwest }, t: DURING }));
    expect(line().textContent).toBe(`Up now  ISS · sets ${SET} · look NW`);
    unmount();
    render(element({ strip: { kind: 'up', pass: northwest }, t: DURING }, 'es'));
    expect(line().textContent).toMatch(/· se pone \S+ · mirar al NO$/);
  });
});

describe('the rail head’s word (FR-REV-14)', () => {
  const indicator = (over: { held: boolean; offset?: string | null }, locale: Locale = 'en') => (
    <I18nProvider locale={locale}>
      <StateIndicator {...over} />
    </I18nProvider>
  );

  it('FR-REV-14: playing off real time: no held, the offset; paused: held', () => {
    const { rerender } = render(indicator({ held: true, offset: '+2 h 10 min' }));
    expect(screen.getByTestId('live-indicator')).toHaveAttribute('data-playing', 'true');
    expect(screen.getByTestId('live-indicator')).not.toHaveTextContent('held');
    expect(screen.getByTestId('live-state-offset')).toHaveTextContent('+2 h 10 min');
    rerender(indicator({ held: true, offset: '+2 h 10 min' }, 'es'));
    expect(screen.getByTestId('live-indicator')).not.toHaveTextContent('fijado');
    rerender(indicator({ held: true }, 'es'));
    expect(screen.getByTestId('live-state-word')).toHaveTextContent(/^fijado$/);
    rerender(indicator({ held: true }));
    expect(screen.getByTestId('live-state-word')).toHaveTextContent(/^held$/);
    expect(screen.queryByTestId('live-state-offset')).toBeNull();
  });
});
