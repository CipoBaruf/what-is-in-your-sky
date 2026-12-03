import { useId } from 'react';
import type { Messages } from '../../../i18n/messages';
import { useLocale, useT } from '../../../i18n/useT';
import { CLEAR_BELOW_PCT, OBSCURED_ABOVE_PCT } from '../../../lib/cloudVerdict';
import { formatClock, formatDate } from '../../../lib/timeFormat';
import type { CloudVerdict, EpochMs, Locale } from '../../../model';
import { Tag, type TagProps } from '../primitives/Tag';
import styles from './CloudBadge.module.css';

/**
 * US-7 AC2/AC3, FR-WX-3: the three-state cloud indicator (plus `unknown`,
 * US-7 AC4) with a tooltip that states the thresholds, the effective cloud
 * figure, the provider and when the forecast was fetched. The badge is
 * focusable so the tooltip opens from the keyboard too (FR-X-5); the tooltip
 * is the badge's accessible description. R12: the tooltip is a box overlaid
 * under the badge (see the module CSS), opened by hover, focus or a tap.
 */
export interface CloudBadgeProps {
  verdict: CloudVerdict;
  /** Provider and fetch time of the snapshot behind the verdict; null when there is no forecast. */
  forecast: { provider: string; fetchedAt: EpochMs } | null;
  timeZone: string | null;
  /** The instant the verdict is for, as it reads in the tooltip: "at the pass peak", "right now". */
  moment: string;
  /**
   * R81 (FR-FIRST-9, FR-FIRST-10): `word` is the home's form — the verdict's word alone in its colour
   * (`Clear`), unbracketed, with the percentage and the source still in the tooltip (US-7 AC3).
   * R234 (FR-REV-5): `tag` is a pass card's form — the state's short word as a `Tag` in its tone (`[obscured]`).
   */
  form?: 'badge' | 'word' | 'tag';
  /** The `word` form's text in place of the state's word: `Variable` for a night whose cloud changes more than once (D-1028). */
  word?: string | undefined;
  /**
   * R84 (FR-FIRST-10 as amended v2.1, D-548): text inside a control, as on a pass card whose whole box opens
   * the pass — not a tab stop and not a pointer target of its own. The tooltip stays its description.
   */
  asText?: boolean;
}

/** The badge's tag in its state's ink, the word form's colours (below, the stylesheet). */
const TONE: Record<CloudVerdict['state'], TagProps['tone']> = { clear: 'ok', partly: 'warn', obscured: 'danger', unknown: 'dim' };

/** FR-I18N-6: a provider's name is its own in every language; only the display casing is ours. */
const PROVIDER_NAMES: Record<string, string> = { 'open-meteo': 'Open-Meteo' };

const percent = (pct: number | null): string | null => (pct === null ? null : String(Math.round(pct)));

/** "Clear, 12 % cloud" / "Weather unknown". */
export function badgeText(verdict: CloudVerdict, t: Messages): string {
  return t.weather.badge({ state: verdict.state, percent: percent(verdict.effectivePct) });
}

export function tooltipText(verdict: CloudVerdict, forecast: CloudBadgeProps['forecast'], timeZone: string | null, moment: string, t: Messages, locale: Locale): string {
  const head = t.weather.tooltipHead({ percent: percent(verdict.effectivePct), moment });
  const thresholds = t.weather.thresholds({ clear: String(CLEAR_BELOW_PCT), obscured: String(OBSCURED_ABOVE_PCT) });
  const source = forecast
    ? t.weather.source({
        provider: PROVIDER_NAMES[forecast.provider] ?? forecast.provider,
        fetched: t.passes.stamp({ date: formatDate(forecast.fetchedAt, timeZone, locale), time: formatClock(forecast.fetchedAt, timeZone, locale) }),
      })
    : t.weather.noForecast;
  return `${head} ${thresholds} ${source}`;
}

export function CloudBadge({ verdict, forecast, timeZone, moment, form = 'badge', word, asText = false }: CloudBadgeProps) {
  const t = useT();
  const locale = useLocale();
  const tipId = useId();
  return (
    <span className={styles.wrap}>
      <span
        className={`${asText ? styles.text : 'inline-control'} ${styles.badge}`}
        data-state={verdict.state}
        {...(asText ? {} : { tabIndex: 0 })}
        aria-describedby={tipId}
      >
        {/* R224 (FR-CTRL-14, D-1229): the badge's brackets are a `Tag`'s, in the state's tone. */}
        {form === 'word' ? (
          (word ?? t.weather.state[verdict.state])
        ) : (
          <Tag tone={TONE[verdict.state]} data-testid="cloud-tag">
            {form === 'tag' ? t.weather.tag[verdict.state] : badgeText(verdict, t)}
          </Tag>
        )}
      </span>
      <span role="tooltip" id={tipId} className={styles.tip}>
        {/* The tooltip's lead, a dim tag the eye reads and the description leaves out (it was CSS content, in English only). */}
        <Tag tone="dim" aria-hidden="true">
          {t.live.cloudLabel}
        </Tag>{' '}
        {tooltipText(verdict, forecast, timeZone, moment, t, locale)}
      </span>
    </span>
  );
}
