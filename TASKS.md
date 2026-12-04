# What Is In Your Sky Right Now — Task Breakdown

## Status

This file holds the open phase, v3.0.1; each closed phase's tasks are in its folder, moved byte for byte (FR-SDD-3).
Each phase's header rows (status, inputs, scope) are in [`docs/sdd/reference/breakdown-inputs.md`](docs/sdd/reference/breakdown-inputs.md).

| Phase | First … last task | Merged | File |
|---|---|---|---|
| mvp | R1 … H | 16 of 16 | [tasks.md](docs/sdd/phases/mvp/tasks.md) |
| v1 | R16 … R36 | 21 of 21 | [tasks.md](docs/sdd/phases/v1/tasks.md) |
| v1.1 | R37 … R55 | 19 of 19 | [tasks.md](docs/sdd/phases/v1.1/tasks.md) |
| v1.2 | R56 … R60 | 6 of 6 | [tasks.md](docs/sdd/phases/v1.2/tasks.md) |
| v1.3 | R62 … R65 | 5 of 5 | [tasks.md](docs/sdd/phases/v1.3/tasks.md) |
| v1.3.2 | P1 … P2 | 2 of 2 | [tasks.md](docs/sdd/phases/v1.3.2/tasks.md) |
| v1.4 | R67 … R72 | 7 of 7 | [tasks.md](docs/sdd/phases/v1.4/tasks.md) |
| v2.0 | R74 … R80 | 9 of 9 | [tasks.md](docs/sdd/phases/v2.0/tasks.md) |
| v2.1 | R83 … R100 | 19 of 19 | [tasks.md](docs/sdd/phases/v2.1/tasks.md) |
| v2.2 | P6 … P5 | 5 of 5 | [tasks.md](docs/sdd/phases/v2.2/tasks.md) |
| v2.2.1 | P7 … P9 | 3 of 3 | [tasks.md](docs/sdd/phases/v2.2.1/tasks.md) |
| v2.3 | R103 … R110 | 8 of 8 | [tasks.md](docs/sdd/phases/v2.3/tasks.md) |
| v2.4 | R111 … R118 | 8 of 8 | [tasks.md](docs/sdd/phases/v2.4/tasks.md) |
| v2.5 | R119 … R128 | 10 of 10 | [tasks.md](docs/sdd/phases/v2.5/tasks.md) |
| v2.6 | R129 … R135 | 8 of 8 | [tasks.md](docs/sdd/phases/v2.6/tasks.md) |
| v2.6.1 | R137 … R140 | 4 of 4 | [tasks.md](docs/sdd/phases/v2.6.1/tasks.md) |
| v2.7 | R141 … R145 | 5 of 5 | [tasks.md](docs/sdd/phases/v2.7/tasks.md) |
| v2.8 | R146 … R149 | 4 of 4 | [tasks.md](docs/sdd/phases/v2.8/tasks.md) |
| v2.9 | R150 … R153 | 4 of 4 | [tasks.md](docs/sdd/phases/v2.9/tasks.md) |
| v2.10 | R154 … R161 | 8 of 8 | [tasks.md](docs/sdd/phases/v2.10/tasks.md) |
| v2.11 | R162 … R165 | 5 of 5 | [tasks.md](docs/sdd/phases/v2.11/tasks.md) |
| v2.12 | R167 … R171 | 5 of 5 | [tasks.md](docs/sdd/phases/v2.12/tasks.md) |
| v2.13 | R172 … R181 | 10 of 10 | [tasks.md](docs/sdd/phases/v2.13/tasks.md) |
| v2.14 | R182 … R191 | 10 of 10 | [tasks.md](docs/sdd/phases/v2.14/tasks.md) |
| v2.14.2 | R192 | 1 of 1 | [tasks.md](docs/sdd/phases/v2.14.2/tasks.md) |
| v2.15 | R193 … R197 | 5 of 5 | [tasks.md](docs/sdd/phases/v2.15/tasks.md) |
| v2.16 | R198 … R205 | 8 of 8 | [tasks.md](docs/sdd/phases/v2.16/tasks.md) |
| v3.0 | R206 … R227 | 22 of 22 | [tasks.md](docs/sdd/phases/v3.0/tasks.md) |
| v3.0.1 | R228 … R241 | 0 of 14 | this file |

