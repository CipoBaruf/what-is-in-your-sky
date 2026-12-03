import { Fragment, useLayoutEffect, useRef } from 'react';
import { useLocale, useT } from '../../../i18n/useT';
import type { ContextParts } from '../../../lib/contextLine';
import { heldOffset } from '../../../lib/playback';
import { formatClock, formatCountdown, formatShortClock } from '../../../lib/timeFormat';
import type { Messages } from '../../../i18n/messages';
import type { EpochMs, Locale } from '../../../model';
import { VisuallyHidden } from '../primitives/VisuallyHidden';
import styles from './ShownTime.module.css';

/**
 * R143 (FR-TONIGHT-7, D-903): the compact live page's headline — the shown time at the headline size, `HH:MM` in
 * the observer's zone (`HH:MM:SS` while `t` is real time, the zone spoken and not drawn, as the conditions line
 * did). R213 (FR-STRIP-6): the time line ends with `● live` in the accent on real time, otherwise with the offset
 * from it, `+2 h 10 min` or `−35 min`.
 *
 * Not a live region: at 600× it changes every frame.
 */
export interface ShownTimeProps {
  /** The shown instant, `usePlayback`'s `t`. */
  t: EpochMs;
  /** `usePlayback`'s `realTime`: the page watches real time and holds nothing (D-911). */
  realTime: boolean;
  /** The real clock the offset is measured from, `usePlayback`'s `realNow`. */
  now: EpochMs;
  /**
   * The clock the time is read from while on real time, with its seconds: a 1 s clock, so `HH:MM:SS` ticks each
   * second and not in `realNow`'s 10 s steps. Off real time the time is `t`'s.
   */
  clock: EpochMs;
  timeZone: string | null;
}

/** The time as drawn (with its zone after a space, which the component speaks and does not draw) and the line's end. */
function headline(m: Messages, locale: Locale, { t, realTime, now, clock, timeZone }: ShownTimeProps): { time: string; end: string } {
  return realTime
    ? { time: formatClock(clock, timeZone, locale), end: m.live.state.live }
    : { time: formatShortClock(t, timeZone, locale, true), end: m.live.heldOffset(heldOffset(t, now)) };
}

/** The headline as one string — the time and the line's end — for the time track's value text (FR-TONIGHT-3, D-900). */
export function shownTimeText(m: Messages, locale: Locale, props: ShownTimeProps): string {
  const { time, end } = headline(m, locale, props);
  return `${time} ${end}`;
}

export function ShownTime(props: ShownTimeProps) {
  const m = useT();
  const locale = useLocale();
  const { time, end } = headline(m, locale, props);
  const kind = props.realTime ? 'now' : props.t < props.now ? 'behind' : 'ahead';
  const split = time.indexOf(' ');
  return (
    <p className={styles.headline} data-testid="shown-time">
      <VisuallyHidden>{`${m.live.shownTime}: `}</VisuallyHidden>
      <time className={styles.clock} dateTime={new Date(props.realTime ? props.clock : props.t).toISOString()}>
        {time.slice(0, split)}
        <VisuallyHidden>{time.slice(split)}</VisuallyHidden>
      </time>{' '}
      <span className={styles.chip} data-kind={kind} data-testid="shown-chip">
        {props.realTime ? `● ${end}` : end}
      </span>
    </p>
  );
}

/**
 * R213 (FR-DARK-3): the daytime line while the Sun is above 0° — on wide under the strip (D-1270), on compact in the
 * sky's box over the strip (R232, D-1325).
 */
export function DaytimeLine({ fit = false }: { fit?: boolean }) {
  const text = useT().live.daytime;
  const ref = useRef<HTMLParagraphElement>(null);
  /*
   * R232 (D-1325): on the phone's overlay (`fit`) the line breaks only between its two clauses, as `SkyHint`'s does
   * (D-981), and once broken (`data-wrapped`) its surface is the wider clause's, not the row's. Measured again on a
   * resize and once the fonts are in; never on the line's own size, which the mark changes.
   */
  useLayoutEffect(() => {
    const p = ref.current;
    if (!fit || p === null) return;
    const measure = (): void => {
      p.removeAttribute('data-wrapped');
      const row = parseFloat(getComputedStyle(p).lineHeight);
      if (Number.isFinite(row) && row > 0 && p.getBoundingClientRect().height > row * 1.5) p.setAttribute('data-wrapped', '');
    };
    measure();
    let live = true;
    void document.fonts?.ready.then(() => {
      if (live) measure();
    });
    window.addEventListener('resize', measure);
    return () => {
      live = false;
      window.removeEventListener('resize', measure);
    };
  }, [fit, text]);
  const clauses = text.split(DAYTIME_SEPARATOR);
  return (
    <p ref={ref} className={styles.daytime} data-testid="daytime-line" {...(fit ? { 'data-fit': '' } : {})}>
      {fit
        ? clauses.map((clause, i) =>
            i < clauses.length - 1 ? (
              <Fragment key={clause}>
                <span className={styles.clause}>{`${clause}${DAYTIME_SEPARATOR.trimEnd()}`}</span>{' '}
              </Fragment>
            ) : (
              <span key={clause} className={styles.clause}>
                {clause}
              </span>
            ),
          )
        : text}
    </p>
  );
}

/** The daytime line's clause break, `De día · los satélites…`. */
const DAYTIME_SEPARATOR = ' · ';

/**
 * R143 (FR-TONIGHT-7): the context line under the headline, one line at `--small`. The parts are `contextLine`'s;
 * a pass's name gives way first (it ellipsises) so what it does next always shows. R232 (FR-DARK-3 as amended,
 * D-1325): no sky word — the line opens on the clouds; the daytime line is the overlay's on compact. An abbreviated cloud word
 * (`S/d`) is drawn and its whole form said (FR-COMP-7).
 */
export interface ContextLineProps {
  parts: ContextParts;
  timeZone: string | null;
}

export function ContextLine({ parts, timeZone }: ContextLineProps) {
  const m = useT();
  const locale = useLocale();
  const words = m.live.context;
  if (parts.kind === 'up') {
    const tail = words.up({ event: parts.event, point: parts.point, countdown: formatCountdown(parts.inMs) });
    return (
      <p className={styles.context} data-testid="context-line" data-kind="up">
        <span className={styles.name}>{parts.name}</span>
        <span className={styles.tail}>
          {words.separator}
          {tail}
        </span>
      </p>
    );
  }
  if (parts.kind === 'none') {
    return (
      <p className={styles.context} data-testid="context-line" data-kind="none" data-reason={parts.reason}>
        {parts.reason === 'span' ? words.noneSpan : words.noneTonight}
      </p>
    );
  }
  const cloud = words.cloudWord[parts.cloud];
  const next = formatShortClock(parts.nextAt, timeZone, locale);
  const drawn = words.sky({ cloud, next });
  const spoken = m.live.cloudSpoken[parts.cloud];
  return (
    <p className={styles.context} data-testid="context-line" data-kind="sky">
      {spoken.toLowerCase() === cloud.toLowerCase() ? (
        drawn
      ) : (
        <>
          <span aria-hidden="true">{drawn}</span>
          <VisuallyHidden>{words.sky({ cloud: spoken, next })}</VisuallyHidden>
        </>
      )}
    </p>
  );
}
