import { useT } from '../../../../i18n/useT';
import { isSpeed, SPEEDS, type Speed } from '../../../../lib/playback';
import { useLayoutMode } from '../../../hooks/useLayoutMode';
import { OptionToggle } from '../../primitives/OptionToggle';
import { TextButton } from '../../primitives/TextButton';
import { ToggleGroup } from '../../primitives/ToggleGroup';
import styles from './PlaybackControls.module.css';

/**
 * R33 (FR-LIVE-5, FR-LIVE-6, US-15 AC4, AC6): the playback row under the
 * stripe. Play or pause, `Now` — back to real time, disabled while the page
 * already shows it — and the four speeds. Pure display: the page owns the
 * state.
 *
 * R48 (FR-LIVE-7 as amended, FR-COMP-4, D-245): on compact the row is one of
 * the page's two control rows and must fit 36 cells, so the
 * speeds are a group where the chosen one is bracketed, `1× [60×] 600×
 * 3600×` — the state in the characters (FR-X-5), 19 cells where the `[x]`
 * form was 33. Wide keeps the `[x]` toggle. R213 (FR-STRIP-6): play and pause
 * are one button, `▶ play` / `❚❚ pause`, named by the word. The hidden-objects
 * toggle moved to the actions row (`HiddenToggle`, below), which is the other
 * control row.
 *
 * R77 (FR-WATCH-1, FR-LIVE-5 as amended v2.0): the row is the scrubbing
 * state's alone, and `Now` has left it — `[ back to live ]` is that action
 * under a name that says where it goes, and it is the next-pass strip's
 * (R213, FR-STRIP-3) rather than beside play.
 *
 * R104 (FR-DS-4, D-705): the actions are `TextButton`s, the two speed rows
 * are one `ToggleGroup` in its `tight` and `check` marks, and the
 * hidden-objects toggle is an `OptionToggle` standing alone; this file keeps
 * its names, its copy and its test ids, and its own bracket CSS is gone.
 *
 * R145 (FR-TONIGHT-6): the playback row is wide's alone — the compact page plays from
 * `TimeTaps` at the automatic rate — so R48's glyphs and bracketed speeds left it.
 *
 * R213 (FR-STRIP-6): play and pause are one button, `▶ play` / `❚❚ pause`, named by its word. `[ back to live ]`
 * is the next-pass strip's last button now (FR-STRIP-3).
 */
export interface PlaybackControlsProps {
  playing: boolean;
  /** The speed running. */
  speed: number;
  /**
   * R235 (FR-STRIP-2, D-1327): a watch loop runs at its own rate, so no option is pressed — even where that rate is
   * 1× or 60× — and a press on any of them, the one equal to the rate included, leaves the loop at that speed.
   */
  watching?: boolean;
  onPlay: () => void;
  onPause: () => void;
  onSpeed: (speed: Speed) => void;
}

export function PlaybackControls({ playing, speed, watching = false, onPlay, onPause, onSpeed }: PlaybackControlsProps) {
  const t = useT();
  const playWord = playing ? t.live.pause : t.live.play;
  const speeds = (
    <ToggleGroup
      name={t.live.speedGroup}
      options={SPEEDS.map((value) => ({ value: String(value), label: t.live.speed(value) }))}
      value={watching ? '' : String(speed)}
      onChange={(value) => {
        const next = Number(value);
        if (isSpeed(next)) onSpeed(next);
      }}
      gap="none"
    />
  );
  return (
    <div className={styles.controls} role="group" aria-label={t.live.playback} data-testid="playback-controls">
      <TextButton label={playing ? t.live.pauseButton : t.live.playButton} data-testid="live-play" data-playing={playing} aria-label={playWord} onClick={playing ? onPause : onPlay} />
      {speeds}
    </div>
  );
}

/**
 * R77 (FR-WATCH-1 a, D-446): `[ scrub the night ]`, the way into the scrubbing
 * state from watching. It is FR-LIVE-5's pause at now: the page holds the
 * instant of the tap, so the first frame held is the last one watched. Wide's
 * alone since R145: FR-TONIGHT-6 took compact's `[ scrub ]` off the page.
 */
export function ScrubButton({ onScrub }: { onScrub: () => void }) {
  const t = useT();
  return <TextButton label={t.live.scrubWide} data-testid="live-scrub" onClick={onScrub} />;
}

/**
 * FR-LIVE-6's toggle: a pressed button, filled while on like the other
 * options (FR-X-5, FR-CTRL-2). R48: one word on compact ("Hidden") under the full
 * accessible name — in the list panel's head since R144 (D-905).
 */
export function HiddenToggle({ hidden, onToggle }: { hidden: boolean; onToggle: () => void }) {
  const t = useT();
  const compact = useLayoutMode() === 'compact';
  return <OptionToggle label={compact ? t.live.hiddenShort : t.live.hiddenToggle} pressed={hidden} alone data-testid="live-hidden-toggle" aria-label={t.live.hiddenToggle} onPress={onToggle} />;
}
