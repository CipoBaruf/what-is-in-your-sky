import { afterEach, describe, expect, it } from 'vitest';
import { COMPASS_POINTS, compassId, compassLabel, compassPoint, normalizeAzimuthDeg, setCompassLanguage } from './compass';

describe('compassPoint', () => {
  it('has the sixteen points in clockwise order from north', () => {
    expect(COMPASS_POINTS).toHaveLength(16);
    expect(COMPASS_POINTS[0]).toBe('N');
    expect(COMPASS_POINTS[4]).toBe('E');
    expect(COMPASS_POINTS[8]).toBe('S');
    expect(COMPASS_POINTS[12]).toBe('W');
  });

  it('handles the boundaries stated in TASKS R3', () => {
    expect(compassPoint(11.24)).toBe('N');
    expect(compassPoint(11.25)).toBe('NNE');
    expect(compassPoint(359.9)).toBe('N');
  });

  it('maps each exact bearing to its own point', () => {
    COMPASS_POINTS.forEach((point, i) => {
      expect(compassPoint(i * 22.5)).toBe(point);
    });
  });

  it('maps the cardinal and intercardinal directions', () => {
    expect(compassPoint(0)).toBe('N');
    expect(compassPoint(90)).toBe('E');
    expect(compassPoint(180)).toBe('S');
    expect(compassPoint(270)).toBe('W');
    expect(compassPoint(45)).toBe('NE');
    expect(compassPoint(225)).toBe('SW');
    expect(compassPoint(53.33)).toBe('NE'); // the R1 golden pass peak
  });

  it('normalises bearings outside [0, 360)', () => {
    expect(compassPoint(360)).toBe('N');
    expect(compassPoint(-10)).toBe('N');
    expect(compassPoint(-90)).toBe('W');
    expect(compassPoint(450)).toBe('E');
    expect(normalizeAzimuthDeg(-0.5)).toBeCloseTo(359.5, 9);
  });

  it('rejects non-finite input', () => {
    expect(() => compassPoint(Number.NaN)).toThrow(RangeError);
  });
});

// R238 (FR-I18N-4 as amended, D-1328): Spanish writes west as O.
describe('compassPoint per language', () => {
  afterEach(() => {
    setCompassLanguage('en');
  });

  const EN = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  const ES = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSO', 'SO', 'OSO', 'O', 'ONO', 'NO', 'NNO'];

  for (const [lang, table] of [['en', EN], ['es', ES]] as const) {
    table.forEach((point, i) => {
      it(`writes ${String(i * 22.5)}° as ${point} in ${lang}`, () => {
        setCompassLanguage(lang);
        expect(compassPoint(i * 22.5)).toBe(point);
        expect(compassPoint(i * 22.5 + 11)).toBe(point);
        expect(compassLabel(COMPASS_POINTS[i] ?? 'N')).toBe(point);
        // The id is the same in both languages: the spelled-out names and the anchors key on it.
        expect(compassId(i * 22.5)).toBe(EN[i]);
      });
    });
  }

  it('goes back to English letters on a switch back', () => {
    setCompassLanguage('es');
    expect(compassPoint(247.5)).toBe('OSO');
    setCompassLanguage('en');
    expect(compassPoint(247.5)).toBe('WSW');
  });
});
