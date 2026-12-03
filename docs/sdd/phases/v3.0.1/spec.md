# v3.0.1 — SPEC.md sections

Phase file of SPEC.md (FR-SDD-3); ids resolve through `docs/sdd/ids.md`.

### Phase 2z.1 — v3.0.1 ("the sky first, reviewed", as decided 2026-12-02, V301-1)

After v3.0 is on `main` (`f7ca9988`, 3.0.0, not tagged or deployed).
The owner's design review of 3.0.0 on a phone (Chrome emulating an iPhone 16 at 393 × 852, storage cleared, dark and night, Spanish and English, 2026-12-01) judged 3.0 against its own rules, §4.61–§4.67; the screenshots and the notes are in `docs/review/v3.0.0/`.
The desk widths were captured afterwards at 1024 × 768 and 1280 × 800 in both themes; a desk requirement below is one those captures show.
Nothing is redesigned: each finding is the smallest change that meets 3.0's rule, or an amendment where the rule itself was wrong, each with a test.
3.0.0 is not tagged: the release is 3.0.1, the first 3.x on `inyoursky.app` (V301-1).

**US-67 — The phone's first five seconds** *(v3.0.1)*
As a first-time visitor on a phone, I see what the app is, what is in the sky now and what to do next, with nothing over the sky.
- AC1: A first visit at 390 × 844 with a motion sensor that needs a request (iOS) shows no dialog until the reader taps the sky or presses `follow` (FR-PHONE-17 as amended).
- AC2: The header shows the mark and `en vivo` / `satélites` / `ajustes`, `en vivo` the current tab (FR-REV-1).
- AC3: The strip shows the next pass's name whole, its time and its countdown, idle and playing, in both languages (FR-STRIP-1 as amended).
- AC4: By day the daytime line is in the sky's box without opening anything (FR-DARK-3 as amended).
- AC5: `[ejemplo] Salta` in the strip opens the place dialog (FR-STRIP-7).

#### Blockers

- **FR-STRIP-1** *(amended v3.0.1, V301-2; before: one text row on compact, the name giving way first, D-1268)*
  On compact the strip is two text rows at the foot of the sky's box.
  Row 1 is the tag, the city and the lead: `[ejemplo] Salta · Próximo` (`[example] Salta · Next`), or `Arriba ahora` (`Up now`) with a pass up; without the example, the place's name stands in for the tag and city.
  Row 2 is the name, the tail (`· 20:23 · en 3 h 50`, or `· se pone 20:24 · mirar al OSO` with a pass up) and the button (`▶ ver`, or `● volver a en vivo` while the instant is held).
  The name never shrinks below its own width up to `STRIP_NAME_MAX_CH` (14 characters, then an ellipsis); what gives way is, in order, the tail's end, the lead, then the city; the tag never does.
  Rationale for 14: the catalogue's names are 3–24 characters, and 14 holds `Titan 4B R/B`, `Tiangong` and `Starlink-1234` whole while leaving the tail's time on row 2 at 360 px.
  On wide the strip is unchanged (the rail's head, FR-NOW-1).
  *Verification:* `live-strip.spec.ts` at 390 × 844 and 360 × 740, in English and Spanish, idle and with a pass playing: the name's element has `scrollWidth ≤ clientWidth`, its width is its text's width or `STRIP_NAME_MAX_CH` cells, the strip is two line boxes tall, and the rise time is visible on row 2; `NextPassStrip.test.tsx` checks the order the parts give way in.

- **FR-PHONE-17** *(amended v3.0.1, V301-3; before: asked at mount where a motion request exists, and at the first reading with a north elsewhere)*
  The question is never asked when a page opens.
  On compact `#live` and the pass detail it is asked at the first press of `follow` (which asks the system directly, the press being the user activation, D-175) or at the lift of the reader's first tap on the sky (FR-PHONE-2's moment, V210-15), whichever comes first; a drag or a pinch asks nothing.
  Everything else in FR-PHONE-17 stands: once per visit in session storage, `[ allow ]` / `[ not now ]`, the saved grant on Android following from the first reading with no dialog.
  *Verification:* `useFollow.test.tsx` — with a request: not shown at mount, shown on the first tap's lift, not on a drag; `follow`'s press asks once and shows no dialog; with no request: not shown at the first reading with a north. `follow-ask.spec.ts` at 390 × 844 with an iOS-like stub: no `role="dialog"` on a first visit's load, one after a tap on the sky.

