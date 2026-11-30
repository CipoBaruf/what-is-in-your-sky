## 31. v3.0 (spec §Phase 2z)

Everything in `docs/RELEASE.md` and §30 still applies.
v3.0 is "the sky first" (V30-1..V30-32): the live sky is the first page at both widths and the home is gone (FR-LAND-1, FR-LAND-2); the stars fold into live (FR-LAND-3); the place is one line in the header (FR-LAND-4);
the next pass is a strip, not a question (FR-STRIP-1..6); the sky is dark at every hour and the sun glow goes (FR-DARK-1..4); every control is a primitive with one look per role (FR-CTRL-1..17, FR-DS-10..13);
the rail has one order and `Up now` is rows (FR-NOW-1..3); a new version is looked for within minutes and said on every page (FR-UPD-1, FR-UPD-2) (US-62..US-66).
`main` reads 3.0.0 once R227 merges; the capture set, the tag and the deploy are the owner's (§31.6).

### 31.1 The captures (FR-DS-14, D-1245)

The set was not shot here (D-1245): `main` keeps no `v1-*` file, and every capture moves with the controls' look (§4.64), so the owner's `captures.yml` run after this task shoots it once.
The gallery (FR-DS-13) was re-shot by each design-system task and is on `main`: `docs/screenshots/design/`, four files, 390 and 1280 in both themes.

