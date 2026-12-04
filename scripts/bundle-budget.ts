/**
 * PLAN §11 bundle budgets (R15): gzipped sizes of the built chunks against
 * their budgets, printed as a table after `vite build`. Never fails the
 * build (a warning, per PLAN §11): an overrun is a `::warning::` annotation
 * in CI and an exit code of 0, and the PR records an accepted overrun.
 *
 *   npm run build && npm run bundle:budget
 *
 * Chunks are classified by what the app loads; `BUDGETS` below says which
 * file each budget matches and where its number comes from.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const DIST = 'dist';

export interface Budget {
  name: string;
  match: (file: string, mainFile: string | null) => boolean;
  limitKb: number;
  /** R115 (D-749): `each` holds every matching file to the limit on its own (the service worker and its runtime); absent, the row is held by the total of the files it matches. */
  per?: 'each';
}

/**
 * The v1 budgets, re-set by R36 from the real 1.0.0 build (D-178). Until then
 * each chunk carried the ceiling PLAN §11 reserved for it while the phase was
 * still being written — main 170 KB, chart 100, worker 120, astronomy 30,
 * live 40, service worker 15 — which is the right number to plan against and
 * a useless number to regress against: the worker sat at 36 KB under a 120 KB
 * budget, so tripling it would still have passed.
 *
 * Every budget below is `measured × 1.1`, rounded up to the next 5 KB and
 * floored at 10 KB, and none of them exceeds its PLAN §11 v1 ceiling. That
 * leaves about a tenth of each chunk as headroom — enough that a legitimate
 * feature lands without ceremony, tight enough that a stray dependency shows
 * up as a `::warning::` in the build log on the PR that added it. Re-measure
 * and re-set them the same way whenever the ceiling is raised.
 *
 * Measured on the R36 build (gzip level 9, the numbers in the release PR):
 *
 * | chunk          | file                | measured | budget | ceiling |
 * |----------------|---------------------|---------:|-------:|--------:|
 * | main           | `index-*.js`        |    134.7 |    150 |     170 |
 * | chart          | `SkyDome-*.js`      |     97.1 |    110 |     110 |
 * | worker         | `passes.worker-*`   |     36.1 |     40 |     130 |
 * | astronomy      | `skyBodies-*.js`    |     22.1 |     25 |      30 |
 * | live           | `Live-*.js`         |     12.6 |     15 |      40 |
 * | service worker | `workbox-*.js`      |      5.0 |     10 |      15 |
 *
 * Added on the R47 build (the live row there reads 6.3, see below):
 *
 * | window         | `SkyWindow-*.js`     |      5.3 |     10 |       — |
 * | declination    | `useDeclination-*.js`|      6.1 |     10 |       — |
 *
 * R53 re-set them the same way on the 1.1.0 build (SPEC §9 Phase 2b: "the
 * bundle budgets re-set by the D-178 rule"). A phase that added the settings
 * page, the legend, the sky window and the live trajectories cost the main
 * chunk 0.6 KB and the chart chunk nothing; only one budget moves, and it moves
 * *down*:
 *
 * | chunk          | file                 | measured | budget | was | ceiling |
 * |----------------|----------------------|---------:|-------:|----:|--------:|
 * | main           | `index-*.js`         |    135.3 |    150 | 150 |     170 |
 * | chart          | `SkyDome-*.js`       |     97.1 |    110 | 110 |     110 |
 * | worker         | `passes.worker-*`    |     36.1 |     40 |  40 |     130 |
 * | astronomy      | `skyBodies-*.js`     |     22.1 |     25 |  25 |      30 |
 * | live           | `Live-*.js`          |      7.6 |     10 |  15 |      40 |
 * | declination    | `useDeclination-*.js`|      6.1 |     10 |  10 |       — |
 * | window         | `SkyWindow-*.js`     |      5.3 |     10 |  10 |       — |
 * | service worker | `workbox-*.js`       |      5.0 |     10 |  10 |      15 |
 *
 * The live chunk is the one that moves. R44 raised it to 15 for the World
 * Magnetic Model and R47 then split the model out into its own chunk, which
 * left `Live-*.js` at 6.3 KB under a budget more than twice its size — R47 kept
 * the 15 on the ground that the next addition was the number to watch, and v1.1
 * has now made those additions (the trajectories, the stripe's three rows, the
 * stepping control, the wide fold) for 1.3 KB. A release re-set is where that
 * headroom is handed back: at the 10 KB floor the chunk has the same tenth of
 * room every other row has, and the next six kilobytes are a `::warning::`
 * instead of silence.
 *
 * R60 re-set them the same way on the 1.2.0 build (SPEC §9 Phase 2c, D-307),
 * built with `VITE_MOON_LORE=on` as CI's bundle stage does (R42), since that
 * is the build the script's budget is actually enforced against — a plain
 * flag-off `npm run build` is a few tenths of a KB smaller in `main` and is
 * what `tests/build/flags.test.ts` and the capture set measure instead (D-183).
 * Two chunks move, one each way: `SkyDome-*.js` moves *down* — R57's fit rule
 * (D-279) trims the raster back to a size the grid can hold rather than
 * running it coarser, and R61's centring (D-317) samples the silhouette
 * instead of the ring, so the chart chunk shed 2.9 KB it had carried since
 * R53 (97.1 → 94.2) — and `index-*.js` moves *up* one rounding step: `main`
 * measures 136.6 against the 1.1.0 build's 135.3, and ×1.1 (150.3) crosses
 * the next 5 KB line the 1.1.0 figure (148.8) had not reached:
 *
 * | chunk          | file                  | measured | budget | was | ceiling |
 * |----------------|-----------------------|---------:|-------:|----:|--------:|
 * | main           | `index-*.js`          |    136.6 |    155 | 150 |     170 |
 * | chart          | `SkyDome-*.js`        |     94.2 |    105 | 110 |     110 |
 * | worker         | `passes.worker-*`     |     36.1 |     40 |  40 |     130 |
 * | astronomy      | `skyBodies-*.js`      |     22.1 |     25 |  25 |      30 |
 * | live           | `Live-*.js`           |      8.0 |     10 |  10 |      40 |
 * | declination    | `useDeclination-*.js` |      6.1 |     10 |  10 |       — |
 * | window         | `SkyWindow-*.js`      |      5.9 |     10 |  10 |       — |
 * | service worker | `workbox-*.js`        |      5.0 |     10 |  10 |      15 |
 *
 * `live` and `window` measure a little higher than the 1.1.0 build (R59's
 * follow control and R56's ground state on one, nothing on the other's own
 * code) but neither crosses a 5 KB line, so both budgets hold at the floor.
 *
 * R65 re-sets them again on the 1.3.0 build (SPEC §9 Phase 2d, D-345, D-346),
 * built the same way. One row moves and one row goes. `SkyWindow-*.js`
 * measures 12.0 KB against a budget of 10, because v1.3.1 took the last
 * caller of `useDeclination` off the live page (D-341) and left the window as
 * its only one, so Vite folds the World Magnetic Model back into the window
 * chunk: 5.9 + 6.1 is the 12.0, and neither number grew. ×1.1 is 13.2, so the
 * budget follows to 15 and the declination row is deleted rather than left
 * matching nothing — an unmatched budget prints a `::warning::` of its own,
 * which would have been a permanent one:
 *
 * | chunk          | file                  | measured | budget | was | ceiling |
 * |----------------|-----------------------|---------:|-------:|----:|--------:|
 * | main           | `index-*.js`          |    137.9 |    155 | 155 |     170 |
 * | chart          | `SkyDome-*.js`        |     94.2 |    105 | 105 |     110 |
 * | worker         | `passes.worker-*`     |     36.1 |     40 |  40 |     130 |
 * | astronomy      | `skyBodies-*.js`      |     22.1 |     25 |  25 |      30 |
 * | window         | `SkyWindow-*.js`      |     12.0 |     15 |  10 |       — |
 * | live           | `Live-*.js`           |      7.4 |     10 |  10 |      40 |
 * | service worker | `workbox-*.js`        |      5.0 |     10 |  10 |      15 |
 *
 * `main` measures 1.3 KB above the 1.2.0 build (137.9 against 136.6) — the
 * sky screen's copy and the view control's third option — and ×1.1 (151.7)
 * stays inside the 155 the phase before it crossed. `live` falls 0.6 KB with
 * the follow control deleted (D-350). Every other chunk measures what it did.
 *
 * R72 re-sets them again on the 1.4.0 build (SPEC §9 Phase 2f), built the same
 * way. This is the first release re-set where **no budget moves**: v1.4 spent
 * its weight on the three chunks the phase touched, and none of the three
 * crosses a 5 KB line.
 *
 * | chunk          | file                  | measured | budget | was | ceiling |
 * |----------------|-----------------------|---------:|-------:|----:|--------:|
 * | main           | `index-*.js`          |    138.4 |    155 | 155 |     170 |
 * | chart          | `SkyDome-*.js`        |     94.2 |    105 | 105 |     110 |
 * | worker         | `passes.worker-*`     |     36.1 |     40 |  40 |     130 |
 * | astronomy      | `skyBodies-*.js`      |     22.1 |     25 |  25 |      30 |
 * | window         | `SkyWindow-*.js`      |     12.1 |     15 |  15 |       — |
 * | live           | `Live-*.js`           |      8.5 |     10 |  10 |      40 |
 * | service worker | `workbox-*.js`        |      5.0 |     10 |  10 |      15 |
 *
 * The three the task names, and what each of them bought:
 *
 * - **live** is the phase's growth, and the only chunk that grew by more than a
 *   rounding step: 8.5 KB against the 1.3.0 build's 7.4. Everything v1.4 added
 *   to the page is in it — the stripe's chunk arithmetic, the 24 h overview row
 *   and the re-cut stepping row (FR-SPAN-1..7), and the `[ list (n) ]` control
 *   with its two-row panel (FR-LEG-7). ×1.1 is 9.35, so it holds the 10 KB
 *   floor with 1.5 KB of room where it had 2.6, and it is the row to watch in
 *   the next phase: another 1.1 growth like this one and the floor is where the
 *   `::warning::` comes from.
 * - **window** measures 12.1 against 12.0. v1.4 added nothing to it: R68's two
 *   fixes (F-57, F-58) take work out of the render rather than code out of the
 *   chunk, and a tenth of a kilobyte is what that costs. The World Magnetic
 *   Model is still 6.1 of the 12.1 and still the thing that would move the row.
 * - **chart** measures 94.2, unchanged for the third phase running. The
 *   legend's move out from under the box (FR-LEG-6) and the shape rules
 *   (FR-SHP-1..4) are CSS and live-page code; nothing crossed the
 *   `React.lazy` in `SkyChart.tsx`. Its budget stays 5 KB under the ceiling
 *   D-63 says the library fixes.
 *
 * `main` is up 0.5 KB (138.4 against 137.9) for the phase's strings — the list
 * control, the empty-list line, the chunk arrows and the overview's labels, in
 * both catalogs — and ×1.1 (152.2) stays inside 155. `worker`, `astronomy` and
 * the service worker measure what they did in v1.2.
 *
 * R80 re-measures them on the 2.0.0 build (SPEC §9 Phase 2g), built the same
 * way. **No budget moves, and one of them is over.**
 *
 * | chunk          | file                  | measured | budget | was | ceiling |
 * |----------------|-----------------------|---------:|-------:|----:|--------:|
 * | main           | `index-*.js`          |  **158.0** |  155 | 155 |     170 |
 * | chart          | `SkyDome-*.js`        |     94.2 |    105 | 105 |     110 |
 * | worker         | `passes.worker-*`     |     36.1 |     40 |  40 |     130 |
 * | astronomy      | `skyBodies-*.js`      |     22.1 |     25 |  25 |      30 |
 * | window         | `SkyWindow-*.js`      |     12.8 |     15 |  15 |       — |
 * | live           | `Live-*.js`           |      8.3 |     10 |  10 |      40 |
 * | service worker | `workbox-*.js`        |      5.0 |     10 |  10 |      15 |
 *
 * Six of the seven rows are the D-178 rule agreeing with the number that is
 * already there: 94.2 × 1.1 is 103.6 under 105, 36.1 × 1.1 is 39.7 under 40,
 * 22.1 × 1.1 is 24.3 under 25, 12.8 × 1.1 is 14.1 under 15, and `live` and the
 * service worker are both under the 10 KB floor. `window` is up 0.7 KB for the
 * compass gutter (FR-GUT-1..8), which replaced the legend strip inside the same
 * chunk; `live` is down 0.2 for the two states being the same components
 * rendered conditionally (FR-WATCH-4); `chart` is 94.2 for the fourth phase
 * running, because nothing of the redesign crossed the `React.lazy` in
 * `SkyChart.tsx`.
 *
 * `main` is the exception and it is a finding, not a budget. 158.0 KB against
 * a budget of 155, so every build of `main` now prints the `::warning::` this
 * script exists to print. The D-178 rule would make it 175 and the §11 ceiling
 * would cap that at 170 — and PLAN §11 forbids exactly that move: *"a mark that
 * does not fit inside main's 155 KB is a finding for the owner, not a budget
 * raised by the task that spent it"* (FR-MARK-6, which asks the release task to
 * measure it). So the number stays at 155, the overrun stays visible, and
 * SPEC §4.20 F-69 carries the measurement.
 *
 * What the mark costs, measured rather than estimated (FR-MARK-6): the same
 * build with `Mark.tsx` replaced by a stub that renders an empty box and
 * imports neither `rasters.json` nor `useBead` nor `denseFrame` measures
 * **152.8 KB** in `main` (488.6 raw) against 158.0 (506.6 raw). So the
 * component, the six body rasters and the 60 sparse bead frames per tier are
 * **5.2 KB gzipped, 18.0 KB raw** — about what D-438 predicted ("a few
 * kilobytes"), and 3.0 KB more than the budget had left for them. Without the
 * mark the chunk would be inside 155 with 2.2 KB to spare; with it, the phase
 * is 3.0 KB over. Neither half of that sentence is the whole cause: `main` is
 * 17.9 KB above the 1.4.0 build's 140.1, and the mark is 5.2 of the 17.9. The
 * rest is the redesign's own weight in the shell — board 1B's home screen (the
 * stripe module, the conditions table, the next-event block, the one-line
 * cards, the Where reading and the phone's three steps), the inverted settings
 * page, and the phase's copy in both catalogs, whose **source** grew 21.9 KB
 * raw and 8.0 KB gzipped between the 1.4.0 release commit and this one. That
 * last figure is source, not bundle — the comments in it do not survive the
 * build — but it is the same order as the mark and larger than anything else
 * the phase added, which is the part worth knowing before anyone decides the
 * mark is the row to cut.
 *
 * R93 (D-545, F-69) splits the settings page out of main behind a `React.lazy`
 * (`screens/SettingsRoute.tsx`, `screens/settingsChunk.ts`), which is the
 * choice F-69 offered the owner, and measures it on the same flag-on build:
 *
 * | chunk          | file                  | before | after  | budget | ceiling |
 * |----------------|-----------------------|-------:|-------:|-------:|--------:|
 * | main           | `index-*.js`          |  166.2 |  166.0 |    155 |     170 |
 * | settings       | `Settings-*.js`       |      — |    1.0 |     10 |       — |
 *
 * Two things the measurement says. The settings chunk is **1.0 KB gzipped**
 * (2.3 raw): the page is a composition of the home page's own controls — the
 * place field, the device button, the saved places, the language and theme
 * switches, the install action — and every one of them stays in main because
 * the home page renders it too. What the chunk holds is the page's order and
 * its privacy line, and `main` gives up 0.2 KB for it. And `main` is not the
 * 158.0 F-69 measured on 2.0.0: it is **166.2** on this branch before the
 * split, up 8.2 KB across v2.1's shell work (R83–R92, R101: the failure lines,
 * the root boundary, the route shell and its announcer, the visit notices, the
 * jump control, and both catalogs' copy for them). So the split is made as
 * D-545 asks and its budget is the 10 KB floor, but main does not return under
 * 155 by it and the `::warning::` stays — an 11 KB overrun that no one route
 * behind a link can pay. What could is the owner's call again (F-69's other
 * two rows, or a boundary around the guide or the cold open), so the number
 * stays where PLAN §11 puts it and the summary of R93 carries the
 * measurement; the settings row is kept so a page that grows shows up here.
 *
 * R100 re-measures them on the 2.1.0 build (SPEC §9 Phase 2h, D-638), built
 * the same way. **One budget moves, and main is still over.**
 *
 * | chunk          | file                  | measured | budget | was | ceiling |
 * |----------------|-----------------------|---------:|-------:|----:|--------:|
 * | main           | `index-*.js`          |    166.6 | **170** | 155 |     170 |
 * | chart          | `SkyDome-*.js`        |     94.2 |    105 | 105 |     110 |
 * | worker         | `passes.worker-*`     |     36.1 |     40 |  40 |     130 |
 * | astronomy      | `skyBodies-*.js`      |     22.1 |     25 |  25 |      30 |
 * | window         | `SkyWindow-*.js`      |     12.8 |     15 |  15 |       — |
 * | live           | `Live-*.js`           |      9.7 | **15** |  10 |      40 |
 * | service worker | `workbox-*.js`        |      5.0 |     10 |  10 |      15 |
 * | settings       | `Settings-*.js`       |      1.0 |     10 |  10 |       — |
 *
 * `live` is the row v1.4 said to watch, and it has crossed: 9.7 × 1.1 is 10.7,
 * so the rule puts it on the next 5 KB line. What v2.1 added inside it is the
 * live page's three states and their notices (FR-LIVE-1, FR-FAIL-6), the page's
 * own landmarks (D-596), the Spanish rows (FR-COMP-7), the watching inventory's
 * clip (F-81) and `[ see this pass ]` (FR-JUMP-1): 1.4 KB over 2.0.0's 8.3.
 * Every other row is the rule agreeing with the number already there, and
 * `chart` is 94.2 for the fifth phase running. `main` is 166.6 against 155 —
 * 8.6 KB above 2.0.0's 158.0, 0.6 above R93's 166.0 (the faint control and
 * its strings, R97) — so F-69 stays open and the number stays where PLAN §11
 * and V21-13 put it: the rule would make it 185 and the ceiling 170, and
 * neither is a release task's to take.
 *
 * **The owner raised it (V21-24, D-641, 2026-09-25).** Asked at the release
 * gate, the owner moved `main` to 170: D-178's rule (166.6 × 1.1, the next
 * 5 KB line, 185) capped at the §11 ceiling. That leaves 3.4 KB, so the next
 * phase that adds to `main` meets the ceiling, not the budget, and F-69's
 * remedy (zod or the guide out of `main`, D-609) is still the way down. The
 * ceiling itself is not moved.
 *
 * R118 re-sets them on the 2.4.0 build (SPEC §9 Phase 2l; D-759, D-780,
 * D-785), beside `6cfa699`'s (2.3.0, D-742) built on the same machine: `stars`
 * comes down from `STARS_BUDGET_KB`, the ceiling the page was allowed, to the
 * rule's 30, and `window` goes up to the rule's 25, not slimmed (V24-24), for
 * the reason beside its row. The rows below are the one copy of the budgets:
 * the measured figures beside them are `docs/RELEASE.md` §16.2's table, whose
 * budget column `tests/docs/accuracy.test.ts` checks against `BUDGETS`.
 *
 * R128 re-sets every row on the 2.5.0 build (SPEC §9 Phase 2m, FR-SKY-10;
 * D-799, D-831), beside `ece8bfd`'s (2.4.0, D-742) built on the same machine,
 * and the owner accepted v2.5's measured sizes at the release (V25-20, D-841).
 * **Two budgets move: `window` by the rule, `main` with its ceiling.**
 *
 * | chunk          | file                  | `ece8bfd` | measured | budget | was | ceiling |
 * |----------------|-----------------------|----------:|---------:|-------:|----:|--------:|
 * | main           | `index-*.js`          |     169.8 |    173.0 | **175** | 170 | **175** |
 * | chart          | `SkyDome-*.js`        |      94.2 |     94.7 |    105 | 105 |     110 |
 * | worker         | `passes.worker-*`     |      36.1 |     36.1 |     40 |  40 |     130 |
 * | stars          | `Stars-*.js`          |      23.6 |     25.8 |     30 |  30 |      40 |
 * | window         | `SkyWindow-*.js`      |      22.1 |     25.7 | **30** |  25 |       — |
 * | astronomy      | `astronomy-*` + `skyBodies-*` | 22.6 |  22.6 |     25 |  25 |      30 |
 * | live           | `Live-*.js`           |       9.6 |      9.7 |     15 |  15 |      40 |
 * | service worker | `workbox-*.js`        |       5.0 |      5.0 |     10 |  10 |      15 |
 * | settings       | `Settings-*.js`       |       1.0 |      1.0 |     10 |  10 |       — |
 *
 * `window` crosses its row with the hand camera on every page, the facing
 * picker, the zoom and the landmark's ring and name (R121, R125, R127), and the
 * rule puts it on the next 5 KB line. `main` is 3.2 KB over `ece8bfd` against
 * FR-SKY-10's 1 KB and was 3.0 KB over its 170: the rule would make it 195 and
 * the §11 ceiling held it at 170, which only the owner moves. The owner moved
 * it (V25-20, D-841): the ceiling and the budget go to 175, the next 5 KB line
 * over the measured 173.0 — V21-24's shape, where 166.6 put main on 170 — and
 * not to the rule's 195, which would leave a regression of 20 KB unannounced.
 * `docs/RELEASE.md` §17.2 has the byte counts and what each row's growth is.
 *
 * R135 re-sets every row on the 2.6.0 build (SPEC §9 Phase 2n, FR-FLOW-12;
 * D-853, D-875), beside `89a8e5b`'s (2.5.0) built on the same machine, both
 * plain. The owner's call (V26-14): D-882's leaf module first, which takes the
 * dome camera back out of `main`, then `main`'s ceiling and budget to 180, the
 * next 5 KB line over the measured 177.5, not the rule's 200. **Three budgets
 * move: `main` with its ceiling, `chart` and `astronomy` by the rule.**
 *
 * | chunk          | file                  | `89a8e5b` | measured | budget | was | ceiling |
 * |----------------|-----------------------|----------:|---------:|-------:|----:|--------:|
 * | main           | `index-*.js`          |     172.9 |    177.5 | **180** | 175 | **180** |
 * | chart          | `SkyDome-*.js`        |      94.7 |     97.1 | **110** | 105 |     110 |
 * | worker         | `passes.worker-*`     |      36.1 |     36.1 |     40 |  40 |     130 |
 * | stars          | `Stars-*.js`          |      25.8 |     26.7 |     30 |  30 |      40 |
 * | window         | `SkyWindow-*.js`      |      25.7 |     26.6 |     30 |  30 |       — |
 * | astronomy      | `astronomy-*` + `skyBodies-*` | 22.6 |  24.1 | **30** |  25 |      30 |
 * | live           | `Live-*.js`           |       9.7 |      9.7 |     15 |  15 |      40 |
 * | service worker | `workbox-*.js`        |       5.0 |      5.0 |     10 |  10 |      15 |
 * | settings       | `Settings-*.js`       |       1.0 |      1.1 |     10 |  10 |       — |
 *
 * `chart` grows by `domeGeometry`, which the build now puts in the `SkyDome`
 * chunk. 2.5.0's put it in the lazy `camera` chunk the window, live and stars
 * pages share (3.8 KB then, 1.2 now), because `camera.ts` used its
 * `GROUND_RADIUS`. `camera.ts` still imports `projectToScreen` and
 * `COMPASS_LABEL_RADIUS` from it, but only for `drawingExtent`, which the app
 * never calls (the tests do), so Rollup drops those uses and nothing outside the
 * dome's chunk keeps any of `domeGeometry`. That placement rests on the
 * tree-shaking, not on the import graph: an app call to `drawingExtent` would
 * move the module back into `camera`. The dome page loads the same bytes, the
 * other pages fewer. `docs/RELEASE.md` §18.2 has the byte counts.
 *
 * R161 re-sets every row on the 2.10.0 branch (SPEC §9 Phase 2s, FR-PHONE-16,
 * FR-LOOK-12; D-178, D-993, D-994), beside `95f3c88`'s (2.9.0) built on the
 * same machine, both plain, and moves R154's `stars-deep` row out of
 * `PHASE_BUDGETS` into the table. **Three budgets move by the rule: `stars` up,
 * `window` down, `stars-deep` in. `main` is over its 180 and is the owner's**
 * (`docs/RELEASE.md` §23.4): the rule would make it 200, past the ceiling only
 * the owner moves, so the row stays at 180 and the build warns until they decide.
 *
 * | chunk          | file                  | `95f3c88` | measured | budget | was | ceiling |
 * |----------------|-----------------------|----------:|---------:|-------:|----:|--------:|
 * | main           | `index-*.js`          |     176.6 |    180.3 |    180 | 180 |     180 |
 * | chart          | `SkyDome-*.js`        |      97.1 |     97.1 |    110 | 110 |     110 |
 * | stars-deep     | `deep-*.js`           |         — |     41.8 | **50** |  60 |      60 |
 * | worker         | `passes.worker-*`     |      36.1 |     36.1 |     40 |  40 |     130 |
 * | stars          | `Stars-*.js`          |      26.0 |     29.2 | **35** |  30 |      40 |
 * | astronomy      | `astronomy-*` + `skyBodies-*` | 24.1 |  24.1 |     30 |  30 |      30 |
 * | live           | `Live-*.js`           |      15.6 |     15.8 |     20 |  20 |      40 |
 * | window         | `SkyWindow-*.js`      |      26.1 |     13.1 | **15** |  30 |       — |
 * | service worker | `workbox-*.js`        |       5.0 |      5.0 |     10 |  10 |      15 |
 * | settings       | `Settings-*.js`       |       1.1 |      1.1 |     10 |  10 |       — |
 *
 * `window` halves because Rollup moved what the window shares with the polar
 * chart (the sensor's hooks, the magnetic model, `MoonDisc` and the projection,
 * D-988, D-992) into a chunk the two load, `starLabels-*.js` at 12.9, and the
 * constellation table the stars page shares into `camera-*.js` at 4.5; both are
 * listed unbudgeted, as every shared lazy chunk is, so the window's own row is
 * re-set to what is its own and the page's total is named in the release table
 * (SkyWindow + the two shared chunks + `field-*.js`: 33.9 against 2.9.0's 28.7).
 * `PolarStars-*.js` grew 0.8 → 5.3 with the chart's star map (FR-PHONE-16 lets
 * it land where `SkyPolar` lands) and stays unbudgeted beside it.
 *
 * R165 re-sets every row on the 2.11.0 branch (SPEC §9 Phase 2t, FR-CLEAN-9;
 * D-178, D-1016), beside `77b3df3e`'s (2.10.0, the release commit) built on the
 * same machine, both plain. **No budget moves:** every row's measure × 1.1,
 * rounded up to the next 5 KB, is the budget it already has, and `main`'s rule
 * (205) is past its 185 ceiling, so the row stays at the ceiling.
 *
 * | chunk          | file                  | `77b3df3e` | measured | budget | was | ceiling |
 * |----------------|-----------------------|-----------:|---------:|-------:|----:|--------:|
 * | main           | `index-*.js`          |      180.3 |    182.0 |    185 | 185 |     185 |
 * | chart          | `SkyDome-*.js`        |       97.1 |     97.1 |    110 | 110 |     110 |
 * | stars-deep     | `deep-*.js`           |       41.8 |     41.8 |     50 |  50 |      60 |
 * | worker         | `passes.worker-*`     |       36.1 |     36.1 |     40 |  40 |     130 |
 * | stars          | `Stars-*.js`          |       29.2 |     29.9 |     35 |  35 |      40 |
 * | astronomy      | `astronomy-*` + `skyBodies-*` | 24.1 | 24.1 |     30 |  30 |      30 |
 * | live           | `Live-*.js`           |       15.8 |     14.7 |     20 |  20 |      40 |
 * | window         | `SkyWindow-*.js`      |       13.1 |     13.2 |     15 |  15 |       — |
 * | service worker | `workbox-*.js`        |        5.0 |      5.0 |     10 |  10 |      15 |
 * | settings       | `Settings-*.js`       |        1.1 |      1.2 |     10 |  10 |       — |
 *
 * `main` is +1,716 bytes over 2.10.0 (184,678 → 186,394): +2,697 across R162,
 * R166, R163 and R164 (most of it the shared sheet, head and bottom row folding
 * into `main` once the pass detail mounts them, D-1013), +281 for the owner's
 * notes of 2026-11-02 (#255, #256), and −1,262 for R165's removals (the column,
 * the compact rail, the corner readout, the bowl's cut). `live` is 1,135 bytes
 * lighter, the sheet and the head having left it (D-1006); `stars` +745.
 *
 * R171 re-sets every row on the 2.12.0 branch (SPEC §9 Phase 2u, FR-GLOBE-15;
 * D-178, D-1042), beside `8413d978`'s (2.11.0, the release commit) built on the
 * same machine, both plain, and moves R170's `globe` row out of `PHASE_BUDGETS`
 * into the table. **No budget moves:** `globe` comes in at the GLOBE_BUDGET_KB
 * it already had, every other row's measure × 1.1, rounded up to the next 5 KB,
 * is the budget it already has, and `main`'s rule (205) is past its 185 ceiling.
 *
 * | chunk          | file                  | `8413d978` | measured | budget | was | ceiling |
 * |----------------|-----------------------|-----------:|---------:|-------:|----:|--------:|
 * | main           | `index-*.js`          |      182.0 |    182.8 |    185 | 185 |     185 |
 * | chart          | `SkyDome-*.js`        |       97.1 |     97.1 |    110 | 110 |     110 |
 * | stars-deep     | `deep-*.js`           |       41.8 |     41.8 |     50 |  50 |      60 |
 * | worker         | `passes.worker-*`     |       36.1 |     36.1 |     40 |  40 |     130 |
 * | stars          | `Stars-*.js`          |       29.9 |     31.4 |     35 |  35 |      40 |
 * | astronomy      | `astronomy-*` + `skyBodies-*` | 24.1 | 24.1 |     30 |  30 |      30 |
 * | live           | `Live-*.js`           |       14.7 |     13.7 |     20 |  20 |      40 |
 * | window         | `SkyWindow-*.js`      |       13.2 |     13.0 |     15 |  15 |       — |
 * | globe          | `SkyGlobe-*` + `scene-*` (`GlobeRail-*` until R222) | — | 13.5 | **15** | 15 | 15 |
 * | service worker | `workbox-*.js`        |        5.0 |      5.0 |     10 |  10 |      15 |
 * | settings       | `Settings-*.js`       |        1.2 |      1.2 |     10 |  10 |       — |
 *
 * `main` is +762 bytes over 2.11.0 (186,383 → 187,145), the globe's strings in
 * both catalogs and the lazy import, inside GLOBE_MAIN_KB (1.5); `stars` +1,536
 * (30,611 → 32,147), the view row's third value, the rail's wiring and the
 * named row handed to the globe, at GLOBE_STARS_KB (1,536 bytes) exactly.
 * 2.11.0's `main` reads 186,383 beside this branch and 186,394 in R165's note
 * above and in D-1050: one `src/`, built in other checkouts on other days; the
 * delta of record is the one read beside a base built in the same run
 * (`docs/RELEASE.md` §25.2). `live` gives back 1,074 bytes and `window`
 * 135: the modules the globe shares with them (`shownTime`, `useWallThrottle`,
 * `skySurface`, `starGlyphs.module`, `deepChunk`) are chunks of their own now,
 * listed unbudgeted as every shared lazy chunk is. `docs/RELEASE.md` §25.2 has
 * the byte counts.
 *
 * R227 re-sets every row on the 3.0.0 branch (SPEC Phase 2z; D-178, D-1246),
 * beside `v2.16.0` (`06f1fb19`) built on the same machine in the same run, both
 * plain. The `stars` row left with the page's chunk (R222) and its catalogue is
 * a row of its own, moved from `PHASE_BUDGETS`. **Two budgets move: `live` by
 * the rule, `catalog` in.** `main` is under 2.16.0 and still over its line.
 *
 * | chunk          | file                  | `v2.16.0` | measured | budget | was | ceiling |
 * |----------------|-----------------------|----------:|---------:|-------:|----:|--------:|
 * | main           | `index-*.js`          |     195.2 |    192.1 | **195** | 185 | **195** |
 * | chart          | `SkyDome-*.js`        |      97.1 |     97.0 |    110 | 110 |     110 |
 * | stars-deep     | `deep-*.js`           |      41.8 |     41.8 |     50 |  50 |      60 |
 * | worker         | `passes.worker-*`     |      36.1 |     36.1 |     40 |  40 |     130 |
 * | astronomy      | `astronomy-*` + `skyBodies-*` | 28.0 | 27.6 |   30 |  30 |      30 |
 * | catalog        | `catalog-*.js` (in `stars` on 2.16.0) | 23.4 | 23.4 | **30** | 35 | 40 |
 * | live           | `Live-*` + `UpFrom-*` |      11.6 |     14.8 | **20** |  15 |      40 |
 * | window         | `SkyWindow-*.js`      |      14.3 |     14.5 |     20 |  20 |       — |
 * | globe          | `SkyGlobe-*` + `scene-*` (`GlobeRail-*` on 2.16.0) | 13.9 | 12.5 | 15 | 15 | 15 |
 * | zones          | `zones-*.js`          |       6.6 |      6.6 |      9 |   9 |       9 |
 * | service worker | `workbox-*.js`        |       5.0 |      5.0 |     10 |  10 |      15 |
 * | facts          | `facts-*.js`          |       4.8 |      4.7 |      6 |   6 |       6 |
 * | settings       | `Settings-*.js`       |       1.2 |      1.1 |     10 |  10 |       — |
 *
 * `live` is +3,302 bytes (11,868 → 15,170), the one row over 2.16.0's by more
 * than 1 KB, a named reason (D-1246, FR-LAND-3, FR-STRIP-1): the stars' groups
 * and the strip load with the live page, the first page now; × 1.1 = 16.3, so
 * 20. `main` is −3,148 (199,836 → 196,688), the home and its doors gone
 * (FR-LAND-1); × 1.1 is past its 185 ceiling; the owner raised the ceiling and
 * the budget to 195 (V30-33). `docs/sdd/phases/v3.0/release.md` §31.2 has the byte counts.
 *
 * R241 re-reads every row on the 3.0.1 branch (SPEC Phase 2z.1; D-178, D-1331),
 * beside `f7ca9988` (3.0.0) built on the same machine in the same run, both
 * plain. **No budget moves:** each row's measure × 1.1 lands on the budget it
 * has (`main` and `astronomy` at their ceilings). `live` is +1,048 bytes
 * (15,176 → 16,224), the one row over 3.0.0's by more than 1 KB, a named
 * reason: the two-row strip and its city link, the watch's loop, the compact
 * header and day line and `Up now` in the sheet load with `Live.tsx` (R229,
 * R232, R235, R237); × 1.1 = 17.4, so 20. `settings` is −257, the shared
 * `SettingRow-*.js` folded into `main` with the one place form (R231); `main`
 * is −36. `docs/sdd/phases/v3.0.1/release.md` §32.2 has the table.
 *
 * What each one holds, and why it is a budget of its own rather than a row in
 * the main chunk:
 *
 * - **main** — the app shell plus both message catalogs, by design: one
 *   language is a few kilobytes of strings and lazy-loading a language would
 *   make the switch flash. R15 measured 109.2 KB, R17 114.9 after the second
 *   catalog; the offline, share and live-route entry code took it to 134.7.
 * - **chart** — `@glyphcss/react`, `@glyphcss/core` and `dome/`, behind the
 *   `React.lazy` in `SkyChart.tsx`. The 60 KB planned before the R14 spike is
 *   not reachable from outside the library (D-63), which is why its ceiling
 *   and its budget are the same number.
 * - **worker** — satellite.js and the propagation code, loaded once.
 * - **astronomy** — `lib/skyBodies.ts` and the part of `astronomy-engine` it
 *   reaches, split out of main by the dynamic import in `useSkyBodies`
 *   (D-148). Budgeted rather than left unbudgeted because the app really does
 *   fetch it, once a chart is on screen.
 * - **live** — `screens/Live.tsx` and the status strip, split out by the
 *   `React.lazy` in `App.tsx`, so the home page pays nothing for a page it may
 *   never open. R44 doubled it: `geomagnetism` and the four WMM coefficient
 *   files are 6.3 KB gzipped of the 12.6 (D-185 measured 6.2 with esbuild), and
 *   they land here rather than in main because `lib/declination.ts` is reached
 *   only from the live page. R47 then split that model into a declination
 *   chunk the live page and the window shared, and left the budget at 15; R53
 *   re-measured 7.6 on the 1.1.0 build with v1.1's live page in it and put the
 *   budget back on the 10 KB floor, well under the §11 ceiling of 40. R66 took
 *   the live page's last call to it away (D-341), so the shared chunk is gone
 *   and the model is the window's alone; 8.5 KB on the 1.4.0 build, v1.4's
 *   stripe chunk and list control included.
 * - **window** — `window/SkyWindow.tsx`, its projection and its orientation
 *   hook, behind the second `React.lazy` in `SkyChart.tsx` (R47, D-188): SVG
 *   and arithmetic, no library, so 5.3 KB gzipped on the R47 build and the
 *   10 KB floor as its budget. The chart chunk did not move: the window shares
 *   nothing with glyphcss. Since v1.3.1 it also carries `useDeclination`,
 *   `lib/declination.ts` and the World Magnetic Model — R44 put them in the
 *   live chunk, R47 split them out into a chunk the live page and the window
 *   shared (FR-WIN-3), and R66 left the window as the only caller, so Vite
 *   folds them back in here. 12.1 KB on the 1.4.0 build against a budget of
 *   15, and what would move the model's 6.1 of that is a new coefficient set.
 * - **service worker** — Workbox's runtime and the precache manifest, emitted
 *   at the site root rather than under `assets/` because a worker's scope is
 *   the directory it is served from (D-79). Nothing the page downloads to
 *   paint, so an overrun there would otherwise hide in the unbudgeted rows.
 *
 * Everything else is listed but unbudgeted: satellite.js's WASM entry (D-18)
 * and glyphcss's loaders and font atlases (D-63) are emitted as lazy chunks
 * the app never fetches.
 */