#### The first screen on a phone

- **FR-REV-1** *(V301-5; meets FR-LAND-6, FR-CTRL-5)* **The compact live page has the header.**
  Compact `#live` draws `Header` as the pass page does: the mark and `en vivo` / `satélites` / `ajustes` in FR-CTRL-5's form, `en vivo` the current tab, in FR-COMP-1's one row of 36 cells.
  The sky's head (the shown time) stays at the top-left of the sky's box under it.
  The controls sheet's two page links go (they were `BracketLink`s in the link form and had no `en vivo`).
  *Verification:* `live-compact.spec.ts` at 390 × 844 and 360 × 740: the header's mark and three links are visible on load, `en vivo` has `aria-current="page"`, the sheet has no page link; `controlRows.test.ts`'s compact header row.

- **FR-DARK-3** *(amended v3.0.1, V301-6; before: the line at the context line's end, which on compact is inside the sheet)*
  The context line loses its leading sky word (`Día ·` / `Day ·`), as FR-NOW-3 took `Sky` from the rail.
  On compact the daytime line is drawn in the sky's box, at its lower-left corner over the strip, at `--small` in `--fg-dim`, above the drag hint while the hint shows; it is not repeated in the sheet.
  On wide it stays under the strip (D-1270).
  *Verification:* `dark-sky.spec.ts` at noon at 390 × 844: the line is in the viewport with the sheet closed and inside the sky's box; the sheet's text has no `De día`; at twilight it is absent; the context line's text starts with the clouds.

- **FR-STRIP-7** *(V301-7)* **The example's city opens the place dialog.**
  On compact, while the example is the observer, the strip's `[ejemplo] Salta` is one link (FR-CTRL-13: `--accent`, underlined, `inline-control`'s hit area) that opens FR-LAND-4's place dialog; the tag inside it keeps its brackets.
  *Verification:* `live-strip.spec.ts` at 390 × 844: a tap on the city opens the dialog; with a place set the strip's place name is not a link.

#### Up now and the sheet

- **FR-REV-2** *(V301-8; meets FR-NOW-1..3)* **One `Up now` at both widths.**
  The compact sheet's satellites group is wide's `Up now`: headed `Arriba ahora` / `Up now`, `Ningún satélite arriba` / `No satellite up` at the column's edge when nothing is up, the satellites as FR-CTRL-15 rows, then the Sun and the Moon in FR-NOW-2's form (`Sol  OSO  45° arriba`), then the `Clouds` and `Moon` rows of FR-NOW-3.
  At both widths the Sun's and the Moon's rows are always drawn, above or below the horizon, as FR-NOW-2 says.
  The legend's compact form (`Satélites (n)`, `nada visible ahora`, `Sol · az … · alt …`, its three-cell indent) goes, on the pass sheet too.
  The star count (`550 de 1033 estrellas sobre el horizonte`) and the planets line are the first lines of `Up from <place>`, under its heading, at both widths.
  *Verification:* `Legend.test.tsx` — nothing up with the Sun at −30° and the Moon below: the empty line, the Sun's and the Moon's rows; `live-rail.spec.ts` at 1280 × 800 and in the 390 × 844 sheet: the same heading and row texts, and the count line below the `Up from` heading.

