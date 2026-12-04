# v3.0.1 — PLAN.md sections

Phase file of PLAN.md (FR-SDD-3); ids resolve through `docs/sdd/ids.md`.

### 2.56 v3.0.1 decisions (2026-12-02; D-1373 from the controls addendum)

- **D-1322 — The design system's task runs beside the two blockers.**
  (FR-DS-14, V301-1, V301-2, V301-3.) R228 (the option row, the disabled edge, the ring) is wave 1's `ui` task and the only one to touch `src/ui/components/primitives/**` and `global.css`'s focus rule that wave.
  The blockers run beside it, as D-1224 let R207 and R208 run beside R206: R229 (the strip) and R230 (the question) add no control and restyle none; R229's city link is today's `TextButton link`, whose look R228 does not change.
  Every other screen task depends on R228; nothing is tagged or deployed between waves (V301-1).
- **D-1323 — The strip's two rows are a grid, and the name's width is a clamp.**
  (FR-STRIP-1 as amended, FR-STRIP-7, FR-REV-4.) `NextPassStrip`'s compact text becomes two rows: row 1 the tag, the city and the lead, row 2 the name, the tail and the button.
  The name is `flex: 0 0 auto` with `max-inline-size: calc(STRIP_NAME_MAX_CH * 1ch)` and an ellipsis past it; the tail is the only part of row 2 that shrinks; in row 1 the lead shrinks before the city and the tag is `flex: none`.
  `STRIP_NAME_MAX_CH` (14) is exported by `src/lib/nextPassStrip.ts`; the overlay's `follow`, `controls` and the hint stand a row higher than D-1268 put them.
  `nextPassStrip(passes, at, { showFaint })` skips `isFaint` passes unless `showFaint`, which it reads from the same place `useListedPasses` does, so the list and the strip can never disagree (FR-REV-4).
  The city link is `TextButton link` calling the header's place-dialog opener (`openPlace`), the tag inside it a `Tag`.
- **D-1324 — The question waits for a gesture.**
  (FR-PHONE-17 as amended.) In `useFollow.ts`, `asking` starts false at mount on every platform, and the first reading with a north no longer raises it.
  On compact with nothing asked this visit the page is armed, as FR-PHONE-2's saved grant arms it: the lift of the first tap on the sky raises `asking` (the dialog, whose `[ allow ]` is the activation), a drag or a pinch does nothing; `follow`'s press runs `requestOrientationAccess()` itself and marks the visit asked.
  `SkyViewLayout`'s capture-phase `onFirstTouch` (today wide only) is wired on compact too; `Live.tsx` and `PassDetail.tsx` keep rendering `FollowAsk` from the hook's result unchanged.
- **D-1325 — The compact live page renders `Header`, and the sky's box gives it the row.**
  (FR-REV-1, FR-DARK-3 as amended, FR-REV-11.) `Live.tsx`'s compact landmark renders `Header` (the mark and the three tabs, as `#pass` does) in place of the `display: contents` wrapper; `SkyHead`'s time line stays inside the box.
  The box loses one header row (about 48 px at 390 × 844); the window's fit tests are measured again and their expectations moved in the same task.
  The daytime line leaves `context` and is drawn by the overlay's `.hintArea`, above `SkyHint`; `ContextLine` drops `context.skyWord`.
  The facing readout's words get a leading space and the `Disclosure` a `label` naming the picker.
- **D-1326 — `Legend` has one form.**
  (FR-REV-2, D-1262 superseded for `Up now`.) `Legend`'s compact branch (`chart.legend.empty`, `chart.legend.sun`, `moonLit`, the three-cell indent) is deleted and `upOnly` becomes the only form, on the live sheet and the pass sheet; the Sun's and the Moon's rows are drawn at every altitude (`sunListed`'s −18° reach no longer applies to them).
  The compact sheet's satellites group is `LiveUpNow` with `LiveSkyRows`, as the rail's; `UpFromField`'s count and planets lines move under the `Up from` heading at both widths.