/** FR-OPEN-1 (D-1174, V216-15): the time zone table's chunk, gzipped. */
const ZONE_TABLE_MAX_KB = 9;

export const BUDGETS: readonly Budget[] = [
  { name: 'main', match: (file, mainFile) => file === mainFile, limitKb: 195 }, // V30-33: R227 measured 192.1 on the 3.0.0 branch against 195.2 on 2.16.0; the owner raised the ceiling and the budget to the next 5 KB line, 195. R191 (D-178, V214-20): 192.0 on the 2.14.0 branch against 182.8 on 2.13 (196,600 bytes against 187,170, +9,430) — past SKY_MAIN_KB (2.0) and past the 190 line; R187 alone is +5,418 (the one time control, which the pass detail on the home shares); × 1.1 is past the ceiling, so the row stays at 185 and warns until the owner decides (`docs/sdd/phases/v2.14/release.md` §26.4). V210-16, D-995: the owner accepted the measure and raised the ceiling and the budget to 185. R161 (D-178, D-994): 180.3 on the 2.10.0 branch against 176.6 on 2.9.0 (184,678 bytes against 180,854, +3,824) — `SkyPolar`'s wrappers and the chart's held and controlled view, the theme's rule, the phase's strings; over the 180 ceiling, the rule's 200 past it, so the row stays and the owner decides (RELEASE §23.4); R149 (FR-FULL-9, FULL_MAIN_KB = 0.5 over 2.7.0): 180.0 on the 2.8.0 branch against 179.3 on 2.7.0 (184,363 bytes against 183,560, +803) — the sheet's and the card's strings (+173) and `SkyViewLayout`'s `full` form (+632), which the stars page and the pass detail share; within `FULL_MAIN_KB` as amended (1.0 KB, V28-9, D-940) and at the 180 ceiling the owner kept; R145 (FR-TONIGHT-10, TONIGHT_MAIN_KB = 2.0 over 2.6.1): 179.3 on 2.7.0 against 177.6 on 2.6.1 (+1,737 bytes) — the catalog's new strings, `usePlayback`'s automatic rate and `SkyViewLayout`'s corner readout; D-178's × 1.1 is past the ceiling, so 180 stays; R135 (V26-14, D-875): 177.5 on 2.6.0, the owner's raise to the next 5 KB line, ceiling with it, after D-882 took the dome camera back out; R128 (V25-20, D-841): 173.0 on 2.5.0, the owner's raise to the next 5 KB line, ceiling with it; R60: 136.6 measured (flag on), crossing the 150 line (D-307); R80: 158.0 on 2.0.0 — over, and deliberately not raised (D-495, F-69); R100: 166.6 on 2.1.0, still not raised (V21-13, D-638); raised to 170 by the owner at the release gate (V21-24, D-641)
  { name: 'chart', match: (file) => /^SkyDome-.*\.js$/.test(file), limitKb: 110 }, // R135 (D-875, D-882): 97.1 on 2.6.0, re-set by D-178's rule (× 1.1 = 106.8, up to 110, its ceiling) — the build puts `domeGeometry` here now, not in the shared `camera` chunk (camera.ts's uses of it are test-only and shaken out); R60: 94.2 measured, down from 97.1 (D-307); 94.2 again on 1.4.0 (R72)
  { name: 'worker', match: (file) => /^passes\.worker-.*\.js$/.test(file), limitKb: 40 },
  { name: 'service worker', match: (file) => /^(sw|workbox-.*)\.js$/.test(file), limitKb: 10, per: 'each' },
  // R115 (D-749, D-759): with the stars page importing `astronomy-engine` too, Rollup puts the library in a chunk of its own beside `skyBodies`; the row matches both and its limit is on their total, so the library is counted once, as before. 22.1 on 6cfa699; 22.6 with the stars page, the functions `skyStars.ts` calls that `skyBodies.ts` does not.
  { name: 'astronomy', match: (file) => /^(skyBodies|astronomy)-.*\.js$/.test(file), limitKb: 30 }, // R191 (D-178): 28.0 on 2.14.0 against 24.1 on 2.13 — the rise and set of a star, a planet and the Moon (R183) reach more of astronomy-engine; × 1.1 = 30.8, capped at the 30 ceiling; R135 (D-875): 24.1 on 2.6.0, re-set by D-178's rule (× 1.1 = 26.5, up to 30, its ceiling) — R130's `moonNow`
  // R154 (FR-LOOK-8, D-973, D-976): the deep catalogue, `src/data/stars/deep.json` through `deepChunk.ts`; Rollup names a lazily imported JSON module's chunk after the file, so the file is `deep-*.js` and the row is `stars-deep`. R161 (D-178, D-993): 41.8 on 2.10.0 (42,772 bytes), moved here from `PHASE_BUDGETS`; × 1.1 = 46.0, so 50 under DEEP_BUDGET_KB (60), the ceiling.
  { name: 'stars-deep', match: (file) => /^deep-.*\.js$/.test(file), limitKb: 50 },
  { name: 'live', match: (file) => /^(Live|UpFrom)-.*\.js$/.test(file), limitKb: 20 }, // R241 (D-178, D-1331): 15.8 on 3.0.1 against 14.8 on 3.0.0 (16,224 bytes against 15,176, +1,048) — the two-row strip, the watch's loop, the compact header and `Up now` in the sheet (R229, R232, R235, R237), a named reason; × 1.1 = 17.4, so 20 stays. R227 (D-178, D-1246): 14.8 on 3.0.0 against 11.6 on 2.16.0 (15,170 bytes against 11,868, +3,302) — the stars' groups and the strip load with the live page, a named reason (FR-LAND-3, FR-STRIP-1); × 1.1 = 16.3, so 20. R222 (D-1246, D-1295): `UpFrom-*.js`, the stars' `Up from <place>`, counts here, a named reason (FR-LAND-3).  R191 (D-178): 11.5 on 2.14.0 against 13.7 on 2.13 — the time control and the head went to the shell the three desk pages share (R186, R187); × 1.1 = 12.7, so 15; R149 (FR-FULL-9 as amended, V28-9, D-940): 15.3 on the 2.8.0 branch against 13.3 on 2.7.0 (15,658 bytes against 13,596, +2,062) — `ControlsSheet`, `SkyHead`, `OpeningCard` and the card's effect; the owner accepted the measure and D-178's × 1.1 (16.8) re-sets the row to 20; R145 (D-178): 13.3 on 2.7.0 against 9.7 on 2.6.1 (+3,681 bytes) — the track, the taps, the shown time and the jump are imported only by the lazy `Live.tsx`, so Rollup puts them here and not in main (FR-TONIGHT-10 as amended, V27-9); × 1.1 = 14.6, so 15 stays; R53: back to the floor — R47 moved the World Magnetic Model to its own chunk and 1.1.0 measures 7.6 (D-178); R72: 8.5 on 1.4.0, the floor's last 1.5 KB; R100: 9.7 on 2.1.0, × 1.1 crosses 10 (D-638)
  { name: 'window', match: (file) => /^SkyWindow-.*\.js$/.test(file), limitKb: 20 }, // R191 (D-178): 14.3 on 2.14.0 against 13.0 on 2.13 — the ticks, the arrow, the arc's hover and the planet discs (R185); × 1.1 = 15.7, so 20; R161 (D-178, D-993): 13.1 on 2.10.0 against 26.1 on 2.9.0 (13,370 bytes against 26,725) — what the window shares with the polar chart went to the shared `starLabels-*` chunk (12.9) and the constellation table to `camera-*` (4.5), both unbudgeted; × 1.1 = 14.4, down to 15; R128 (D-831): 25.7 on 2.5.0, re-set by D-178's rule (× 1.1 = 28.3, up to 30) — the hand camera on every page, the picker, the zoom and the landmark (R121, R125, R127); R65: 12.0 measured — the WMM folded back in when the window became its only caller (D-345); R72: 12.1 on 1.4.0; R80: 12.8 with the compass gutter in it; R118 (D-759 as amended, D-780, D-785): 22.1 on 2.4.0, re-set by D-178's rule (× 1.1 = 24.3, up to 25) — the star names, the page's label words, the constellation table and the magnitude format are shared by the `stars` and `SkyWindow` chunks, and Rollup puts what they share in `SkyWindow-*.js`
  { name: 'settings', match: (file) => /^Settings-.*\.js$/.test(file), limitKb: 10 }, // R93 (D-545): 1.0 measured — the page's own composition; its controls are the home page's and stay in main
  // R170 (FR-GLOBE-15, D-1035): the stars page's globe — `SkyGlobe-*.js` (the renderer and the hand), `GlobeRail-*.js` (the rail's groups and list, lazy with it so `stars` keeps the wiring alone) and `scene-*.js` (`globe/scene.ts` and the projection, which the two share), one total. R171 (D-178, D-1042): 13.5 on 2.12.0 (13,807 bytes), moved here from `PHASE_BUDGETS`; × 1.1 = 14.9, so 15, GLOBE_BUDGET_KB, the ceiling. D-1055, D-1056 (V212-12, V212-13): 13.8 (14,080 bytes, +273) — the zoom buttons, the readout row and the named figure's path; no row moves. R184 (D-1115): 15.9 with the arcs, the ticks, the arrow, the planet discs and the hit test; R186 (FR-WIDE-11, D-1115): 16.0 with the corners and the page's passes, inside SKY_GLOBE_KB; the row stays at the v2.12 record's 15 (the docs test pins it there) and warns until the release re-sets it by D-178.
  // R191 (D-178): 13.6 on 2.14.0 against 13.7 on 2.13 — R186 measured 16.0 in the chunk, and the arcs' geometry (`arcs-*`) and the projection (`projection-*`) left it for chunks the window and the globe share; × 1.1 = 15.0, so 15 stays, inside SKY_GLOBE_KB.
  { name: 'globe', match: (file) => /^(SkyGlobe|scene)-.*\.js$/.test(file), limitKb: 15 },
  { name: 'facts', match: (file) => /^facts-.*\.js$/.test(file), limitKb: 6 }, // R191 (D-178): 4.8 on 2.14.0, × 1.1 = 5.3, floored at 10 and capped at FACTS_BUDGET_KB, so 6 stays. R188 (FR-WIDE-11, D-1101): FACTS_BUDGET_KB — the 31 objects' facts without their sources (D-1124), both languages' words and the two groups
  // R191 (D-178): the star catalogue (`src/data/stars/catalog.ts`) left `Stars-*.js` for a shared `catalog-*.js` when the live page's and the pass detail's globe drew the stars too (R186); the row matches both, so the catalogue stays budgeted. 30.8 on 2.14.0 (7.5 + 23.4, judged on the total) against 31.4 on 2.13; × 1.1 = 33.9, so 35 stays.
  // R198 (FR-OPEN-1, D-1174, D-1186): the zone table, `zones.txt?raw` imported by `loadZoneCity`, which Rollup names `zones-*.js`. R203 (D-178, D-1208): 6.6 on 2.16.0 (6,760 bytes), moved here from `PHASE_BUDGETS`; × 1.1 = 7.3, floored at 10 and capped at ZONE_TABLE_MAX_KB, so 9.
  { name: 'zones', match: (file) => /^zones-.*\.js$/.test(file), limitKb: ZONE_TABLE_MAX_KB },
  // R222 (D-1240, D-1246): the `stars` row left with `Stars-*.js`, the page's chunk, and the catalogue it also matched is this row. R227 (D-178, D-1246): 23.4 on 3.0.0 (23,929 bytes, 23,931 on 2.16.0), moved here from `PHASE_BUDGETS`; × 1.1 = 25.7, so 30, under STARS_BUDGET_KB (40). The `stars` row's history: D-1054 (V212-11): 32,121 bytes, −26 against 2.12.0 — the desk's globe default paid for by the `globeSky` class switch going to a `data-view` selector; R171 (D-178): 31.4 on 2.12.0 against 29.9 on 2.11.0 (32,147 bytes against 30,611, +1,536) — the view row's third value, the globe's wiring and its named row, at GLOBE_STARS_KB; × 1.1 = 34.5, so 35 stays; R161 (D-178): 29.2 on 2.10.0 against 26.0 on 2.9.0 (29,863 bytes against 26,665, +3,198) — the `bv` column, the haze outline and the view row; × 1.1 = 32.1, up to 35 under the 40 ceiling; R115 (FR-STAR-9, D-759): the page, the catalogue (18.8, D-763) and the positions, under STARS_BUDGET_KB (40), the ceiling; R118 (D-785): 23.6 on 2.4.0, re-set by D-178's rule (× 1.1 = 26.0, up to 30)
  { name: 'catalog', match: (file) => /^catalog-.*\.js$/.test(file), limitKb: 30 },
];