- **FR-REV-3** *(V301-9; meets FR-DS-12, FR-NOW-1)* **One rhythm, measured where it broke.**
  The sheet's `View` and `Time` groups have their `SectionHeading` (`Vista`, `Hora`), and the sheet's groups are `--gap-group` apart, not `--space-3`.
  On wide every pair of rail groups is `--gap-group` apart, the strip with a pass up included (24 px today), and `Layers` → `Up now` and `Up now` → `Up from` (59 and about 48 + 54 px today).
  A row of `Up now` and of `Up from` starts at the column's edge, its swatch first (9 px in today, against the `SettingRow` labels at the edge); a row of the wide pass list is `--control-h` tall (30 px today).
  On the settings page the place group and the browser group are `--gap-group` apart whether or not saved places are drawn (an empty saved-places slot doubles it to 72 px today), and the place group's rows follow FR-OPEN-5 as amended.
  *Verification:* `rhythm.spec.ts` gains the compact sheet's group tops at 390 × 844, every consecutive group pair of the wide rail at 1280 × 800 and 1024 × 768 with nothing up and with a pass up, the first box of each `Up now` and `Up from` row at the column's edge, and the settings page with the example (no stored place) and with a place.

- **FR-REV-4** *(V301-10; meets FR-STRIP-1)* **The strip offers what the list shows.**
  The strip picks its pass from the passes the satellites list shows: a faint pass (FR-FAINT-1, `splitFaint`) is skipped unless the reader has shown the faint ones.
  *Verification:* `nextPassStrip.test.ts` — a faint pass before a bright one: the strip names the bright one, and the faint one once faint passes are shown.
  *Amended by the R229 review (D-1374):* FR-FAINT-1's next-event exemption holds only while faint passes are shown; hidden, the next-event block picks among the passes not faint by their figures (the ISS and the open pass still never faint), so the list, the block and the strip name the same pass. `shownPasses.test.tsx`, `PassList.faint.test.tsx` and `live-strip.spec.ts` at the DAWN seed check it.

#### The pass page and its cards

- **FR-REV-5** *(V301-11; meets FR-CTRL-14)* **The cloud forecast on a card is a tag.**
  A pass card's cloud word is the `Tag` in its tone (`[cubierto]` / `[obscured]`, `[parcial]` / `[partly]`, `[despejado]` / `[clear]`), with its explanation on hover and focus, not plain words in `--danger`.
  *Verification:* `PassCard.test.tsx` renders the `Tag` with each state; the brackets ratchet still passes.

