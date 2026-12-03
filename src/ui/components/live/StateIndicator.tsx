import { useT } from '../../../i18n/useT';
import { Mark } from '../mark/Mark';
import { VisuallyHidden } from '../primitives/VisuallyHidden';
import styles from './StateIndicator.module.css';

/** FR-WATCH-2: the mark at the `header32` tier, one text row tall. */
export const INDICATOR_MARK_PX = 24;

/**
 * R77 (FR-WATCH-2, FR-MARK-5 b and c, US-27 AC4): the live page's state
 * indicator — the mark and the word beside it. Watching, the bead runs in
 * `--accent` and the word is `live`; scrubbing, it stands still in `--warn`
 * and the word is `held`. The word is always there, so the state is never
 * colour or motion alone (FR-X-5), and under reduced motion — where the bead
 * never moves — it is what says which state this is. The mark itself is
 * `aria-hidden`; the word is a status, so the change is announced.
 *
 * R149 (FR-FULL-2, FR-FLOW-17's rule): wide's alone since v2.8 — the compact page's mark-only form (R144's
 * `word={false}`) left with its top row.
 *
 * R213 (FR-STRIP-6): live, the word drawn is the time line's `● live` beside this mark, so here it is only said.
 *
 * R229 (FR-REV-14): `held` means paused. Off real time with `offset` (a pass playing), the word is the offset, as
 * the time line writes it, in `--fg-dim` and outside the status, which it would flood; the bead runs. `data-state`
 * stays `held` off real time either way, the page's state (FR-WATCH-1).
 */
export function StateIndicator({ held, offset = null }: { held: boolean; offset?: string | null }) {
  const t = useT();
  const playing = held && offset !== null;
  return (
    <span className={styles.indicator} data-testid="live-indicator" data-state={held ? 'held' : 'live'} data-playing={playing}>
      <Mark tier="header32" sizePx={INDICATOR_MARK_PX} running={!held || playing} tone={held ? 'warn' : 'accent'} />
      <span role="status" className={styles.word} data-testid="live-state-word">
        {playing ? null : held ? t.live.state.held : <VisuallyHidden>{t.live.state.live}</VisuallyHidden>}
      </span>
      {playing && (
        <span className={styles.offset} data-testid="live-state-offset">
          {offset}
        </span>
      )}
    </span>
  );
}
