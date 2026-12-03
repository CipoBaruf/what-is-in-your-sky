import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * R238 (D-1328): a point the reader sees comes from `compassPoint`, which
 * writes it in the active language, so a `'W'` literal used as a point
 * outside `compass.ts` is the Spanish `O` going missing. Tests are exempt:
 * they assert what English draws.
 */
const SRC = join(__dirname, '..');

/** Files whose `'W'` is not a compass point: the coordinate field's hemisphere letter (`34.6 S, 58.4 W`). */
const NOT_A_POINT = new Set(['ui/components/location/CoordsInput.tsx']);

function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sources(path);
    return /\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

describe('compass point literals', () => {
  it("has no 'W' point literal outside compass.ts (nor any other point with a W)", () => {
    const offenders = sources(SRC)
      .map((path) => relative(SRC, path).split('\\').join('/'))
      .filter((file) => file !== 'lib/compass.ts' && !NOT_A_POINT.has(file))
      .filter((file) => /(['"])(W|SW|NW|WSW|WNW|SSW|NNW)\1/.test(readFileSync(join(SRC, file), 'utf8')));
    expect(offenders).toEqual([]);
  });
});