- **D-1327 — Watch gets the pass page's loop, in the live lane.**
  (FR-STRIP-2 as amended, FR-TONIGHT-5 as amended, FR-STRIP-4.) `src/lib/playback.ts` gains `watchRate(pass)` (the visible duration ÷ `WATCH_PASS_MIN_S`, clamped to 1–60) and `watchLoop` (play from rise − lead, hold `WATCH_HOLD_MS` at the set, start again).
  `PassDetail.tsx` keeps its own `LOOP_SPEED` and `LOOP_HOLD_MS` this phase (it is R234's file in the same wave); `playback.test.ts` pins `WATCH_HOLD_MS` equal to `LOOP_HOLD_MS`, and merging the two loops is left to a later phase.
  `autoSpeed` is not consulted while a watch loop runs; the loop ends at a pause, a time move or `● back to live`.
  On wide the speed row has no pressed option during the loop; a press leaves the loop at that speed.
- **D-1328 — The compass learns the language once, where the language is applied.**
  (FR-I18N-4 as amended.) `src/lib/compass.ts` keeps `compassPoint(az)` and gains a table per language and `setCompassLanguage(lang)`, called by the code that applies the language before the first render and on a change (D-70), so no caller changes its signature.
  The globe's, the window's and the dome's horizon letters read `compassPoint` at 0°, 90°, 180° and 270° instead of their own literals.
  A test fails on an `'W'` literal used as a point outside `compass.ts`.
- **D-1329 — The update bar's e2e makes the waiting worker by serving `sw.js` twice.**
  (FR-REV-15.) The spec registers the built `sw.js`, then routes the next request for it to the same bytes plus a comment, calls `visibilitychange`, and waits for the bar; Chromium routes a worker script's fetch when the context allows service workers.
  If it does not, the test skips with that reason, and the fake `navigator.serviceWorker` of 3.0 stays as the fallback case.
- **D-1330 — An option row aligns its words; the ring is the drawn box's.**
  (FR-DS-12 as amended, FR-CTRL-17 as amended, FR-REV-9.) The first option of an `OptionToggle` row or a `ToggleGroup` has `margin-inline-start: calc(-1 * var(--control-pad))`, so its word sits on the column; `rhythm.spec.ts` measures an option row by its first word, not its first box.
  Every primitive with an inner box moves the global ring from the element to that box (`:focus-visible > .box`): `TextButton`, `OptionToggle`, `ToggleGroup`, `Disclosure`, `Close`'s glyph, `ZoomKeys`' faces (FR-REV-9 as widened); the pass times' rows and `follow` take it through those primitives.
  A new token `--ring-room` (`--focus-ring` + `--focus-offset`) is the padding on every edge and the `scroll-padding` of every scrolling container (`ControlsSheet`'s body, the rail, the settings page's `main`).
  `ZoomKeys` takes `TextButton`'s hover and disabled edges (FR-REV-16) and `Card` loses its frame (FR-REV-17), in the same task, since both are primitives.
  The disabled edge is `1px dashed var(--fg-dim)`; `contrast.ts` checks `--fg-dim` on `--bg` at 3 : 1 in both themes.
- **D-1373 — A status line measures from the drawn box.**
  (FR-REV-19, FR-REV-18, V301-23.) `StatusLine` after a control pulls itself up by the control's hit extension (`calc(var(--gap-row) - (var(--tap) - var(--control-h)) / 2)` on compact, `--gap-row` where there is none), so the gap is the drawn box's on every form; a lone `TextButton` on its row is `justify-self: start`, so its hit box is its own width.
  The place picker's active row takes `--control-radius`.
  The keyboard walk (`focus-walk.spec.ts`) runs in R239, after every screen task, so it measures the last tree.
- **D-1331 — The release is 3.0.1, measured against 3.0.0.**
  (V301-1.) The release task re-shoots the capture set with `captures.yml` against `f7ca9988` as the base, names every moved capture by requirement, lists F-104..F-106 as open, sets `package.json` to 3.0.1, and leaves the tag `v3.0.1` and the deploy to the owner.
- **D-1338 — Compact's arm is its own flag, and it opens the question on every platform.** *(R230)*
  (FR-PHONE-17 as amended, D-1324, D-986.) `useFollow` keeps `armed` as FR-PHONE-2's wide arm (a saved grant, `turnOn` at the first tap) and adds `prompt`, compact's arm: true at mount where the sensor passes, nothing was answered this visit and the page does not already follow (Android with a saved allow still follows from the first reading with a north, unasked).
  `firstTouch` is `raise` on compact while `prompt` holds and `turnOn` on wide while `armed` holds; `raise` reads `FOLLOW_ASKED_KEY` again, so a question answered on another page of the visit meanwhile stays closed.
  A phone with no request (Android, a touch laptop) is asked at its first tap too, since the amended text names no platform; a touch laptop is no longer asked by a reading it never sends.
  `turnOn` marks the visit asked on compact only: on wide the question is never shown, and a desk press should not answer a later phone page's question.
- **D-1339 — The pages' unit tests tap the sky before answering.** *(R230)*
  `Live.test.tsx` and `PassDetail.test.tsx` (the tests, not the pages, which D-1324 keeps unchanged) now open the question with a pointer tap on the drawing, as `follow-ask.spec.ts` does with a touch tap; a drag is a CDP touch sequence.
- **D-1340 — A press on the dialog's backdrop keeps focus where it is.** *(R230)*
  (FR-PHONE-17's "focus on `[ allow ]`", D-1324.) The question now opens at a tap's lift, and the browser's compatibility `mousedown` that follows the lift lands on the freshly drawn overlay and blurs `[ allow ]` to the body.
  `AskDialog`'s overlay prevents the default of a `mousedown` whose target is the overlay itself, so focus stays on `[ allow ]`; a press on the frame or a button is the browser's as before. This is the only change outside the brief's scope, and the dialog's look is unchanged.
  `follow-ask.spec.ts` checks the question by its test id, not by `role="dialog"`: the pass detail is itself a dialog.
- **D-1368 — Chromium does not route the update check of `sw.js`, so the real-worker case skips.** *(R240)*
  (FR-REV-15, D-1329.) Under Playwright 1.62's Chromium, `context.route('**/sw.js')` sees the registration's fetch but not the fetch `registration.update()` makes, which the browser process makes on its own; neither `page.route` nor a browser-level CDP `Fetch.enable` sees it either, so the second, changed `sw.js` can never be served.
  The real-worker case checks this with one unchanged `update()` before the release and skips with that reason when the route count does not move; it stays in the spec, so a browser that does route the check runs it.
  The faked `navigator.serviceWorker` fallback runs on `#live`, `#pass` and `#settings` at both sizes (R220's coverage), and both cases now expect every sky box to start at or below the bar's bottom edge.
- **D-1332 — The ring moves by two global classes.** *(R228; FR-REV-9, D-1330.)*
  A primitive marks its hit box `ring-host` and its drawn box `ring-box`; `global.css` drops the outline on a focused host and draws the one ring on its box, so the ring stays one rule in one sheet (D-704) and a module restates nothing.
  `TextButton`'s boxed forms (the plain and accent box, `pressed`), `OptionToggle`, `Disclosure`, `Close` and `ZoomKeys` carry the pair; `link`, `bare` and `note` have no inner box and keep the ring on the element.
  The global sheet's literal count rises by the three outline lines.
- **D-1333 — A scroller's start has room for the hanging block too, given back as a margin.** *(R228; FR-REV-9, FR-DS-12.)*
  `--ring-room` alone would clip an on option's block, which hangs `--control-pad` past the column: the controls sheet's body, the rail and the wide settings `main` take `--ring-room` on every edge and a cell more at the inline start, with the same negative margin, so the column does not move.
  They write `--cell`, not `--control-pad`, which only primitives read (FR-DS-10).
  The first option is `.option:not(.inRow):first-child`: a group with a prefix and a dense row keep their starts.
- **D-1334 — Only a card that is a control loses its frame.** *(R228; FR-REV-17.)*
  FR-REV-17 names `emphasis`'s `--edge` frame and the accent on hover; a `button` or `a` card now draws no frame and takes `--hover-ground` under the pointer. A card that is no control (the next event's `section`, the place group) keeps its `--rule` frame: a divider, not a control's edge.
  `ZoomKeys`' disabled face is dashed on its own edges; its end edge is the next key's start edge and stays solid.
- **D-1335 — Row 1 names the place, and row 2 gives by whole parts.** *(R229)*
  (FR-STRIP-1 as amended, FR-STRIP-7, D-1323.) With a place set, row 1 is the place's name and the lead (`Neuquén · Next`), the name plain text; while the example is the observer it is the `[example] <city>` link. Row 2 wraps into a hidden second line, so the rise time is read whole or not at all, never `20:2…`.
  The parts give in this order (`data-give`): the countdown or the look, with an ellipsis; the time, whole; the lead; the place's name. The tag, the example's city link and the pass's name never give; the name is clamped at `STRIP_NAME_MAX_CH` instead.
- **D-1336 — `live-strip-watch` is shot paused, at 390 alone.** *(R229)*
  (US-67 AC3, FR-CAP-1.) A playing frame never settles, so the capture presses `▶ watch` under reduced motion, where it lands paused at the watch's start (D-1268): the strip's two rows with `● back to live` in `▶ watch`'s place. A desk's strip is the rail's head, which `live-tonight` at 1280 already shows; the e2e spec, not the capture, proves the strip while playing.
- **D-1374 — With the faint passes hidden, the next-event block picks among the bright ones.** *(R229, the review's finding on `nextPassStrip.ts`; owner's call, 2026-12-03.)*
  (FR-FAINT-1 as amended, FR-REV-4, D-1323.) FR-FAINT-1 exempted the pass the next-event block names, while FR-REV-4 has the strip skip faint passes, so at the DAWN seed in Neuquén the list led with the faint `Titan 4B R/B` (+4.5) and the strip named `SL-16 R/B (Cosmos 2369)`.
  This supersedes the next-event exemption while the faint passes are hidden: the block chooses its pass from the passes not faint by their own figures, the ISS and the open pass still never faint (`lib/faint.ts`'s `nextEventCandidates`).
  So the satellites list, the block, the strip and the desk rail's head all name SL-16. Faint passes shown, nothing changes: the block names the first pass and its card is not tagged.
  No cycle: the candidates are read off the figures and the two remaining exemptions, never off the next event.
  `useListedPasses`' `faint` is then the passes the switch hides in both states, so FR-FAINT-2's one number holds (`show 5 faint` / `hide 5 faint` on the stored run); `faintIds` leaves the shown next-event pass untagged.
  `Live.tsx`'s highlighted pass (the window's facing and the landmark line's) still reads every pass: moved to the candidates, the window's `Reset view` and its opening camera part on a pass with no legend key (`window-zoom.spec.ts`), a `chart`-lane follow-up.
- **D-1347 — The one form has no row for a hidden object.** *(R233; FR-REV-2, D-1326.)*
  `upNowRows` already left FR-LIVE-6's hidden objects out of wide's `Up now` (R217: not a visible satellite); with the compact branch gone, the compact sheet and the pass sheet lose their `Envisat · in shadow` rows too. The drawing keeps the dimmed marker and its key; the reason's words now live nowhere, a follow-up for R237 or a spec change.
- **D-1348 — `SkyChart`'s `moonPhase` and `legendUpOnly` go, and `Live.tsx` with them.** *(R233; D-1326.)*
  With one form there is nothing for either prop to choose, so they are deleted rather than ignored; the two lines of `Live.tsx` that passed them go too, the only edit to a live screen (§16.39's wave-2 note says R233 edits none). `bodies.ts`'s `sunListed` goes: `bodyLines` lists both bodies at every altitude.
- **D-1362 — `useT.ts` applies the compass language, in the provider's render and in `applyLocale`.** *(R238; FR-I18N-4 as amended, D-1328, D-70.)*
  `I18nProvider` calls `setCompassLanguage(locale)` in its body, not in its effect, so the render that switches the language already draws the new letters; `applyLocale`, which `main.tsx` calls before the first render, calls it too.
  The jsdom test setup sets the compass back to English after each test, as a fresh page starts. `SkyDome`'s label memo lists `locale` as a dependency (lint disabled with the reason) so a switch places the letters again; the globe rewrites its four in `writeWords`.
- **D-1363 — The id and the letters are two things: `compassId` and `CompassLabel`.** *(R238; D-1328.)*
  `CompassPoint` stays the language-free id (`W`): the spelled-out names, the facing picker's options, `bearingOf`, and every `data-anchor` and `data-compass` key on it, so no selector or test id changes with the language. `compassPoint` returns a `CompassLabel` (either language's letters); the message parameters that only show a point take that type.
  `phrases.ts` reads `compassId`, because its directions index the spelled-out names. The facing picker writes its points with `compassLabel(id)`, and `FACING_POINTS` is built from `compassId` every 45°; the polar view's four letters read `compassPoint` as the dome's, globe's and window's do.
- **D-1364 — The literal test covers every point with a W, outside tests and one coordinate field.** *(R238; D-1328.)*
  `compassLiterals.test.ts` fails on a quoted `W`, `SW`, `NW`, `WSW`, `WNW`, `SSW` or `NNW` in any non-test source under `src/` but `compass.ts`; tests are exempt because they assert what English draws. `CoordsInput.tsx` is exempt by name: its `W` is a longitude's hemisphere, not a point.
- **D-1341 — The one place form is `LocationInput`'s, and both variants draw it.** *(R231; FR-OPEN-5, FR-LAND-4 as amended, V301-21.)*
  The settings page's arrangement (its `arrangeInputs` slot, its disclosure state and its link-opening capture) moves into `LocationInput`, so the dialog, the settings page and the live page's fallback card (`PlaceGroup`, the `live` lane's, unedited) draw one form.
  The place in a `SettingRow` labelled `location.placeRow` (`Place` / `Lugar`; the input keeps `placeLabel` as its name), `Use my location` with the accent's edge beside the `coordinates` / `lat, lon` disclosure, the fields in place with `continue` after them, the precision note.
  The coordinates are behind the disclosure in the dialog too (open at first when the observer came from coordinates); the coordinate pair is `CoordsInput`'s `plain` look everywhere. `look` on `LocationInput` is read by nothing and stays only for `PlaceGroup`; the device button lost its in-box note (`location.useMyLocationNote` is now unread).
  The device's feedback lines are items of the actions row (its `Stack` is `display: contents`), spanning both columns, so a long line never pushes the disclosure aside. Feature modules write `--space-1` and `--radius-2`, not `--gap-row` and `--control-radius` (FR-DS-10's reader rule).
- **D-1342 — `StatusLine`'s `under` has two modes.** *(R231; FR-REV-19, D-1373.)*
  D-1373 reads "on compact"; measured, global.css's `--tap` floor makes a lone button `--tap` tall at every width, while a `SettingRow` draws its control at `--control-h` on wide.
  So `under="always"` pulls up by the extension at every width (the device button) and `under="compact"` below the wide breakpoint only (the place input in its row), a `width >=` fold since FR-DS-3 keeps `width <` for the footer. Measured by `rhythm.spec.ts` at 390 × 844 and 1280 × 800 in the dialog and on settings.
- **D-1343 — On wide the dialog lets the search's list hang past its frame.** *(R231; D-1033.)*
  The shorter form left the floating list clipped inside the frame's scroll box; the frame is `overflow: visible` on wide, so the list floats over the page as on settings. A phone's list flows inside the frame as before. `place-suggest`'s geocoder answer to `Bue` is composed in the capture spec, since no recording of that query exists.
- **D-1344 — The box starts at the header's measured bottom edge, or under the update bar.** *(R232; FR-REV-1, D-1325.)*
  `Live.tsx`'s `FullPage` renders `Header` (its own `<header>`, the banner) in the grid's top row with no page padding over it, so it stands at 0..55 px at 390 × 844 as `#pass`'s does; a resize observer writes its bottom as `--live-head-end` on the page root.
  `Live.module.css` sets the full layout's fixed wrapper (`[data-sky-full]`) to start at `max(--live-head-end, --update-bar-end)` and be `100dvh` less that, and moves the shown time's head there; the box loses 55 px in every compact shape, the turned phone included, and the fit tests read the edge from `headerEnd` (`liveHelpers.ts`).
  The header sits at `--z-raised` so the tabs' 44 px targets keep the 12 px they hang over the box's top edge. Unmeasured (before the layout effect) the box is the screen.
- **D-1345 — The daytime line shares the hint's area, and breaks by clause.** *(R232; FR-DARK-3 as amended.)*
  The area is a column from the box's left edge: the line, then the hint while it shows; with the line alone the area takes the row above the controls' (`data-beside="false"`), since the Spanish line does not fit beside `[ seguir ]` `[ controles ]`.
  On the overlay `DaytimeLine fit` breaks only at ` · ` and, once wrapped, its surface is the wider clause's (`SkyHint`'s D-981 rule); the context line's `sky` message lost its sky word and `pending`, so the line opens on the clouds.
  While the overlay's follow refusal stands, it takes the hint's row only (D-987): the hint steps aside, the daytime line stays drawn (FR-DARK-3) and stands over the refusal's line, lifted by its measured height (`data-over-refusal`, `--live-refusal-block`), one row or two.
- **D-1346 — The facing disclosure is named by `aria-label`, the readout its description.** *(R232; FR-REV-11.)*
  `Disclosure`'s `label` is its visible words, and the readout's words are the chart's portal outside the button, so the name is `aria-label={t.live.facingPicker}` and the words are `aria-describedby`; the space after `▸` is the words' second cell of padding. The pass detail's identical row (`PassDetail.tsx`, another lane) keeps the old name and padding.
  `live-first`, a touch screen of the example, gets the example's zone in the touch describe (`v1-captures.spec.ts`).
- **D-1350 — On the phone's sheet, share ends the views' line and `stars` is the row's second line.** *(R234; FR-REV-7, FR-NOW-1.)*
  At 390 px the Spanish row (`Ventana Polar Domo`, `estrellas`, `Compartir`) is about 46 cells of a 35-cell column, and the English one fills it exactly, so share cannot sit at the right of one line holding all three.
  The sheet's DOM order is views, share, then `stars` in a full-width line under them, so share's top is the views' top in both languages and the focus order is the drawn order; the desk's rail keeps one line, views, `stars`, share.
  Share's visible word is `t.live.shareShort` (`Share` / `Compartir`) on both shells, its name `Share this pass` (`t.share.pass`), as `#live` does.
  `ShareButton`'s empty confirmation line is `position: absolute` while it has nothing to say: it stays mounted as a live region but no longer adds the cluster's two-cell gap after the button, which had held share 19 px short of the row's right on both pages.
- **D-1351 — A wrapped side of the list's count line drops its separator, measured, not clipped.** *(R234; FR-REV-8, replacing R84's clipped margin.)*
  R84 hung each ` · ` at the head of its side and hid a wrapped one in a clipped left margin, so the glyph was still laid out outside the column.
  `useWrappedSides` (a layout effect at each render and each width) clears the marks, finds the sides that start a line and marks them: the separator goes and a full-width break before the side holds it on that line, so the line cannot flip back without its gap. It cannot see a web font that changes widths without a render or a resize.
- **D-1352 — A card's cloud tag words are the short ones, and `unknown` is `[no forecast]`.** *(R234; FR-REV-5, FR-CTRL-14.)*
  `weather.tag` holds `clear` / `partly` / `obscured` and `despejado` / `parcial` / `cubierto`; FR-REV-5 names no fourth, so the unknown state reads `[no forecast]` / `[sin pronóstico]`, the live band's Spanish word, in `--fg-dim`.
  `CloudBadge` gains a `tag` form. The card's tag stays text inside the card's one control (D-548): its explanation is its accessible description, not a hover target of its own.
- **D-1353 — The watch loop runs in `usePlayback`, beside the pass page's.** *(R235; FR-STRIP-2, D-1327.)*
  The opening's loop already lived in `usePlayback.ts` (the `window` lane's file, no other task's in wave 3), so `watch(loop)` starts the same loop at any time rather than a second frame loop in `Live.tsx`. A loop with its own `speed` is a watch: it runs whatever the opening says, ignores the chosen and the automatic speed, and is ended by the hook's one `mark` (a pause, a move, `toNow`).
  `loopFrame` in `playback.ts` is both loops' frame step, so the pass page's loop is unchanged in behaviour and the arithmetic is tested pure. `Playback.speed` and `PlaybackControls`' `speed` widen to `number`: the watch's rate (6×, 36×) presses no option.
- **D-1354 — A speed pressed during a watch plays on from where the loop stood.** *(R235; D-1327.)*
  The press is saved like any press (FR-KEEP-2), and the run continues past the set at that speed, to the span's end; a press during the hold at the set starts from the set. The run's first frame only reads the wall clock, as every `play` does.
- **D-1355 — The loop restarts at the rise − `TONIGHT_LEAD_MIN`, so a one-minute pass's set comes 10 s after its rise.** *(R235; FR-STRIP-2 as amended.)*
  The task's "set at 10 s" is read as 10 s after the rise: the spec has the loop start a minute before the rise, which at 6× is 10 s more. The strip carries `data-set` beside `data-rise` so `live-strip.spec.ts` reads the pass's rate.
- **D-1359 — The sheet's `Up now` keeps the `live-satellites` test id, and `conditions` is a compact row.** *(R237; FR-REV-2, D-1326.)*
  `LiveUpNow` takes `compact`: the section is then `live-satellites` with `data-rhythm="group"`, so the sheet's order and every spec that finds the satellites by it hold; `live-satellites-head` and `t.live.satellites` are deleted.
  `COMPACT_SHEET` ends on `conditions` (`live-sky-rows`), so the page's one `has('conditions')` draws `LiveSkyRows` at both widths and FR-WATCH-4's inventory test counts the rows. The compact sheet carries no facts: it picks nothing.
- **D-1360 — `Up from`'s count lines follow its heading in the DOM.** *(R237; FR-REV-2.)*
  `UpFromField` draws the heading, then the count and the planets line, then the list: one order at both widths, read by `live-rail.spec.ts`'s comparison of the rail at 1280 × 800 with the 390 × 844 sheet, both on the stored run at one fixed instant, in Spanish.
- **D-1356 — At real time `TimeControl` draws the same playback row, under the overview; a speed other than 1× plays from now.** *(R236; FR-REV-13, FR-STRIP-4, FR-STRIP-6.)*
  The row is `PlaybackControls` as off real time, so `❚❚ pause`, `1×` pressed (the hook's `following` speed) and D-1327's no-pressed-speed during a watch come with it; `Live.tsx` is unchanged.
  A pause holds the second on screen (D-1253) and the group turns to the scrubbing block, where the readout carries the offset.
  Pressing 60×, 600× or 3600× at real time would otherwise change nothing visible (real time runs at 1×), so it saves the speed and plays from now at it.
  The row is a new element in the new state, so the group remembers the focused row in `data-refocus` and the new `❚❚`/`▶` takes the focus back, as the overview already did (R78).
  The pass page's `[ now ]` state gains the same row.
- **D-1357 — `rowsFor`'s wide watching inventory lists `playback`.** *(R236; FR-WATCH-4, FR-REV-13.)*
  The inventory is what the page renders, so the watching lists (tall and short) gain `playback` after `overview`; `liveRows.ts` is outside the task's named scope and changed only there.
  The stripe, the steps and the time row stay the scrubbing state's: the task's goal and `Done when` name the button and the speeds, and the steps at real time would need `Live.tsx`'s `has('steps')`.
- **D-1375 — The desk's Space key pauses real time as the row's `❚❚` does.** *(R236, the review's finding on `skyKeys.ts`; FR-WIDE-9, FR-REV-13.)*
  At real time `skyKeys`' `togglePlay` passes the kept speed 1× to `playback.pause`, so Space and D-1356's `❚❚` leave the same state: paused, 1× pressed, and a resume at 1×, not at a saved 60×.
  Off real time Space is unchanged. `skyKeys.ts` is the second file outside R236's named scope, after D-1357's `liveRows.ts`; a later change to either control changes both.
- **D-1365 — A group gap is measured drawn box to drawn box, and the margin gives back the hit box under a closing row.** *(R239; FR-REV-3, FR-DS-12.)*
  `rhythm.spec.ts` takes a group's extent from what it draws (its words' line boxes, rules and drawings, a primitive's `ring-box`), never a hit box; that reading reproduces the review's 59 px for `Layers` → `Up now`.
  On wide every rail slot after the first stands `--gap-group` less (`--tap` − `--control-h`) / 2 under the one before, since every group but `Up now` (and the strip with nothing to watch) ends on a row of controls; after those two it is the whole `--gap-group`.
  The sheet's groups add the rest of `--gap-group` to the body's `--space-3`, less the same half for `Layers` and a following `View`, and less what the facing disclosure's drawn box leaves of its `--target` row for `View` with the readout. The rhythm tokens are written as what they alias (`--space-4`, `--row` and two hairlines), since FR-DS-10 keeps them to the primitives.
  FR-FLOW-10's measure takes a sheet group as a scope of its own; the gaps between groups are FR-REV-3's.
- **D-1366 — A row of `Up now` and `Up from` hangs its padding; the dense pass card is `--control-h` tall.** *(R239; FR-REV-3, D-1330.)*
  `Legend`'s and `FieldList`'s `PickRow` is a cell wider and a cell left (`--control-pad`), into the gutter D-1333 leaves at the rail's and the sheet's start, so the swatch or the name stands on the column's edge and the ground still has its padding; a body line (the Moon, the Sun) has no padding of its own. The dense pass card's block padding is a hairline, so its one line makes `--control-h`.
- **D-1367 — The walk's fixes: the sky's ring inside its box, the skip link, the numbers' region.** *(R239; FR-REV-9.)*
  `focus-walk.spec.ts` holds a stop to what it draws: a `ring-box`, a card, a picked row and a scrolling region draw their box, words their line boxes. It found the sky (the dome's stage, the window, the globe) ringed outside the chart's box that clips it, so global.css draws that ring `--ring-room` inside; the skip link's ring past the pass dialog's top, so it stands `--ring-room` down; and the phone's numbers region a column wide round a narrower table, so it is the table's width at most. `controls` was already a stop on compact `#live` (R232's header put it in the order).

### 8.23 The review's fixes *(v3.0.1, FR-STRIP, FR-PHONE-17, FR-REV, FR-DS-12, FR-CTRL-17, FR-I18N-4)*

| Lane | Changed | Deleted |
|---|---|---|
| `ui` | `primitives/{OptionToggle,ToggleGroup,TextButton,Field}.*`, `global.css`, `tokens.css`, `dev/primitives.*`; `location/{PlaceDialog,LocationInput,PlacePicker,CoordsInput}.*`, `Settings.tsx`; `common/{Header,PlaceLine}.*`, `sky/{SkyHead,ControlsSheet}.*`, `PassDetail.tsx`; `passes/{PassCard,FaintToggle}.*`, `weather/CloudBadge.*`, the catalogs | `Field`'s `box` look |
| `live` | `components/live/{NextPassStrip,UpFrom}.*`, `lib/nextPassStrip.ts`, `lib/playback.ts`, `Live.tsx`, `screens/sky/live/Group.tsx`, `ShownTime.tsx` | the legend's compact wiring |
| `chart` | `skychart/Legend.*`, `lib/legend.ts`; `lib/compass.ts`, the horizon letters of the globe, the dome and the window (R238, the window's by name) | `Legend`'s compact branch |
| `window` | `sky/useFollow.ts`, `sky/SkyViewLayout.tsx`, `components/sky/time/**` | — |
| `data` | `tests/e2e/update-banner.spec.ts` | — |

**Data model:** unchanged; `showFaint` is read, not stored anew.
**Worker contract:** unchanged.
**Constants:** `STRIP_NAME_MAX_CH` 14 (FR-STRIP-1), `WATCH_PASS_MIN_S` 10 and `WATCH_HOLD_MS` 2 000 (FR-STRIP-2, equal to the pass page's `LOOP_HOLD_MS`), `--ring-room` (D-1330).

### 9.20 v3.0.1 additions *(FR-STRIP, FR-PHONE-17, FR-REV, FR-DS-12, FR-CTRL-17, FR-I18N-4)*

- **Pure.** `nextPassStrip.test.ts` (the faint skip, `STRIP_NAME_MAX_CH`), `playback.test.ts` (`watchRate` at 60, 360 and 900 s; `watchLoop`'s hold and restart), `compass.test.ts` (16 points × 2 languages at their boundaries).
- **Components.** `NextPassStrip.test.tsx` (two rows, the give-way order, the city link, `held` only paused), `useFollow.test.tsx` (nothing at mount, the tap's lift, `follow`'s press), `Legend.test.tsx` (one form, the Sun and the Moon below the horizon), `PlaceDialog.test.tsx` (one form, `continuar` at the edge), `PassCard.test.tsx` (the cloud `Tag`),
  `SkyHead.test.tsx` and `Header.test.tsx` (the back's words, the page name's colour), `PlaceLine.test.tsx`, the primitives' disabled and focus forms.
- **End to end.** `live-strip.spec.ts` (FR-STRIP-1's widths, languages and states; FR-STRIP-7; the watch's pace), `follow-ask.spec.ts` (no dialog on load), `live-compact.spec.ts` (the header, the place line's spaces),
  `dark-sky.spec.ts` (the day line in the box), `live-rail.spec.ts` (`Up now` at both widths, `Time`'s play at real time), `pass-page.spec.ts` (the back, share, the status line),
  `rhythm.spec.ts` (FR-REV-3's measures and FR-DS-12's words), `focus.spec.ts` and `focus-walk.spec.ts` (FR-REV-9), `update-banner.spec.ts` (D-1329).
- **Deleted.** `useFollow.test.tsx`'s at-mount cases, `Legend.test.tsx`'s compact-form cases, `live-strip.spec.ts`'s one-row assertions, `PlaceDialog.test.tsx`'s framed-field cases; each task names the files.
- **Captures.** Seven new entries in `tests/e2e/captureSet.ts`, each with its `scripts/captures/manifest.json` row:
  `live-first` (390, touch: a first visit as it opens, the header, the two-row strip), `live-strip-watch` (390, touch: a pass playing, `● volver a en vivo`),
  `live-day` (390 touch and 1280: noon, the day line), `place-dialog` (390 and 1280),
  `settings-example` (390 and 1280: the settings page with the example as the observer), `place-suggest` (390 and 1280: `Bue` typed in the dialog, the second row active, the geocoder's answer from a fixture) and `live-rail` (1024 and 1280: the whole rail scrolled, nothing up), each in both themes and both languages.

### 16.39 v3.0.1 delivery *(V301-1..V301-23, D-1322..D-1331, D-1373)*

The gate is v3.0's: every task `Gate: auto`, release preparation included, merged by the driver on CI green and a clean review; the tag `v3.0.1` and the deploy are the owner's, and 3.0.0 is never tagged (V301-1).
Fourteen tasks in six waves, at most three a wave and one per lane (§16.1–§16.3); wave 1 is the design system beside the two blockers (D-1322).
The run is `npm run sdd -- --wave --until-done`.
No task is planned past about 600 changed lines (FR-SDD-21); every implementation task is `standard` (Opus) but R240, the update bar's test, which is `light` (Sonnet).

| Wave | Task | Lane | Tier (model) | Review | Gate | Depends on |
|---|---|---|---|---|---|---|
| 1 | R228 — The design system: option rows, the disabled edge, the ring (D-1330) | `ui` | standard (opus) | opus | auto | — |
| 1 | R229 — The strip in two rows, the name whole, the list's passes, the city link (D-1323) | `live` | standard (opus) | opus | auto | — |
| 1 | R230 — No question on opening (D-1324) | `window` | standard (opus) | sonnet | auto | — |
| 2 | R231 — One place form; the settings page's gaps (D-1330) | `ui` | standard (opus) | sonnet | auto | R228 |
| 2 | R232 — The phone's first screen: the header, the day line, the disclosure (D-1325) | `live` | standard (opus) | opus | auto | R228, R229 |
| 2 | R233 — `Legend`'s one form, the Sun and the Moon always (D-1326) | `chart` | standard (opus) | sonnet | auto | R228 |
| 3 | R234 — The pass page and its cards: back, share, the cloud tag, the status line, the place line, the page name | `ui` | standard (opus) | sonnet | auto | R231 |
| 3 | R235 — Watch plays the pass slowly and loops (D-1327) | `live` | standard (opus) | sonnet | auto | R232 |
| 3 | R238 — Spanish compass points (D-1328) | `chart` | standard (opus) | sonnet | auto | R233 |
| 4 | R236 — The desk's `Time` at real time (FR-REV-13) | `window` | standard (opus) | sonnet | auto | R230, R235 |
| 4 | R237 — One `Up now` in the sheet; the counts under `Up from` (D-1326) | `live` | standard (opus) | sonnet | auto | R233, R235 |
| 4 | R240 — The update bar with a real worker (D-1329) | `data` | light (sonnet) | sonnet | auto | R234 |
| 5 | R239 — One rhythm, measured where it broke (FR-REV-3) | `ui` | standard (opus) | opus | auto | R234, R236, R237, R238 |
| 6 | R241 — 3.0.1: the captures, the record, the version (D-1331) | `docs` | standard (opus) | sonnet | auto | R239, R240 |

R240 needs nothing of the others; its `Depends on: R234` only holds it to wave 4, so no wave runs more than three sessions.

**Files two tasks of a wave could share, and who holds them.**
- Wave 1: `Live.tsx` is R229's; R230 edits `useFollow.ts` and `SkyViewLayout.tsx` and never `Live.tsx` or `PassDetail.tsx` (D-1324); `primitives/**` and `global.css` are R228's.
- Wave 2: `Live.tsx` and `ShownTime.tsx` are R232's; R233 edits `Legend.*` and `lib/legend.ts`, never a live screen; `ControlsSheet.tsx`'s page links are R232's (a `live` task crossing into `ui` by name), and R231 does not edit it.
- Wave 3: `PassDetail.tsx` is R234's, and R235 does not edit it (D-1327); R238 edits `lib/compass.ts`, the horizon letters (the window's by name) and the one language-applying file it names.
- Wave 4: `components/sky/time/**` is R236's; `Live.tsx` and `Group.tsx` are R237's; R240 touches only its spec.
- Wave 5: R239 may edit any rail or sheet file for its gaps, alone in its wave.

**Sessions:** `Turns: 300` on every task, `Turns: 400` on R229 and R239; `Fallback: off`; `Review:` as the table.
Every task updates the documents its change touches (D-1243).

**The budget,** from v3.0's run: its larger tasks cost about 31 M input at the ceiling and its smaller ones 8–15 M.
Two larger tasks (R229, R239) at about 25 M, eleven at 8–15 M, R240 at about 4 M, fourteen reviews at about 1 M, about six fix sessions at 5 M: **about 170–240 M input and 1–1.5 M output, about 6–8 five-hour windows, 1½–2½ days.**

**The schedule it implies:** waves 1 to 4 about 2.5–3 h each, waves 5 and 6 about 2 h, about 15 h of work; the critical path is R228 → R231 → R234 → R239 → R241.

**Owner gates:** none inside the run.
After R241: the `captures.yml` run that shoots the set against `f7ca9988`, the phone run of US-67 on an iPhone, the gallery and the pages the record names checked by hand (FR-DS-14); then the tag `v3.0.1` and the deploy.
