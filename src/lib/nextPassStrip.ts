import type { EpochMs, NoradId, Pass } from '../model';
import { isFaint } from './faint';
import { LIVE_WINDOW_MS } from './livePasses';
import { passUp, type PassTimes } from './playback';
import { TONIGHT_LEAD_MS } from './tonightJump';

/**
 * R213 (FR-STRIP-1..3, D-1232): what the next-pass strip says at the shown instant. `passes` are the visible ones;
 * the span is FR-LIVE-2's, from real time, so a scrub never brings in a pass the page does not draw.
 */
export type NextPassStrip<P extends PassTimes = PassTimes> = { kind: 'next' | 'up'; pass: P } | { kind: 'none' };

/** R229 (D-1323): the widest the compact strip draws a name, in cells, before its ellipsis (FR-STRIP-1 as amended). */
export const STRIP_NAME_MAX_CH = 14;

/** R229 (FR-REV-4, D-1323): what the list reads too — the faint switch, and the ISS, which is never faint. */
export interface StripFaint {
  showFaint: boolean;
  isIss: (noradId: NoradId) => boolean;
}

/** The facts FR-FAINT-1 reads off a pass. */
type FaintFacts = Pick<Pass, 'id' | 'noradId' | 'peakMagnitude' | 'moonGlare'>;

/**
 * FR-REV-4: with `faint`, a faint pass is skipped unless the faint ones are shown, so the strip never offers a pass
 * the list hides. The list's other two exemptions (the next-event pass, the open pass) are not the strip's to read:
 * exempting the next-event pass would make the strip name the first pass whatever its figures, which FR-REV-4's
 * verification rules out. So a faint pass the list shows at its head only as the next-event pass (FR-FAINT-1) is
 * one the strip skips; D-1323's "never disagree" holds for every other pass (see sdd-run/R229.fix.md).
 */
export function nextPassStrip<P extends PassTimes & Partial<FaintFacts>>({
  passes,
  shownMs,
  nowMs,
  faint,
}: {
  passes: readonly P[];
  shownMs: EpochMs;
  nowMs: EpochMs;
  faint?: StripFaint;
}): NextPassStrip<P> {
  let up: P | null = null;
  let next: P | null = null;
  for (const pass of passes) {
    if (faint !== undefined && !faint.showFaint && hidden(pass, faint)) continue;
    const start = pass.start.t;
    if (passUp(pass, shownMs)) {
      if (up === null || start < up.start.t) up = pass;
    } else if (start > shownMs && start <= nowMs + LIVE_WINDOW_MS) {
      if (next === null || start < next.start.t) next = pass;
    }
  }
  if (up !== null) return { kind: 'up', pass: up };
  return next === null ? { kind: 'none' } : { kind: 'next', pass: next };
}

function hidden(pass: Partial<FaintFacts>, faint: StripFaint): boolean {
  if (pass.peakMagnitude === undefined || pass.moonGlare === undefined || pass.noradId === undefined || pass.id === undefined) return false;
  return isFaint(pass as Pass, { isIss: faint.isIss, nextEventId: null, openId: null });
}

/** FR-STRIP-2: where `▶ watch` lands; the playback clamps it to the span, so never before now. */
export function watchInstant(pass: PassTimes): EpochMs {
  return pass.start.t - TONIGHT_LEAD_MS;
}
