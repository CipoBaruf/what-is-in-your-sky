import type { Locale } from '../model';

/**
 * 16-point compass (FR-GUIDE-1, US-6 AC2). Each point owns a 22.5° sector
 * centred on its bearing, so N covers [348.75°, 11.25°).
 *
 * `COMPASS_POINTS` are the language-free ids: the spelled-out names, the
 * facing buttons and the `data-anchor` attributes key on them. What a reader
 * sees is `compassPoint`, which writes the id in the active language's
 * letters (FR-I18N-4 as amended, D-1328): Spanish writes west as `O`
 * (`OSO`, `NO`, …). The language is set once, by the code that applies it
 * (`src/i18n/useT.ts`, D-70), so no caller passes it.
 */
export const COMPASS_POINTS = [
  'N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE',
  'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW',
] as const;

export type CompassPoint = (typeof COMPASS_POINTS)[number];

const SPANISH_POINTS = [
  'N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE',
  'S', 'SSO', 'SO', 'OSO', 'O', 'ONO', 'NO', 'NNO',
] as const;

/** A point as it is written in one of the languages. */
export type CompassLabel = CompassPoint | (typeof SPANISH_POINTS)[number];

const TABLES: Record<Locale, readonly CompassLabel[]> = { en: COMPASS_POINTS, es: SPANISH_POINTS };

let table: readonly CompassLabel[] = COMPASS_POINTS;

/** D-1328: called where the language is applied, before the first render and on a change. */
export function setCompassLanguage(lang: Locale): void {
  table = TABLES[lang];
}

const SECTOR_DEG = 360 / COMPASS_POINTS.length; // 22.5

/** Normalise any bearing into [0, 360). */
export function normalizeAzimuthDeg(azDeg: number): number {
  const a = azDeg % 360;
  return a < 0 ? a + 360 : a;
}

function sectorIndex(azDeg: number, caller: string): number {
  if (!Number.isFinite(azDeg)) throw new RangeError(`${caller}: azimuth must be finite, got ${String(azDeg)}`);
  return Math.round(normalizeAzimuthDeg(azDeg) / SECTOR_DEG) % COMPASS_POINTS.length;
}

/** The language-free id of a bearing's point, for lookups (the spelled-out names). */
export function compassId(azDeg: number): CompassPoint {
  return COMPASS_POINTS[sectorIndex(azDeg, 'compassId')] ?? 'N';
}

/** The 16-point abbreviation for a bearing in degrees clockwise from north, in the active language. */
export function compassPoint(azDeg: number): CompassLabel {
  return table[sectorIndex(azDeg, 'compassPoint')] ?? 'N';
}

/** An id written in the active language (`W` → `O` in Spanish). */
export function compassLabel(point: CompassPoint): CompassLabel {
  return table[COMPASS_POINTS.indexOf(point)] ?? point;
}
