import { useId, useLayoutEffect, useRef, type FocusEvent, type ReactNode } from 'react';
import { useT } from '../../../../i18n/useT';
import type { Speed } from '../../../../lib/playback';
import type { SkyBand } from '../../../../lib/timeStripe';
import type { EpochMs, HourlyCloud, Pass } from '../../../../model';
import { TimeReadout } from '../../live/TimeReadout';
import { SectionHeading } from '../../primitives/SectionHeading';
import { TextButton } from '../../primitives/TextButton';
import { PlaybackControls } from './PlaybackControls';
import { StripeOverview } from './StripeOverview';
import styles from './TimeControl.module.css';
import { TimeStripe } from './TimeStripe';
import type { Playback } from './usePlayback';

/**
 * R187 (FR-WIDE-4, FR-WIDE-8, D-1100): the desk's one time control, the rail's `Time` row on the live page, the stars
 * page and the pass detail — the overview while watching; while scrubbing the time row (the readout and the playback
 * row), the overview, the stripe; then the page's own row (`under`); all under the `Time` heading, over `playback`.
 * It does not know which page it is on: what each page adds is `under`, and what it draws is the props.
 *
 * R236 (FR-REV-13, D-1356): at real time the group holds the playback row too, `❚❚ pause` and the speeds with `1×`
 * pressed, so a desk reader pauses the live sky from `Time`; a speed other than 1× plays on from now at it. It cannot
 * keep the row in place across the states, so the focused control is found again in the new tree.
 */
export interface TimeControlProps {
  playback: Playback;
  passes: readonly Pass[];
  bands: readonly SkyBand[];
  /** Real time, for the readout's offset. */
  now: EpochMs;
  timeZone: string | null;
  /** FR-WIDE-8: the forecast's hours for the cloud band, where the place has one. */
  clouds?: readonly HourlyCloud[] | undefined;
  /** The page's own row under the rest: the live page's steps, the stars page's day steps. */
  under?: ReactNode;
  /** FR-WIDE-4: a `[ now ]` row last while the instant is held, where the page has no way back of its own (the live page's is its head's). */
  withNow?: boolean;
}

export function TimeControl({ playback, passes, bands, now, timeZone, clouds, under, withNow = false }: TimeControlProps) {
  const m = useT();
  const headingId = useId();
  const heading = <SectionHeading id={headingId}>{m.skyView.time}</SectionHeading>;
  const { t, span } = playback;
  const scrubbing = !playback.realTime;
  const speed = playback.playing ? playback.speed : null;
  /*
   * The overview moves from the group's head into the scrub block as the state changes, so it is a new element: a
   * reader stepping it with the arrow keys — which is how a key enters scrubbing — would lose focus at the first key.
   * The row remembers that it held focus, and the new one takes it back (R78's rule, moved here with the row). R236: the
   * playback row moves the same way, so a row names in `data-refocus` the control that takes the focus back.
   */
  const focused = useRef<string | null>(null);
  useLayoutEffect(() => {
    if (focused.current === null || (document.activeElement !== null && document.activeElement !== document.body)) return;
    document.querySelector<HTMLElement | SVGElement>(`[data-testid="${focused.current}"]`)?.focus();
  }, [scrubbing]);
  const focusEvents = {
    onFocus: (event: FocusEvent) => {
      focused.current = (event.target as Element).closest('[data-refocus]')?.getAttribute('data-refocus') ?? null;
    },
    onBlur: () => {
      focused.current = null;
    },
  };
  const overview = (
    <div
      className={styles.overviewRow}
      data-testid="overview-row"
      data-refocus="stripe-overview"
    >
      <StripeOverview span={span} passes={passes} bands={bands} t={t} timeZone={timeZone} speed={speed} onScrub={playback.scrub} clouds={clouds} />
    </div>
  );
  // R236 (FR-REV-13): at real time 1× is what runs, so another speed is a play from now at it, and a pause keeps the
  // 1× the row showed pressed (unsaved), so play resumes at it rather than at the saved speed.
  const onSpeed = (next: Speed) => {
    playback.setSpeed(next);
    if (!scrubbing && next !== 1) playback.play();
  };
  const onPause = () => {
    playback.pause(undefined, scrubbing ? undefined : 1);
  };
  const controls = (
    <div className={styles.timeRow} data-testid="playback-row" data-refocus="live-play">
      <PlaybackControls playing={playback.playing} speed={playback.speed} watching={playback.watching} onPlay={playback.play} onPause={onPause} onSpeed={onSpeed} />
    </div>
  );
  if (!scrubbing) {
    return (
      <section className={styles.time} aria-labelledby={headingId} data-testid="time-control" data-state="watching" {...focusEvents}>
        {heading}
        {overview}
        {controls}
        {under}
      </section>
    );
  }
  return (
    <section className={styles.time} aria-labelledby={headingId} data-testid="time-control" data-state="scrubbing" {...focusEvents}>
      {heading}
      <div className={styles.block} data-testid="stripe-block" data-placement="under">
        <div className={styles.timeRow} data-testid="time-row">
          <TimeReadout t={t} now={now} timeZone={timeZone} />
          {controls}
        </div>
        {overview}
        <TimeStripe span={span} passes={passes} bands={bands} t={t} timeZone={timeZone} speed={speed} onScrub={playback.scrub} clouds={clouds} />
        {under}
        {withNow && (
          <div className={styles.nowRow} data-testid="time-now-row">
            <TextButton className="target" label={m.skyView.now} data-testid="time-now" onClick={() => playback.toNow()} />
          </div>
        )}
      </div>
    </section>
  );
}