/**
 * R154 (FR-LOOK-8, PLAN D-973, D-976): a row a phase adds before its release
 * has measured it. `BUDGETS` is the last release's table, row for row
 * (`tests/docs/accuracy.test.ts` holds the last release record's table, `docs/sdd/phases/<version>/release.md`, to it); a row here
 * is measured and printed the same way, and the phase's release task moves it
 * into `BUDGETS` with its measure and into the release table with it (R161,
 * D-178).
 */
// R161 (D-993): empty between phases; v2.10's `stars-deep` row is in `BUDGETS` with its measure.
// R171 (D-178, D-1042): empty again; R170's `globe` row is in `BUDGETS` with the 2.12.0 measure.
// R203 (D-178, D-1208): empty again; v2.16's `zones` row is in `BUDGETS` with the 2.16.0 measure.
// R227 (D-178, D-1246): empty again; R222's `catalog` row is in `BUDGETS` with the 3.0.0 measure.
export const PHASE_BUDGETS: readonly Budget[] = [];

/** Every row the script measures: the release's and the phase's. */
const ALL_BUDGETS: readonly Budget[] = [...BUDGETS, ...PHASE_BUDGETS];

export interface ChunkSize {
  file: string;
  budget: string | null;
  rawKb: number;
  gzipKb: number;
  /** What the row's limit is held against: the file's own size for a `per: 'each'` row, the row's total otherwise. */
  judgedKb: number;
  limitKb: number | null;
  over: boolean;
}

