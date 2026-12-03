import type { CaptureScreen } from './captureSet';

/**
 * R203 (FR-OPEN-7, D-1205): the example's pages of the capture set — the pass, live and stars pages for the example,
 * at 390 and 1280. R212 (FR-LAND-1, D-1245): the home's first-visit screens left with the home; these are opened by
 * address now. `captureSet.ts` spreads them first. R227 (FR-LAND-4, D-1245): `first-live` at 1024 too and `first-sheet`, the
 * header's place line and the compact sheet's head with the example; `live-watching` and `live-sheet` show them with a place.
 */
export const FIRST_VISIT: readonly CaptureScreen[] = [
  {
    name: 'first-pass',
    widths: [390, 1280],
    themes: ['dark'],
    what: "The example's next pass opened at `#pass` (FR-OPEN-7, FR-LAND-6): at 390 the pass page over the sky with `Example: Buenos Aires, from your time zone · [ set your place ]` under its head; at 1280 the pass page with the line under the header.",
  },
  {
    name: 'first-live',
    widths: [390, 1024, 1280],
    themes: ['dark'],
    what: "The live page — on a phone the sky screen — opened for the example at `/` (FR-OPEN-7, FR-LAND-1): the example's sky, and no \"The live sky needs a place.\" At 1024 and 1280 the header's place line, `Buenos Aires · example` and `[ change ]` (FR-LAND-4, D-1245); `live-watching` is the same header with a place.",
  },
  {
    name: 'first-sheet',
    widths: [390],
    themes: ['dark'],
    what: "The compact live page for the example with `[ controls ]` pressed (FR-LAND-4, D-1245): the sheet's head, its one line `Buenos Aires · example` with `[ change ]` and the `×` (R232: the page links left for the header); `live-sheet` is the same head with a place.",
  },
];