**The set is 288 files, against 508 on 2.16.0** (`tests/e2e/captureSet.ts` against `v2.16.0`'s, 228 out, 8 in):

- **The home goes (FR-LAND-1, R212), − 148:** `home` with its `-view` twins (48), `home-up-now`, `home-no-pass` and `home-daylight` (16 each), `location` (16) and `location-short` (2), `first-example` (12) and `first-example-short` (4), `first-wait`, `first-wait-short`, `first-place`, `first-place-short` and `first-noon` (2 each), `where-opened` (8).
  The pages the example opens stay (`first-pass`, `first-live`), opened by address.
- **The stars fold into live (FR-LAND-3, R222), − 80:** `stars` (20), `stars-whole` (4), `stars-globe` (8), `stars-globe-stars`, `stars-globe-faint`, `stars-globe-place`, `stars-globe-named` (4 each), `sky-stars-star-facts` (4), `stars-whole-following` and `stars-following` (4 each), `stars-sheet` and `stars-zoom` (8 each), `first-stars` (4).
  Their layers and list are the live rail's and sheet's, in `sky-live-globe` and `live-sheet`.
- **D-1245's new states, + 8 (R227):** FR-LAND-4's header with the example at 1024 (`first-live`, + 2; 1280 was there) and with a place (`live-watching` at 1024 and 1280, there already);
  the compact sheet's head with the example (`first-sheet` at 390, + 2) and with a place (`live-sheet` at 390, there already); FR-NOW-3's rail at 1280 × 800 with nothing up (`live-tonight` at 1280, + 4) and with a pass up (`sky-live-globe`, there already).
- **Every file that stays moves**, and by more than one requirement: the controls' look (FR-CTRL-1..17, FR-DS-10..13) on every page; the dark sky at every hour (FR-DARK-1..4) in every chart;
  the header's place line (FR-LAND-4) and the update bar's slot (FR-UPD-2) in every header;
  the strip in place of the card (FR-STRIP-1, FR-STRIP-5) in `live-*` and `first-live`; the rail's order and `Up now`'s rows (FR-NOW-1..3) in every desk live file; one rhythm (FR-DS-12) in every list and group.
  No file is expected under 0.1 %: a file that does not move is a finding.

**The capture spec does not run on this tree.** Shot here for `dark, en` (75 tests, the Mac, a plain build), 44 passed and 31 failed, all but the three new states on screens 2.16.0 shot; the selectors drifted with R215, R219 and R222 and no CI job runs the spec:

- 21 desk live screens (`live-watching` and `live-scrubbing` at 1024 and up, `legend`, `sky-live-globe`, `sky-clouds`, `sky-live-facts`, `sky-hover`, `sky-fullscreen`, `live-window`, `live-window-follow` at 1280): `liveOpened` reads the place as the sheet's `place-name`, which a desk does not draw; the place is the header's line now (FR-LAND-4).
- `first-pass`, `first-live` and `first-sheet` at 390: `fromExample` waits for a globe, a dome or a star, and the phone opens on the window (FR-LAND-2), which carries none of those markers.
- `live-tonight` and `live-twilight` at 1280: `listSettled` wants a `night-group` on the satellites page, which a desk no longer draws.
- `shortcuts`: 21 keys, not 22 (`s` went with the stars page, FR-LAND-3). `favourites` at 1280: `openSettings`' link. `sky-pass-facts` at 1280: the frame did not settle between two ticks.

- [x] A follow-up task repairs `tests/e2e/v1-captures.spec.ts` for the four causes above, before the run below (§31.4).
  Repaired by hand on 2026-11-30, with three more causes found on the way: the desk strip has no one-line text (V30-30), the daylight head has no chip (FR-DARK-3), and the pass page plays on a desk (R223).
  The example's satellites page is now shot after its search has finished. 288 of 288 pass on the Mac.
- [ ] `captures.yml` against `v2.16.0`: the set is 288 files; every file of 2.16.0 that stays moves, the 228 above are gone, and the 8 new files are FR-LAND-4's and FR-NOW-3's states.
- [ ] A second `captures.yml` run on the same SHA agrees with the first (FR-CAP-5).

### 31.2 The budget (FR-LAND-3, FR-STRIP-1, D-178, D-1246)

`npm run bundle:budget` on the branch, gzip level 9, beside `v2.16.0` built in the same run on the same machine, both plain.
D-178 re-sets every row: the measure × 1.1, up to the next 5 KB line, floored at 10 and inside its ceiling.
`stars` leaves with the page's chunk (R222); `catalog`, the star catalogue that row also matched, moves from `PHASE_BUDGETS` into the table; `live` counts `UpFrom-*.js` (D-1295) and `globe` no longer has `GlobeRail-*.js`.
The budget column is `scripts/bundle-budget.ts`'s rows; `tests/docs/accuracy.test.ts` checks it against them:

| Chunk | gzip KB | Budget KB | `v2.16.0` | Change |
|---|---|---|---|---|
| main | **192.1** | **195** (was 185, V30-33) | 195.2 | −3,148 bytes |
| chart (`SkyDome`) | 97.0 | 110 | 97.1 | −56 bytes |
| stars-deep (`deep`) | 41.8 | 50 | 41.8 | 0 |
| worker | 36.1 | 40 | 36.1 | 0 |
| astronomy (`astronomy` + `skyBodies`) | 27.6 | 30 | 28.0 | −409 bytes |
| catalog | 23.4 | **30** (new row) | 23.4 (in `stars`) | −2 bytes |
| live (`Live` + `UpFrom`) | **14.8** | **20** (was 15) | 11.6 | **+3,302 bytes** |
| window (`SkyWindow`) | 14.5 | 20 | 14.3 | +266 bytes |
| globe (`SkyGlobe` + `scene`) | 12.5 | 15 | 13.9 (with `GlobeRail`) | −1,436 bytes |
| zones | 6.6 | 9 | 6.6 | 0 |
| service worker | 5.0 | 10 | 5.0 | 0 |
| facts | 4.7 | 6 | 4.8 | −53 bytes |
| settings | 1.1 | 10 | 1.2 | −44 bytes |

**`live` is the one row over 2.16.0's by more than 1 KB, a named reason (D-1246):** 11,868 → 15,170 bytes, the stars' groups and list (`GlobeRail` and the stars page's wiring, FR-LAND-3) and the strip (FR-STRIP-1) load with the live page, which is the first page now; × 1.1 = 16.3, so 20, under its 40 ceiling.
**`main` is −3,148 bytes** (199,836 → 196,688): the home, its doors, the example band, the first-pass dialog and the status line went (FR-LAND-1, FR-STRIP-5, FR-NOW-3), and the primitives, the place dialog, the strip's words and the update bar came; over its 185 line as on 2.15.0 and 2.16.0 (V214-20), the rule's 211 past the ceiling,
so the owner raised the ceiling and the budget to 195 (V30-33).
**`globe`** gives back what `GlobeRail` was (1,236 bytes) and 200 more; **`catalog`** is unchanged, now a row of its own at 25.7 by the rule, so 30. The stars page's own chunk (7,881 bytes on 2.16.0) is gone; its code is in `live`, `main` and the shared lazy chunks (`starGlyphs.module`, `starSource`, `starsPageT`), unbudgeted as every shared lazy chunk is.

### 31.3 What the phase removed

`npm run check:dead` reports nothing. Fifty-four files went, named without their path as they are gone:

- **The home (R212):** Home.tsx with Home.test.tsx, Home.first.test.tsx and Home.measure.test.tsx; ExampleBand, HomeDoors and ExampleNotice with their CSS and tests; doorLines.ts, tonight.ts, useDoorSky.ts, usePlaceOpen.ts, doorRows.test.ts and doorFixtures.ts; the e2e specs home.spec.ts, home-desk.spec.ts and first-step-screen.spec.ts, and the home's capture specs r76, r84, r87, r93 and r96.
- **The first-pass question and the status line (R213, R219):** FirstPassDialog.tsx with its test and live-dialog.spec.ts; OpeningCard and StatusStrip with their CSS and tests.
- **The stars page (R222):** Stars.tsx, Stars.module.css, Stars.test.tsx, StarsGlobe.test.tsx, StarsRoute.ts, GlobeRail.tsx and its CSS, globeChunk.ts, starsChunk.ts, source.ts and the rail's Group.tsx and Time.tsx; the e2e specs stars.spec.ts and whole-sky.spec.ts and the capture specs r115, r116, r130 and r163.
- **The catalogs and the events:** the home's, the doors', the dialog's and the status line's message keys (R212, R213, R219), the `sunGlow` preference (R211, FR-DARK-4) and the `door` event (R210, FR-MEAS-2 as amended).

The usage report: `sdd-run/usage.jsonl` on the owner's machine has rows for R206–R208 only (45.6 M tokens: R206 34.1 M with its review and two fixes, R208 8.2 M, R207 3.3 M); the driver's later waves wrote no row, so the phase's total and its most expensive task are not known beyond those three, and no tier ceiling is set.
Changed lines per task, from each squash merge (+ / −): R206 1,089 / 649, R207 210 / 19, R208 497 / 59, R209 1,969 / 87, R210 97 / 18, R211 452 / 810, R212 1,711 / 7,048, R213 1,395 / 1,777, R214 746 / 308, R215 995 / 616, R216 542 / 362, R217 497 / 104, R218 360 / 193, R219 383 / 341, R220 222 / 69, R221 255 / 242, R222 1,689 / 6,147, R223 57 / 63, R224 342 / 271, R225 240 / 81, R226 70 / 19.

### 31.4 What the owner decides

- [x] `main` is 192.1 KB against its 185 budget and ceiling, under 2.16.0's 195.2: raise the ceiling to the measure, or leave the row warning.
  Raised to 195, the ceiling with it (V30-33, 2026-11-30): the next 5 KB line, as V25-20, V26-14 and V210-16 did.
- [x] The capture spec's repair (§31.1): a task in the next phase, or by hand before `captures.yml`; the set cannot be shot until it is done.
  By hand, 2026-11-30 (§31.1).
- [ ] The captures of §31.1, compared: `captures.yml`'s diff against `v2.16.0`, every file moved.

### 31.5 The run on a device

The pages to check by hand (FR-DS-14), each in both themes:

- [ ] **The gallery:** `npm run dev`, then the primitives page (`dev/primitives.html`) at 390 and 1280: every primitive in every state (FR-DS-13), buttons outlined, options filled, tabs underlined, tags alone bracketed (FR-X-6 as amended).
- [ ] **On the phone, in a private window:** `/` opens the live sky over the example at real time, the window view, no dialog and no card over it (US-62 AC1, AC4); the strip reads the next pass with `▶ watch`; `▶ watch` plays it and the strip offers `● back to live`, which returns to now, paused (US-63).
- [ ] **On the phone, the controls sheet:** its first line is `<city> · example` with `change` (FR-LAND-4); `change` opens the place dialog over the page; a place set closes it and the sky redraws there.
- [ ] **On the phone at noon:** the sky is dark with its stars, the Sun its dot, and one line says satellites show after dusk (US-64, FR-DARK-1..3).
- [ ] **At the desk:** `/` opens the globe at 1× (`● live`), the header's place line centred, the rail in its order with `Up now`'s `Clouds` and `Moon` rows (FR-NOW-1..3); `#stars` and an old home link open `#live` with the stars' layers in the rail (US-62 AC3).
- [ ] **The update bar:** with the site open, deploy, and within minutes every page shows the bar; its action reloads into the new version (FR-UPD-1, FR-UPD-2).
- [ ] **The satellites list, the pass page and settings** at both widths: rows you pick, tags, one close, links in a line and one rhythm (FR-CTRL, FR-DS-12).
- [ ] **The funnel (V30-22):** `npm run funnel -- --days 14` on the day of the deploy, before it, and again 14 days after, both written here and compared (`open` on `live`, `example_shown`, `where_shown`, `watch`).

### 31.6 The release itself — `v3.0.0`

- [ ] `package.json` is `3.0.0` on `main` and every task of the phase is checked off.
- [ ] §31.4 decided and §31.1's `captures.yml` runs recorded.
- [ ] `npm run check:dead` clean on the release commit, and the bundle table is §31.2's.
- [ ] §31.5's run written down, the funnel's two windows with it.
- [ ] The release commit is the squash merge of R227's pull request, its SHA written here.
- [ ] Tag it: `git tag -a v3.0.0 <sha> -m "v3.0.0: the sky first" && git push origin v3.0.0`.
- [ ] Deploy the same SHA: `git push origin <sha>:release` (D-739, `docs/DEPLOY.md`), and run `docs/RELEASE.md` §2 and §5 against the live site.