const kb = (bytes: number): number => Math.round((bytes / 1024) * 10) / 10;

/** The script `index.html` loads: the main chunk. */
export function mainChunkFile(html: string): string | null {
  const match = /<script[^>]+src="\/?assets\/([^"]+\.js)"/.exec(html);
  return match?.[1] ?? null;
}

/** The built scripts: everything under `assets/`, and the service worker at the root (D-79). */
function scripts(distDir: string): { file: string; path: string }[] {
  const assetsDir = join(distDir, 'assets');
  return [
    ...readdirSync(assetsDir).map((file) => ({ file, path: join(assetsDir, file) })),
    ...readdirSync(distDir)
      .filter((file) => /^(sw|workbox-.*)\.js$/.test(file))
      .map((file) => ({ file, path: join(distDir, file) })),
  ].filter(({ file }) => file.endsWith('.js'));
}

export function measure(distDir = DIST): ChunkSize[] {
  const mainFile = mainChunkFile(readFileSync(join(distDir, 'index.html'), 'utf8'));
  const files = scripts(distDir).map(({ file, path }) => ({ file, path, budget: ALL_BUDGETS.find((candidate) => candidate.match(file, mainFile)) ?? null, gzipBytes: gzipSync(readFileSync(path), { level: 9 }).length }));
  // R115 (D-749): a row that matches more than one file (the astronomy row's two) is held to its limit by their total.
  const totals = new Map<string, number>();
  for (const { budget, gzipBytes } of files) if (budget) totals.set(budget.name, (totals.get(budget.name) ?? 0) + gzipBytes);
  return files
    .map(({ file, path, budget, gzipBytes }) => {
      const gzipKb = kb(gzipBytes);
      const judgedKb = budget === null || budget.per === 'each' ? gzipKb : kb(totals.get(budget.name) ?? 0);
      const over = budget !== null && judgedKb > budget.limitKb;
      return { file, budget: budget?.name ?? null, rawKb: kb(statSync(path).size), gzipKb, judgedKb, limitKb: budget?.limitKb ?? null, over };
    })
    .sort((a, b) => (a.budget === null ? 1 : 0) - (b.budget === null ? 1 : 0) || b.gzipKb - a.gzipKb);
}