## v3.0.1 tasks

Cut 2026-12-02 from the phase folder `docs/sdd/phases/v3.0.1/` (`spec.md` Phase 2z.1; `plan.md` §2.56, §8.23, §9.20, §16.39).
Spec Phase 2z.1, "the sky first, reviewed": the owner's design review of 3.0.0 on a phone, with the desk captured after; each finding the smallest change that meets 3.0's own rule, or an amendment where the rule was wrong (V301-1..V301-23; the controls addendum's V301-22..V301-23 and D-1373 fold into R228, R230, R231 and R239).
Delivery is PLAN §16.39: fourteen tasks in six waves, the design system beside the two blockers in wave 1 (D-1322), every task on Opus but R240 on Sonnet, every task `Gate: auto` and merged by the driver; 3.0.0 is never tagged, and the tag `v3.0.1` and the deploy are the owner's.
Every task updates the documents its change touches: `docs/sdd/map.md`, the reference pages, `docs/sdd/gotchas.md` for a new trap, both catalogs (D-1243).
Decision blocks (§16.2): R228 D-1332..D-1334, R229 D-1335..D-1337, R230 D-1338..D-1340, R231 D-1341..D-1343, R232 D-1344..D-1346, R233 D-1347..D-1349, R234 D-1350..D-1352,
R235 D-1353..D-1355, R236 D-1356..D-1358, R237 D-1359..D-1361, R238 D-1362..D-1364, R239 D-1365..D-1367, R240 D-1368..D-1369, R241 D-1370..D-1372.

- [x] **R228 — The design system: option rows, the disabled edge, the ring**
  - **Lane:** ui
  - **Tier:** standard
  - **Turns:** 300
  - **Fallback:** off
  - **Review:** opus
  - **Gate:** auto
  - **Depends on:** —
  - **Reads:** FR-DS-12, FR-CTRL-17, FR-REV-9, FR-REV-16, FR-REV-17, FR-DS-13, FR-DS-14; D-1322, D-1330
  - **Goal:** on every page an option row's first word sits on the column, a disabled control has a dashed `--fg-dim` edge that shows on the night ground, and a focused control's ring is on its drawn box and never clipped by a scroller; the zoom keys hover and disable as a button does and `Card` has no frame; the gallery shows each in both themes.
  - **Satisfies:** FR-DS-12 as amended, FR-CTRL-17 as amended, FR-REV-9's primitives and scrollers, FR-REV-16, FR-REV-17
  - **Scope:** `primitives/{OptionToggle,ToggleGroup,TextButton,Field,Disclosure,Close,ZoomKeys,Card}.*` (the first option's negative margin, the disabled edge, the ring moved to the inner box, `ZoomKeys`' hover and disabled edges, `Card`'s frame gone), `tokens.css` (`--ring-room`), `global.css`'s focus rule, `ControlsSheet.module.css`, the rail's and the settings page's scrollers (`scroll-padding` and padding of `--ring-room` on every edge), `dev/primitives.*`, `scripts/contrast.ts` (`--fg-dim` on `--bg`), D-1330.
    `rhythm.spec.ts` measures an option row by its first word (the FR-DS-12 amendment's two cases); `focus.spec.ts` gains FR-REV-9's two checks.
  - **Deletes:** none
  - **Captures:** none (the `design` group is re-shot, its four files move)
  - **Out of scope:** `Field`'s `box` look (R231); the gaps between groups (R239).
  - **Done when:** `npm run check` green; `focus.spec.ts` and `rhythm.spec.ts` green on the new cases; the primitives' tests cover the disabled and focus forms; `contrast.ts` green in both themes.

- [x] **R229 — The strip in two rows, the name whole, the list's passes, the city link** (row 1 names a set place; the capture is shot paused: D-1335, D-1336)
  - **Lane:** live
  - **Tier:** standard
  - **Turns:** 400
  - **Fallback:** off
  - **Review:** opus
  - **Gate:** auto
  - **Depends on:** —
  - **Reads:** FR-STRIP-1, FR-STRIP-6, FR-STRIP-7, FR-REV-4, FR-REV-14, FR-FAINT-1, US-67; D-1322, D-1323, D-1268
  - **Goal:** on a phone the strip reads `[ejemplo] Salta · Próximo` over `Titan 4B R/B · 20:23 · en 3 h 50  ▶ ver`, the name whole idle and playing, in both languages; it never offers a pass the list hides; the city opens the place dialog; on a desk the head says `fijado` only while paused.
  - **Satisfies:** FR-STRIP-1 as amended, FR-STRIP-7, FR-REV-4, FR-REV-14, US-67 AC3 and AC5
  - **Scope:** `components/live/NextPassStrip.{tsx,module.css}` (two rows, the name's clamp, the give-way order, the city link, the `held` word), `src/lib/nextPassStrip.ts` (`STRIP_NAME_MAX_CH`, `showFaint`), `Live.tsx` (`ClockedStrip`'s props: `showFaint`, `openPlace`; the overlay's buttons a row higher), the `live` catalog keys, D-1323.
  - **Deletes:** `live-strip.spec.ts`'s one-row assertions; `NextPassStrip.test.tsx`'s name-first give-way case.
  - **Captures:** `live-strip-watch` (390, touch, both themes and languages: a pass playing, `● volver a en vivo`), with its manifest row.
  - **Out of scope:** the watch's pace (R235); the header and the day line (R232).
  - **Done when:** `live-strip.spec.ts` at 390 × 844 and 360 × 740, English and Spanish, idle and playing: the name's `scrollWidth ≤ clientWidth`, two line boxes, the rise time visible; a tap on the city opens the dialog; `nextPassStrip.test.ts`'s faint case; `npm run check` green.

- [x] **R230 — No question on opening** — `SkyViewLayout.tsx` already listened on the full form, so only its comment changed; `Live.test.tsx` and `PassDetail.test.tsx` (tests, not the sources) now tap the sky before answering (D-1339); `AskDialog`'s backdrop keeps focus on `[ allow ]` after the opening tap (D-1340).
  - **Lane:** window
  - **Tier:** standard
  - **Turns:** 300
  - **Fallback:** off
  - **Review:** sonnet
  - **Gate:** auto
  - **Depends on:** —
  - **Reads:** FR-PHONE-17, FR-PHONE-2, FR-STRIP-5, FR-CTRL-9 as amended, US-67; D-1324, D-1273, D-175, D-986
  - **Goal:** a first visit on an iPhone opens on the sky with no dialog; the question comes at the first tap on the sky, and `follow` asks the system directly.
  - **Satisfies:** FR-PHONE-17 as amended, US-67 AC1, US-62 AC4; FR-CTRL-9 as amended (its test)
  - **Scope:** `components/sky/useFollow.ts` (`asking` false at mount, the compact arm, `follow`'s press), `components/sky/SkyViewLayout.tsx` (`onFirstTouch` on compact; `SkyViewLayout.test.tsx`'s case that compact draws no `[data-zoom-row]`), D-1324; a `window` task crossing into `components/sky/` by name, never `Live.tsx` or `PassDetail.tsx`.
  - **Deletes:** `useFollow.test.tsx`'s "shown at mount" and "shown at the first reading with a north" cases.
  - **Captures:** none
  - **Out of scope:** the dialog's look (unchanged).
  - **Done when:** `useFollow.test.tsx`'s new cases; `follow-ask.spec.ts` at 390 × 844 with an iOS-like stub: no `role="dialog"` on load, one after a tap on the sky, none after a drag; `npm run check` green.

- [x] **R231 — One place form; the settings page's gaps** — `StatusLine under` has two modes, since a lone button is `--tap` tall on wide too (D-1342)
  - **Lane:** ui
  - **Tier:** standard
  - **Turns:** 300
  - **Fallback:** off
  - **Review:** sonnet
  - **Gate:** auto
  - **Depends on:** R228
  - **Reads:** FR-OPEN-5, FR-LAND-4, FR-REV-3 (the settings part), FR-REV-18, FR-REV-19, FR-DS-12, FR-CTRL-1, FR-CTRL-7; D-1330, D-1373
  - **Goal:** the place dialog and the settings page show the same place group: the input in a `SettingRow`, then `Usar mi ubicación` (primary) and `lat, lon`, `continuar` at the edge, no frames; the place and browser groups are 36 px apart with or without saved places; the active suggestion has the option block's radius; progress and errors stand 6 px under the drawn box in both forms; `continuar`'s hit box is its own width.
  - **Satisfies:** FR-OPEN-5 and FR-LAND-4 as amended, FR-REV-3's settings clauses, FR-REV-18, FR-REV-19
  - **Scope:** `location/{PlaceDialog,LocationInput,PlacePicker,CoordsInput}.*`, `primitives/Field.*` (the `box` look deleted), `primitives/StatusLine.*` (D-1373), `Settings.tsx` (no empty saved-places slot), the catalogs' `Lugar` / `Place` label.
  - **Deletes:** `PlaceDialog.test.tsx`'s framed-field cases; `Field.test.tsx`'s `box` case.
  - **Captures:** `place-dialog` (390 and 1280), `place-suggest` (390 and 1280: `Bue` typed, the second row active, the geocoder from a fixture) and `settings-example` (390 and 1280: the example as the observer), both themes and languages, with their manifest rows.
  - **Out of scope:** the place line's spaces (R234); the rail's gaps (R239).
  - **Done when:** `PlaceDialog.test.tsx` (no framed field, `continuar`'s left at the group's edge, the three ways); `PlacePicker.test.tsx`'s active row radius; `rhythm.spec.ts` on the dialog at 390 × 844 and 1280 × 800 and on settings with the example, with FR-REV-19's line gaps and `continuar`'s width; `npm run check` green.

- [x] **R232 — The phone's first screen: the header, the day line, the disclosure** (the box gives the header 55 px, also on the turned phone; the pass detail's facing row is untouched: D-1344..D-1346)
  - **Lane:** live
  - **Tier:** standard
  - **Turns:** 300
  - **Fallback:** off
  - **Review:** opus
  - **Gate:** auto
  - **Depends on:** R228, R229
  - **Reads:** FR-REV-1, FR-DARK-3, FR-REV-11, FR-LAND-6, FR-CTRL-5, FR-COMP-1, US-67; D-1325, D-1270
  - **Goal:** a phone's first screen shows the mark and `en vivo` / `satélites` / `ajustes`, by day the line `De día · los satélites se ven al anochecer` on the sky, and a facing readout `▸ Hacia el S …` named for the picker it opens.
  - **Satisfies:** FR-REV-1, FR-DARK-3 as amended, FR-REV-11, US-67 AC2 and AC4
  - **Scope:** `Live.tsx` (the compact landmark renders `Header`; the day line into the overlay's `.hintArea`; the readout's space and `Disclosure` label), `Live.module.css`, `ShownTime.tsx` (`ContextLine` without `skyWord`), `components/sky/ControlsSheet.tsx`'s page links removed (by name), the window's fit tests measured again, the catalogs, D-1325.
  - **Deletes:** the sheet's page-link assertions in `live-compact.spec.ts`.
  - **Captures:** `live-first` (390, touch: a first visit as it opens) and `live-day` (390 touch and 1280: noon), both themes and languages, with their manifest rows.
  - **Out of scope:** `Up now` in the sheet (R237); the sheet's headings and gaps (R239).
  - **Done when:** `live-compact.spec.ts` at 390 × 844 and 360 × 740 (header visible, `en vivo` current, no page link in the sheet); `dark-sky.spec.ts` (the day line in the box with the sheet closed, absent at twilight, no `De día` in the sheet); `controlRows.test.ts`; `npm run check` green.

- [x] **R233 — `Legend`'s one form, the Sun and the Moon always**
  - **Lane:** chart
  - **Tier:** standard
  - **Turns:** 300
  - **Fallback:** off
  - **Review:** sonnet
  - **Gate:** auto
  - **Depends on:** R228
  - **Reads:** FR-REV-2, FR-NOW-2, FR-NOW-3; D-1326, D-1262
  - **Goal:** the legend has one form, FR-NOW-2's, with the Sun's and the Moon's rows at every altitude, its rows starting at the column's edge.
  - **Satisfies:** FR-REV-2's legend clauses
  - **Scope:** `skychart/Legend.{tsx,module.css}` (the compact branch and its indent deleted, `upOnly` the only form), `src/lib/legend.ts` (the Sun and the Moon always), the `chart` catalog keys removed, D-1326.
  - **Deletes:** `Legend.test.tsx`'s compact-form cases.
  - **Captures:** none
  - **Out of scope:** the sheet's wiring and the count lines (R237).
  - **Done when:** `Legend.test.tsx`: nothing up with the Sun at −30° and the Moon below the horizon gives the empty line and both rows; `npm run check` green.

- [x] **R234 — The pass page and its cards: back, share, the cloud tag, the status line, the place line, the page name** — on the phone's sheet `stars` is the view row's second line, since the three never fit one at 390 px (D-1350)
  - **Lane:** ui
  - **Tier:** standard
  - **Turns:** 300
  - **Fallback:** off
  - **Review:** sonnet
  - **Gate:** auto
  - **Depends on:** R231
  - **Reads:** FR-REV-5, FR-REV-6, FR-REV-7, FR-REV-8, FR-REV-10, FR-REV-12, FR-CTRL-5, FR-CTRL-13, FR-CTRL-14
  - **Goal:** the pass page's back reads `← volver` with no box, share sits at the `View` row's right, a card's cloud forecast is `[cubierto]`, `ver 19 tenues` is a link and no `·` hangs outside the column, the place line reads `Salta · ejemplo`, and the settings page's name is `--fg`.
  - **Satisfies:** FR-REV-5, FR-REV-6, FR-REV-7, FR-REV-8, FR-REV-10, FR-REV-12
  - **Scope:** `components/sky/SkyHead.*`, `PassDetail.tsx` (share in the view row, its own row gone), `passes/{PassCard,FaintToggle}.*`, the list's status line, `weather/CloudBadge.*`, `common/{PlaceLine,Header}.*`, the catalogs.
  - **Deletes:** `pass-page.spec.ts`'s `pass-share` row assertion.
  - **Captures:** none
  - **Out of scope:** the pass page's loop (unchanged, D-1327); compass points (R238).
  - **Done when:** `pass-page.spec.ts` at 390 × 844, 1024 × 768 and 1280 × 800 (the back's words and no border, one share at the view row's top, the faint control with no border, the status line inside the column); `PassCard.test.tsx`, `PlaceLine.test.tsx`, `Header.test.tsx`; `npm run check` green.

- [x] **R235 — Watch plays the pass slowly and loops** — the loop is `usePlayback`'s `watch` (D-1353), so `usePlayback.ts` and `PlaybackControls.tsx` changed too.
  - **Lane:** live
  - **Tier:** standard
  - **Turns:** 300
  - **Fallback:** off
  - **Review:** sonnet
  - **Gate:** auto
  - **Depends on:** R232
  - **Reads:** FR-STRIP-2, FR-STRIP-4, FR-TONIGHT-5, FR-TONIGHT-2; D-1327, D-1269
  - **Goal:** `▶ ver` plays a one-minute pass in 10 s, holds 2 s at the set and starts again from the rise, at both widths, until the reader pauses, moves the time or goes back to live.
  - **Satisfies:** FR-STRIP-2 and FR-TONIGHT-5 as amended
  - **Scope:** `src/lib/playback.ts` (`watchRate`, `watchLoop`, `WATCH_PASS_MIN_S`, `WATCH_HOLD_MS`), `Live.tsx`'s `watchPass` and the loop's end conditions; not `PassDetail.tsx` (D-1327).
  - **Deletes:** none
  - **Captures:** none
  - **Out of scope:** the speed row's look at real time (R236).
  - **Done when:** `playback.test.ts` (6×, 36×, 60×; `WATCH_HOLD_MS` equals `LOOP_HOLD_MS`); `Live.test.tsx` with a fake clock (set at 10 s, held 2 s, back at the rise); `live-strip.spec.ts`'s pace check at 390 × 844; `npm run check` green.

- [x] **R236 — The desk's `Time` at real time**
  - **Lane:** window
  - **Tier:** standard
  - **Turns:** 300
  - **Fallback:** off
  - **Review:** sonnet
  - **Gate:** auto
  - **Depends on:** R230, R235
  - **Reads:** FR-REV-13, FR-NOW-1, FR-STRIP-4, FR-STRIP-6; D-1327, D-1270
  - **Goal:** on a desk the live sky can be paused from `Time` at once: `❚❚ pausa` and the four speeds are there at real time, `1×` pressed, and no speed is pressed while a watch loops.
  - **Satisfies:** FR-REV-13; FR-STRIP-2's wide speed-row clause
  - **Scope:** `components/sky/time/**` (the `window` lane by name, as R223), the props it reads from the live page already passed; if `Live.tsx` must change, one prop, named in the task's decisions.
  - **Deletes:** none
  - **Captures:** none
  - **Out of scope:** the strip (R229).
  - **Done when:** `live-rail.spec.ts` at 1280 × 800 on load (`❚❚` and four speeds, `1×` pressed; a press pauses the clock and the line shows the offset after 2 s); `npm run check` green.

- [x] **R237 — One `Up now` in the sheet; the counts under `Up from`** — `liveRows.ts` (the sheet ends on `conditions`) changed too (D-1359).
  - **Lane:** live
  - **Tier:** standard
  - **Turns:** 300
  - **Fallback:** off
  - **Review:** sonnet
  - **Gate:** auto
  - **Depends on:** R233, R235
  - **Reads:** FR-REV-2, FR-NOW-1..3, FR-LAND-3 and FR-NOW-1 as amended (`faint`); D-1326
  - **Goal:** the phone's sheet shows `Arriba ahora` with `Ningún satélite arriba`, the Sun's and the Moon's rows and the `Nubes` and `Luna` rows, as the desk's rail does; the star count and the planets line sit under `Sobre Salta` at both widths.
  - **Satisfies:** FR-REV-2; FR-LAND-3 and FR-NOW-1 as amended
  - **Scope:** `Live.tsx` (the sheet's satellites group is `LiveUpNow` with `LiveSkyRows`), `screens/sky/live/Group.tsx`, `components/live/UpFrom.*` (the count lines under the heading), `live-layers.spec.ts`'s `faint` case comment, D-1326.
  - **Deletes:** the sheet's `Satélites (n)` assertions in `live-rail.spec.ts` and `live-compact.spec.ts`.
  - **Captures:** none
  - **Out of scope:** the gaps between the groups (R239).
  - **Done when:** `live-rail.spec.ts` at 1280 × 800 and in the 390 × 844 sheet (the same heading and row texts; the count line under `Up from`'s heading); `npm run check` green.

- [x] **R238 — Spanish compass points**
  - **Lane:** chart
  - **Tier:** standard
  - **Turns:** 300
  - **Fallback:** off
  - **Review:** sonnet
  - **Gate:** auto
  - **Depends on:** R233
  - **Reads:** FR-I18N-4 as amended, FR-I18N-2; D-1328, D-70
  - **Goal:** in Spanish every abbreviated point writes west as `O` (`OSO`, `NO`, …): the strip, `Up now`, `Up from`, the cards, the path line, the planets line and the horizon letters of the globe, the dome and the window.
  - **Satisfies:** FR-I18N-4 as amended
  - **Scope:** `src/lib/compass.ts` (a table per language, `setCompassLanguage`), the one file that applies the language (named in the task's decisions), the globe's, the dome's and the window's horizon letters (the window by name), a test that fails on an `'W'` point literal outside `compass.ts`, D-1328.
  - **Deletes:** none
  - **Captures:** none (every Spanish capture with a point moves at R241)
  - **Out of scope:** spelled-out compass names (already translated).
  - **Done when:** `compass.test.ts` (16 points × 2 languages); a component test of the strip and a card in Spanish; `npm run check` green.

- [x] **R240 — The update bar with a real worker** — Chromium routes `sw.js`'s registration fetch but not its update check, so the real-worker case skips with that reason and the faked worker covers all three pages at both sizes (D-1368).
  - **Lane:** data
  - **Tier:** light
  - **Turns:** 300
  - **Fallback:** off
  - **Review:** sonnet
  - **Gate:** auto
  - **Depends on:** R234 (a placement that keeps three sessions a wave, not a code dependency, §16.39)
  - **Reads:** FR-REV-15, FR-UPD-1, FR-UPD-2; D-1329
  - **Goal:** the update bar's e2e shows the bar on compact `#live`, `#pass` and `#settings` from a waiting worker the browser made, with the sky's box below it.
  - **Satisfies:** FR-REV-15
  - **Scope:** `tests/e2e/update-banner.spec.ts` (the route that serves `sw.js` changed; the fake kept as the fallback case), D-1329.
  - **Deletes:** none
  - **Captures:** none
  - **Out of scope:** the bar's code (unchanged unless the test finds a bug, which becomes a finding).
  - **Done when:** `update-banner.spec.ts` green at 390 × 844 and 1280 × 800, or its real-worker case skipped with the browser's reason and the fallback green; `npm run check` green.

- [x] **R239 — One rhythm, measured where it broke** — a group gap is drawn box to drawn box (D-1365); the walk's fixes were the sky's ring, the skip link and the phone's numbers region, and `controls` was already a stop (D-1367).
  - **Lane:** ui
  - **Tier:** standard
  - **Turns:** 400
  - **Fallback:** off
  - **Review:** opus
  - **Gate:** auto
  - **Depends on:** R234, R236, R237, R238
  - **Reads:** FR-REV-3, FR-REV-9, FR-DS-12, FR-NOW-1, FR-CTRL-10, FR-CTRL-17; D-1330, D-1373
  - **Goal:** the phone's sheet has `Vista` and `Hora` headings and every group 36 px apart; the desk's rail has every pair of groups 36 px apart, a pass up or not; every `Up now` and `Up from` row starts at the column's edge; a keyboard walk of every page at both widths finds a whole ring on every control's drawn box, and reaches `controls` on the phone.
  - **Satisfies:** FR-REV-3, FR-REV-9's walk
  - **Scope:** `components/sky/ControlsSheet.*` (the gap, the `View` and `Time` headings), the rail's slots and `Legend` and `UpFrom` row CSS (the `live` and `chart` files by name, alone in the wave), `rhythm.spec.ts` (FR-REV-3's measures at 390 × 844, 1024 × 768 and 1280 × 800, nothing up and a pass up; the wide pass list's rows at `--control-h`); `focus-walk.spec.ts` (new: FR-REV-9's walk, fixing what it finds, `controls`' tab stop on compact `#live` included).
  - **Deletes:** none
  - **Captures:** `live-rail` (1024 and 1280: the whole rail scrolled, nothing up), both themes and languages, with its manifest row.
  - **Out of scope:** the release (R241).
  - **Done when:** `rhythm.spec.ts` and `focus-walk.spec.ts` green on every case; `one-scroll.spec.ts` still green; `npm run check` green.

- [ ] **R241 — 3.0.1**
  - **Lane:** docs
  - **Tier:** standard
  - **Turns:** 300
  - **Fallback:** off
  - **Review:** sonnet
  - **Gate:** auto
  - **Depends on:** R239, R240
  - **Reads:** FR-DS-14, the phase's definition of done; D-1331
  - **Goal:** `main` reads 3.0.1 with the release record written: the moved captures by requirement against `f7ca9988`, the bundle table, F-104..F-106 open; the capture run, the tag and the deploy are left to the owner.
  - **Satisfies:** the definition of done's version, budget, captures and debt items
  - **Scope:** `docs/sdd/workflows/release.md`'s steps without the in-session shoot; `docs/sdd/phases/v3.0.1/release.md`; `scripts/bundle-budget.ts`; `tests/docs/accuracy.test.ts`'s record; `README.md`'s version; `package.json` and the lockfile's root at 3.0.1.
  - **Deletes:** none
  - **Captures:** none (the owner's `captures.yml` run shoots the set)
  - **Out of scope:** the tag, the deploy, `captures.yml` and the iPhone run (the owner's).
  - **Done when:** `npm run check` and `npm test` green; `npm run bundle:budget` green with every row within 1 KB of 3.0.0 or named; `tests/docs/accuracy.test.ts` points at the record.

Waves: **wave 1** R228, R229, R230; **wave 2** R231, R232, R233; **wave 3** R234, R235, R238; **wave 4** R236, R237, R240; **wave 5** R239; **wave 6** R241.
