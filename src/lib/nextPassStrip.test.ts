/** R213 (FR-STRIP-1, FR-STRIP-2; D-1232): the strip's one pure function and the instant `▶ watch` lands on. */
import { describe, expect, it } from 'vitest';
import type { Pass } from '../model';
import { nextEventCandidates } from './faint';
import { LIVE_WINDOW_MS } from './livePasses';
import { isNoEvent, nextEvent } from './nextEvent';
import { nextPassStrip, watchInstant } from './nextPassStrip';

const NOW = Date.UTC(2026, 10, 21, 15, 0);
const MIN = 60_000;
const pass = (startMin: number, minutes = 6) => ({ start: { t: NOW + startMin * MIN }, end: { t: NOW + (startMin + minutes) * MIN } });
const at = (passes: ReturnType<typeof pass>[], shownMin = 0) => nextPassStrip({ passes, shownMs: NOW + shownMin * MIN, nowMs: NOW });

describe('nextPassStrip (FR-STRIP-1)', () => {
  it('FR-STRIP-1: next is the first rise after the shown instant, whatever the list order', () => {
    const passes = [pass(300), pass(70), pass(-30)];
    expect(at(passes)).toEqual({ kind: 'next', pass: passes[1] });
    expect(at(passes, 80)).toEqual({ kind: 'next', pass: passes[0] });
  });

  it('FR-STRIP-1: up from the rise to the set, both ends included, the first risen of two', () => {
    const [first, second] = [pass(10), pass(12)];
    expect(at([first], 10)).toEqual({ kind: 'up', pass: first });
    expect(at([first], 16)).toEqual({ kind: 'up', pass: first });
    expect(at([second, first], 13)).toEqual({ kind: 'up', pass: first });
    expect(at([first, second], 17)).toEqual({ kind: 'up', pass: second });
  });

  it('FR-STRIP-1: a pass up comes before one still to rise', () => {
    const passes = [pass(2), pass(-1)];
    expect(at(passes)).toEqual({ kind: 'up', pass: passes[1] });
  });

  it('FR-STRIP-1: none with nothing left, and the span is 24 h from real time, not from the shown instant', () => {
    const day = LIVE_WINDOW_MS / MIN;
    expect(at([])).toEqual({ kind: 'none' });
    expect(at([pass(-30)])).toEqual({ kind: 'none' });
    expect(at([pass(day)])).toMatchObject({ kind: 'next' });
    expect(at([pass(day + 1)])).toEqual({ kind: 'none' });
    expect(at([pass(day + 1)], 60)).toEqual({ kind: 'none' });
  });
});

describe('nextPassStrip (FR-REV-4)', () => {
  const rated = (id: string, startMin: number, peakMagnitude: number, noradId = 1) => ({ ...pass(startMin), id, noradId, peakMagnitude, moonGlare: { glare: false, separationDeg: 90 } });
  const ISS = 25544;
  const faint = (showFaint: boolean) => ({ showFaint, isIss: (id: number) => id === ISS });

  it('FR-REV-4: a faint pass before a bright one: the strip names the bright one, and the faint one once faint passes are shown', () => {
    const passes = [rated('dim', 30, 4.2), rated('bright', 90, 1.0)];
    const strip = (showFaint: boolean) => nextPassStrip({ passes, shownMs: NOW, nowMs: NOW, faint: faint(showFaint) });
    expect(strip(false)).toEqual({ kind: 'next', pass: passes[1] });
    expect(strip(true)).toEqual({ kind: 'next', pass: passes[0] });
    // Up at the shown instant, the same rule.
    expect(nextPassStrip({ passes, shownMs: NOW + 31 * MIN, nowMs: NOW, faint: faint(false) })).toEqual({ kind: 'next', pass: passes[1] });
  });

  it('FR-REV-4 (FR-FAINT-1): an ISS pass is never faint', () => {
    const passes = [rated('iss', 30, 4.2, ISS), rated('bright', 90, 1.0)];
    expect(nextPassStrip({ passes, shownMs: NOW, nowMs: NOW, faint: faint(false) })).toEqual({ kind: 'next', pass: passes[0] });
  });

  it('D-1374: the strip and the next-event block name the same pass, the faint ones hidden or shown', () => {
    const full = (id: string, startMin: number, peakMagnitude: number) => {
      const p = rated(id, startMin, peakMagnitude);
      return { ...p, peak: { t: p.start.t + 3 * MIN } } as unknown as Pass;
    };
    const passes = [full('dim', 30, 4.5), full('bright', 90, 2.0)];
    for (const showFaint of [false, true]) {
      const strip = nextPassStrip({ passes, shownMs: NOW, nowMs: NOW, faint: faint(showFaint) });
      const block = nextEvent(nextEventCandidates(passes, { ...faint(showFaint), openId: null }), NOW);
      expect(strip.kind).toBe('next');
      expect(isNoEvent(block) ? null : block.pass.id).toBe(strip.kind === 'none' ? null : strip.pass.id);
      expect(strip.kind === 'none' ? null : strip.pass.id).toBe(showFaint ? 'dim' : 'bright');
    }
  });
});

describe('watchInstant (FR-STRIP-2)', () => {
  it('FR-STRIP-2: is a minute before the rise', () => {
    expect(watchInstant(pass(70))).toBe(NOW + 69 * MIN);
  });
});