function main(): void {
  const sizes = measure();
  const missing = ALL_BUDGETS.filter((budget) => !sizes.some((size) => size.budget === budget.name));
  console.log('Bundle budgets (PLAN §11), gzipped:');
  console.table(sizes.map(({ file, budget, rawKb, gzipKb, judgedKb, limitKb, over }) => ({ chunk: budget ?? '(lazy, unbudgeted)', file, 'raw KB': rawKb, 'gzip KB': gzipKb, 'judged KB': limitKb === null ? '' : judgedKb, 'budget KB': limitKb ?? '', status: over ? 'OVER' : limitKb === null ? '' : 'ok' })));
  // A row held by its total warns once, with the total and its files; a `per: 'each'` row warns per file.
  const warned = new Set<string>();
  for (const size of sizes.filter((s) => s.over)) {
    const row = sizes.filter((s) => s.budget === size.budget);
    const each = ALL_BUDGETS.find((b) => b.name === size.budget)?.per === 'each';
    if (each) console.log(`::warning::${String(size.budget)} chunk ${size.file} is ${String(size.judgedKb)} KB gzipped, over the ${String(size.limitKb)} KB budget (PLAN §11)`);
    else if (!warned.has(String(size.budget))) {
      warned.add(String(size.budget));
      console.log(`::warning::${String(size.budget)} chunks ${row.map((s) => s.file).join(' + ')} are ${String(size.judgedKb)} KB gzipped together, over the ${String(size.limitKb)} KB budget (PLAN §11)`);
    }
  }
  for (const budget of missing) console.log(`::warning::no chunk matched the ${budget.name} budget; check scripts/bundle-budget.ts against the build output`);
}

if (process.argv[1]?.endsWith('bundle-budget.ts')) main();