- **FR-REV-6** *(V301-11; meets FR-CTRL-5)* **The pass page's back is words.**
  The sky head's back on the pass page is `← volver` / `← back` in `--fg-dim`, `--fg` on hover, with no box: the same control as the settings page's back (`Header`'s), its name `Volver` / `Back`.
  *Verification:* `SkyHead.test.tsx`; `pass-page.spec.ts` at 390 × 844: the back's text, no border, colour `--fg-dim`.

- **FR-REV-7** *(V301-12; meets FR-NOW-1)* **Share sits at the `View` row's right on both pages.**
  On the pass page, in the sheet and the rail, `share` is the button at the right of the `View` row, as on `#live`; its own row (`Share this pass` at the sheet's foot, `Compartir este pase` at the rail's foot) goes; the `estrellas` / `stars` option stays in the row, after the views.
  *Verification:* `pass-page.spec.ts` at 390 × 844 (sheet) and 1280 × 800 (rail): the share button's top equals the view control's top, and there is one share button.

- **FR-REV-8** *(V301-12; meets FR-CTRL-13)* **The list's status line.**
  The satellites list's `ver 19 tenues` / `show 19 faint` is a link in the line (FR-CTRL-13), not a box, and a separator `·` never starts or ends a line on its own (it is drawn outside the column at 1024 and 1280 today).
  *Verification:* `pass-page.spec.ts` at 390 × 844, 1024 × 768 and 1280 × 800: the faint control has no border; every glyph of the status line is inside the column.

#### Watching a pass

- **FR-STRIP-2** *(amended v3.0.1, V301-13; before: at FR-TONIGHT-5's automatic speed on compact and at 60× on wide, running on past the set)*
  `▶ watch` sets the shown instant to the pass's rise − `TONIGHT_LEAD_MIN` and plays the pass at a rate that makes its visible part last `WATCH_PASS_MIN_S` (10 s) of wall time: the rate is the visible duration ÷ 10 s, clamped to 1–60×, at both widths.
  At the set it holds `WATCH_HOLD_MS` (2 000, FR-STRIP-4's hold) and starts again from the rise − `TONIGHT_LEAD_MIN`, until the reader pauses, moves the time or presses `● back to live`.
  On wide no speed is pressed while watching; pressing one leaves the loop at that speed.
  Reduced motion lands paused at the rise − `TONIGHT_LEAD_MIN`, as today.
  Rationale for 10 s: Titan 4B R/B's 60-second pass went by in about one second at 60×; 10 s is long enough to follow the dot with the eye and short enough for a 6-minute ISS pass to stay at 36×.
  *Verification:* `playback.test.ts` — the rate for a 60 s, a 360 s and a 900 s pass (6×, 36×, 60×); `Live.test.tsx` with a fake clock: the set is reached 10 s after the rise, held 2 s, and the instant is back at the rise; `live-strip.spec.ts` at 390 × 844: two readings of the time line 3 s apart during the pass differ by less than a minute.

#### Focus and polish

- **FR-REV-9** *(V301-14; meets FR-CTRL-17)* **The focus ring is on the drawn box and never clipped.**
  The global ring is drawn on a control's drawn box, not on its hit box: `TextButton`'s box, the options of `OptionToggle` and `ToggleGroup`, `Disclosure`'s line, `follow`, `Close`'s glyph, `ZoomKeys`' faces and the pass times' rows (the controls addendum's walk found the ring 13–15 px outside the box on each).
  A scrolling container (the controls sheet's body, the wide rail, the settings page's `main`) leaves room for the ring on every edge, the inline-start included (`scroll-padding` and a padding of at least `--focus-ring` + `--focus-offset`), so no ring is clipped (the walk found 20 clipped on wide `#live`, 12 on `#pass`, 24 in the phone's sheet).
  Every control is reachable by `Tab`: on compact `#live` the walk went `▶ ver` → `follow` → the sky and back, never reaching `controls`.
  *Verification:* `focus.spec.ts` at 390 × 844: on opening the sheet the focused option's ring rectangle is inside the body's clip rectangle; on closing it, the ring around `controls` is its drawn box plus 4 px, not about 114 × 54.
  `focus-walk.spec.ts` tabs through `#live`, `#pass` and `#settings` at 1280 × 800 and 390 × 844 (the sheet open and closed), fields excepted: every stop has a ring, the ring is within 6 px of the visible box, no scrolling ancestor clips it, and `controls` is a stop on compact `#live`.

- **FR-REV-10** *(V301-15; meets FR-LAND-4)* **The place line's spaces.**
  The place line reads `<city> · ejemplo` / `<city> · example` with a space each side of `·`, in the header, the sheet and the satellites list's head.
  *Verification:* `PlaceLine.test.tsx` and `live-compact.spec.ts`: the gap between the city's and the separator's boxes is at least one cell.

- **FR-I18N-4** *(amended v3.0.1, V301-4; before: compass abbreviations identical in both languages)*
  Compass abbreviations follow the language: Spanish writes west as `O` (`O`, `ONO`, `OSO`, `NO`, `SO`, `NNO`, `SSO`, `E`, `ENE`, `ESE`, `NE`, `SE`, `NNE`, `SSE`, `N`, `S`); English keeps `W`.
  This holds for every place an abbreviation is drawn: the strip, `Up now`, `Up from`, the pass cards and table, the path line, the planets line, and the globe's and the window's horizon letters.
  Degrees and magnitudes stay identical.
  *Verification:* `compass.test.ts` — the 16 points in both languages at their boundaries; a component test of the strip and of the cards in Spanish; the Spanish captures carry no `W` as a point.

- **FR-REV-11** *(V301-15; meets FR-CTRL-16)* **The facing readout's disclosure.**
  The readout reads `▸ Hacia el S (172°) · 20° de altura` with a space after the arrow, and the control is named for what it opens: `Elegir hacia dónde mirar` / `Choose where to face`, with `aria-expanded`.
  *Verification:* `Live.test.tsx` — the text, the name and `aria-expanded` before and after a press.

- **FR-DS-12** *(amended v3.0.1, V301-16; before: every group's first box at the column's edge)*
  In a row of options, the first option's word sits at the column's edge (or the label column's) whether it is on or off; an option that is on hangs its block `--control-pad` into the gutter.
  *Verification:* `rhythm.spec.ts` — `seguir el teléfono` and `Ocultos` alone on their rows have their word at the column's edge; in the settings browser group the first words of the two rows (`English` off, `Oscuro` on) share an x to the pixel.

- **FR-REV-12** *(V301-15; meets FR-CTRL-5)* **A page name is not a link.**
  The settings page's name `ajustes` / `settings` beside `← volver` on compact is `--fg`, not `--accent`.
  *Verification:* `Header.test.tsx`; `settings` capture.

- **FR-CTRL-17** *(amended v3.0.1, V301-17; before: a disabled edge in `--rule`)*
  A disabled control's edge is a dashed hairline in `--fg-dim`, its words in `--fg-dim`, with no hover: a change of shape, not of colour alone, that holds in the night theme (`--rule` was 1.27 : 1 on the night ground).
  *Verification:* `TextButton.test.tsx` and `Field.test.tsx` for the disabled form; the gallery's disabled cells in both themes.

- **FR-LAND-3**, **FR-NOW-1** *(amended v3.0.1, V301-18; before: `faint` in `Layers` at both widths)*
  `faint` is in `Layers` only where the globe is drawn, as FR-GLOBE-10 built it; the phone's window has no deep catalogue.
  *Verification:* the existing `live-layers.spec.ts` case, its comment citing this amendment.

#### The desk, from the captures

- **FR-REV-13** *(V301-19; meets FR-NOW-1, FR-STRIP-4)* **Time has its play button at real time.**
  On wide the `Time` group at real time holds what it holds off it: `❚❚ pausa` / `❚❚ pause` and the speeds, `1×` pressed, beside the stripe and the steps; today it shows only `recorrer la noche` and `ver este pase` until a pass is watched, so a desk reader cannot pause the live sky.
  *Verification:* `live-rail.spec.ts` at 1280 × 800 on load: `❚❚` and four speeds in `Time`, `1×` pressed; a press pauses the clock and the line shows the offset after 2 s.

- **FR-REV-14** *(V301-19; meets FR-STRIP-6)* **`held` means paused.**
  The rail's head says `fijado` / `held` only while the clock is paused away from real time; while a pass plays it shows the offset, as the time line does.
  *Verification:* `NextPassStrip.test.tsx` — playing off real time: no `held`; paused: `held`.

- **FR-REV-15** *(V301-20; meets FR-UPD-2)* **The update bar, with a real worker.**
  The bar's e2e uses a waiting worker made by the browser, not a fake `navigator.serviceWorker`: the test serves `sw.js`, then serves it changed (a route that appends a comment), calls the page back into view, and expects the bar under the header within 10 s on compact `#live`, `#pass` and `#settings`, with the sky's box below the bar.
  If the browser will not route a worker script, the test says so in a skip with that reason, and the fake stays as the fallback.
  *Verification:* `update-banner.spec.ts` at 390 × 844 and 1280 × 800.

#### The control styles, from the addendum

The review's addendum (2026-12-02) checked §4.64 and §4.66 on the pages and in the gallery (FR-DS-13) at 1280 × 800 and 390 × 844 in both themes.
Hover, busy, saved places, picked rows, the standalone buttons and the controls ratchet hold (see *Checked and fine*); the focus walk's gaps are in FR-REV-9; these remain.

- **FR-CTRL-9** *(amended v3.0.1, V301-22; before: the globe and the window carry the keys)*
  The zoom keys are drawn on wide only, under the globe and the window, as D-1273 built them; on compact the window zooms by the pinch its hint names, and its box keeps the row.
  *Verification:* `SkyViewLayout.test.tsx` — no `[data-zoom-row]` on compact; the wide case unchanged.

- **FR-REV-16** *(V301-23; meets FR-CTRL-1, FR-CTRL-17)* **The zoom keys take the button's states.**
  `ZoomKeys`' hover draws the edge in `--fg-dim` (it keeps `--edge` today) and its disabled key takes FR-CTRL-17's disabled edge as amended (it keeps `--edge` today).
  *Verification:* `ZoomKeys.test.tsx` and the gallery's hover and disabled cells, in both themes.

- **FR-REV-17** *(V301-23; meets FR-CTRL-15)* **`Card` has no frame.**
  The `Card` primitive loses its 1 px `--edge` frame and its `--accent` frame on hover: hover is `--bg-raised`, as every pickable row (the pass cards' callers already draw none; the gallery's cell still does).
  *Verification:* `Card.test.tsx`; the gallery's `Card` cells.

- **FR-REV-18** *(V301-23; meets FR-CTRL-7, FR-CTRL-2)* **The active suggestion is FR-CTRL-2's block.**
  The place picker's active row has `--radius-2`, as an option that is on (its radius is 0 today), in the dialog and on the settings page alike.
  *Verification:* `PlacePicker.test.tsx` — the active row's radius; the `place-suggest` capture.

- **FR-REV-19** *(V301-23; meets FR-CTRL-17)* **Feedback sits the same distance under its control.**
  A `StatusLine` (progress, failure, empty) stands `--gap-row` under its control's drawn box on every form, not under the hit box: today it is 17 px under `Usar mi ubicación` on the settings page and 6 px in the dialog.
  A button standing alone on its row (`continuar`) has a hit box its own width, not the row's (576 px around a 106 px box today).
  *Verification:* `rhythm.spec.ts` — the progress and failure lines' gap to the drawn box is `--gap-row` in the dialog and on the settings page, at 390 × 844 and 1280 × 800; `continuar`'s hit box is within a cell of its drawn box's width.

#### Debt, not 3.0 regressions

Found in the same review and already in 2.16; listed, not in this phase's definition of done.

F-104, F-105 and F-106 are in the findings register (§4.20): the pass page's head cutting the name on a phone, the facing readout cut on a phone, and the wide strip's path line ordering a point and its height both ways.

#### Amended

- **FR-STRIP-1** *(amended v3.0.1, V301-2)*: two rows on compact; the name never gives way (D-1268 superseded).
- **FR-STRIP-2** *(amended v3.0.1, V301-13)*: watch plays a pass in at least 10 s, holds and loops, at both widths.
- **FR-TONIGHT-5** *(amended v3.0.1, V301-13; before: the automatic speed for every compact playback)*: watching a pass is FR-STRIP-2's rate; scrubbing the night keeps the automatic speed.
- **FR-PHONE-17** *(amended v3.0.1, V301-3)*: never asked when a page opens.
- **FR-DARK-3** *(amended v3.0.1, V301-6)*: no sky word; on compact in the sky's box.
- **FR-OPEN-5**, **FR-LAND-4** *(amended v3.0.1, V301-21; before: the dialog's three framed choices beside the settings page's open form)*: the place group has one form in the dialog and on the settings page: the place input in a `SettingRow` (`Lugar` / `Place`);
  then a row of `Usar mi ubicación` (primary, `--accent` edge) and `lat, lon`; the coordinates open in place with `continuar` at the column's edge; the note under them; `Field`'s `box` look goes.
  *Verification:* `PlaceDialog.test.tsx` — no framed field, `continuar`'s left at the group's edge; `rhythm.spec.ts` on the dialog at 390 × 844 and 1280 × 800; the `place-dialog` capture.
- **FR-I18N-4** *(amended v3.0.1, V301-4)*: Spanish compass abbreviations.
- **FR-DS-12** *(amended v3.0.1, V301-16)*: an option row aligns its words.
- **FR-CTRL-17** *(amended v3.0.1, V301-17)*: a dashed disabled edge.
- **FR-LAND-3**, **FR-NOW-1** *(amended v3.0.1, V301-18)*: `faint` on the globe only.
- **FR-CTRL-9** *(amended v3.0.1, V301-22)*: the zoom keys on wide only.
- **FR-FAINT-1** *(amended v3.0.1, D-1374; before: the pass the next-event block names never faint)*: with faint passes hidden, the next-event block picks among the passes not faint by their figures, so it is no exemption then; shown, unchanged.

#### Checked and fine

Old `#stars` links open `#live`; the sky is dark at every hour with its stars by day; no pass card over the sky.
Options are filled blocks with `aria-pressed`; `▶ ver` has the accent edge; a disabled `ahora` keeps its shape; tap targets are 48 px (the sheet's `×` 44 px, within `--target`); text contrast passes AA in both themes.
The desk's place line is centred and clear of the title and tabs at 1024 and 1280; the tabs are FR-CTRL-5's; the rail is the desk's one scroll; the app picking Spanish from `en-US, es-US, es, en` is FR-I18N-1.
From the addendum: FR-CTRL-1's boxes, hit areas and accent edges; FR-CTRL-2/3's blocks and `aria-pressed`; FR-CTRL-6's rules; FR-CTRL-11/13's links; FR-CTRL-12's `×`; FR-CTRL-14's tags; a disabled `ahora`'s shape.
Hover at 1280 in both themes (buttons, off options, tabs, rows, `×`, no hover when disabled); FR-CTRL-4's busy form (fixed box and label, the pulse and its reduced-motion hold, `aria-busy`, one status line).
FR-CTRL-7's field and list (edge, ring, width, ground, rows at `--target`), the same in both place forms; FR-CTRL-8's saved places; FR-CTRL-15's picked rows (pass list, `Up from`, the legend); FR-CTRL-17's one `role="alert"` line and its dim empty line, UseMyLocation's old error style gone.
FR-CTRL-16's step buttons, full screen and share as outlined boxes (`reload` read in `UpdateBanner.tsx`); FR-DS-11's ratchet green with every allow file empty.

#### Definition of done

- FR-STRIP-1, FR-STRIP-2, FR-PHONE-17, FR-DARK-3, FR-OPEN-5, FR-LAND-4, FR-I18N-4, FR-DS-12, FR-CTRL-17, FR-LAND-3, FR-NOW-1 and FR-TONIGHT-5 as amended, FR-CTRL-9 as amended, FR-STRIP-7 and FR-REV-1..19 met, each by its verification; US-67 by its criteria.
- The design system's changes (FR-DS-12's options, FR-CTRL-17's disabled edge, FR-REV-9's ring, FR-REV-16, FR-REV-17, `Field`'s `box` removed) merged first, the gallery re-shot (FR-DS-14).
- The capture set re-shot with the captures this phase adds (`live-first`, `live-strip-watch`, `live-day`, `place-dialog`, `place-suggest`, `live-rail`, `settings-example`); the release record names every capture that moved and the requirement that moved it.
- `npm test` green; no bundle row over 3.0.0's by more than 1 KB without a named reason.
- `package.json` reads 3.0.1; the tag `v3.0.1` and the deploy are the owner's; 3.0.0 is never tagged.
- F-104..F-106 stay open, listed in the release record.
