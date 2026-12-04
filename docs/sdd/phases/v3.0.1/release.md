## 32. v3.0.1 (spec §Phase 2z.1)

Everything in `docs/RELEASE.md` and §31 still applies.
v3.0.1 is "the sky first, reviewed" (V301-1..V301-23, D-1322..D-1374): the owner's design review of 3.0.0 on a phone, each finding the smallest change that meets 3.0's own rule.
On a phone the live page opens with the header and no question (FR-REV-1, FR-PHONE-17 as amended), the strip is two rows with the name whole (FR-STRIP-1 as amended), its city opens the place dialog (FR-STRIP-7), the day line is in the sky's box (FR-DARK-3 as amended) and `▶ watch` plays a pass slowly and loops (FR-STRIP-2, FR-TONIGHT-5 as amended);
the place dialog and the settings page draw one form (FR-OPEN-5, FR-LAND-4 as amended, FR-REV-18, FR-REV-19); option rows align their words, a disabled control has a dashed edge and the focus ring is whole (FR-DS-12, FR-CTRL-17 as amended, FR-REV-9, FR-REV-16, FR-REV-17);
the legend has one form and `Up now` is the same in the sheet and the rail (FR-REV-2, FR-LAND-3, FR-NOW-1 as amended); the pass page's back, share, cards and place line (FR-REV-5..8, FR-REV-10, FR-REV-12); the desk's `Time` at real time (FR-REV-13); Spanish compass points (FR-I18N-4 as amended); one rhythm (FR-REV-3); the update bar with a real worker (FR-REV-15) (US-67).
`main` reads 3.0.1 once R241 merges. 3.0.0 is never tagged (V301-1): this is the first 3.x on `inyoursky.app`, and the capture set, the tag and the deploy are the owner's (§32.6).

### 32.1 The captures (FR-DS-14, D-1331)

The set was not shot here: R241's scope leaves it to the owner's `captures.yml` run against `f7ca9988` (3.0.0) as the base (D-1331), which shoots it whole.
The gallery (FR-DS-13) was re-shot by R228 and is on `main`: `docs/screenshots/design/`, its four files moved (the option rows, the dashed disabled edge, the ring).

**The set is 336 files, against 288 on 3.0.0** (`tests/e2e/captureSet.ts` against `f7ca9988`'s: none out, 48 in, each with its `scripts/captures/manifest.json` row):

- **R229 (FR-STRIP-1 as amended, US-67 AC3), + 4:** `live-strip-watch` at 390, touch: `▶ watch` pressed, shot paused at the watch's start under reduced motion (D-1336).
- **R231 (FR-OPEN-5, FR-LAND-4 as amended, FR-REV-18), + 24:** `place-dialog`, `place-suggest` and `settings-example`, each at 390 and 1280.
- **R232 (FR-REV-1, FR-DARK-3 as amended, US-67 AC2 and AC4), + 12:** `live-first` at 390, touch, and `live-day` at 390 (touch) and 1280.
- **R239 (FR-REV-3, FR-DS-12), + 8:** `live-rail` at 1024 and 1280, the rail scrolled to its end.

**The files that stay are expected to move, by the requirement that moves them** (the tasks' changes; `captures.yml`'s diff is the reading of record, and a file that moves for a reason not named here is a finding):

- **The design system (R228: FR-DS-12, FR-CTRL-17, FR-REV-9, FR-REV-16, FR-REV-17):** every file with an option row or a disabled control — `settings`, `favourites`, `live-sheet`, `live-sheet-list`, `legend`,
  the desk rails (`live-watching`, `live-scrubbing`, `live-tonight` and `live-twilight` at 1024 and up, `sky-live-globe`, `sky-clouds`, `sky-live-facts`, `sky-hover`, `live-window`, `live-window-follow`), the pass page's view row (`guide`, `guide-sheet`, `guide-window`, `guide-short`, `sky-pass-globe`, `sky-pass-facts`) and the globe's zoom keys at 1280.
- **The phone's live page (R229, R232: FR-STRIP-1 as amended, FR-REV-1, FR-DARK-3 as amended, FR-REV-11):** every compact live file —
  `live-watching`, `live-scrubbing`, `live-tonight`, `live-twilight` and `live-following` at 360, 390 and 844, `live-sheet`, `live-sheet-list`, `legend` at 360 and 390, `polar`, `first-live` and `first-sheet` — has the header over the box and the strip in two rows; `live-tonight` at 360, 390 and 844 has the day line in the box, no sky word.
- **The legend and `Up now` (R233, R237: FR-REV-2, FR-LAND-3, FR-NOW-1 as amended):** `legend` at every width (one form, the Sun's and the Moon's rows), `live-sheet` and `live-sheet-list` (`Up now` in the sheet), and every desk live file's `Up from` (the counts under it).
- **The pass page and the cards (R234: FR-REV-5..8, FR-REV-10, FR-REV-12):** `guide`, `guide-sheet`, `guide-window`, `guide-short`, `first-pass`, `sky-pass-globe` and `sky-pass-facts` (`← back`, share on the `View` row, the place line); `settings` and `favourites` (the page's name in `--fg`); `shortcuts` (the satellites page behind the overlay, its cards' cloud tags).
- **The place form (R231: FR-OPEN-5, FR-LAND-4 as amended, FR-REV-3, FR-REV-19):** `settings` and `favourites` — one form, the place and browser groups `--gap-group` apart.
- **The desk's `Time` (R236: FR-REV-13):** every desk live file at real time — `live-watching`, `live-tonight`, `live-twilight` at 1024 and up, `sky-live-globe`, `sky-clouds`, `sky-live-facts`, `sky-hover`, `sky-fullscreen`, `live-window`, `live-window-follow`, `legend` at 1280 — shows `❚❚ pause` and the speeds, `1×` pressed.
- **Spanish compass points (R238: FR-I18N-4 as amended):** every `-es` file with an abbreviated point — the strip, `Up now`, `Up from`, the cards, the path line, the planets line and the horizon letters of the globe, the dome and the window (R238 left them all to this run).
- **One rhythm (R239: FR-REV-3, FR-REV-9's walk):** `live-sheet` and `live-sheet-list` (`View` and `Time` headings, the groups `--gap-group` apart) and every desk rail (the groups drawn box to drawn box, the rows on the column's edge).
- **No file moves for R230, R235 or R240:** no capture shows the question (FR-PHONE-17), the watch is shot paused (D-1336), and the update bar is in no capture.

The known noise: the Mac's sub-pixel anti-aliasing on a few live, legend and polar files (`docs/sdd/gotchas.md`, *captures*); FR-CAP-5 is read over the two Linux runs below.

- [ ] `captures.yml` against `f7ca9988`: the set is 336 files, the 48 above are new, none is gone, and every moved file is named above by its requirement.
- [ ] A second `captures.yml` run on the same SHA agrees with the first (FR-CAP-5).

### 32.2 The budget (D-178, D-1331)

`npm run bundle:budget` on the branch, gzip level 9, beside `f7ca9988` (3.0.0) built in the same run on the same machine, both plain.
D-178 re-sets every row: the measure × 1.1, up to the next 5 KB line, floored at 10 and inside its ceiling. **No budget moves:** every row's rule lands on the budget it has.
The budget column is `scripts/bundle-budget.ts`'s rows; `tests/docs/accuracy.test.ts` checks it against them:

| Chunk | gzip KB | Budget KB | `f7ca9988` | Change |
|---|---|---|---|---|
| main | 192.0 | 195 | 192.1 | −36 bytes |
| chart (`SkyDome`) | 97.0 | 110 | 97.0 | −23 bytes |
| stars-deep (`deep`) | 41.8 | 50 | 41.8 | 0 |
| worker | 36.1 | 40 | 36.1 | 0 |
| astronomy (`astronomy` + `skyBodies`) | 27.6 | 30 | 27.6 | +2 bytes |
| catalog | 23.4 | 30 | 23.4 | +2 bytes |
| live (`Live` + `UpFrom`) | **15.8** | 20 | 14.8 | **+1,048 bytes** |
| window (`SkyWindow`) | 14.5 | 20 | 14.5 | −4 bytes |
| globe (`SkyGlobe` + `scene`) | 12.6 | 15 | 12.4 | +162 bytes |
| zones | 6.6 | 9 | 6.6 | 0 |
| service worker | 5.0 | 10 | 5.0 | −27 bytes |
| facts | 4.7 | 6 | 4.7 | −2 bytes |
| settings | 0.9 | 10 | 1.1 | −257 bytes |

**`live` is the one row over 3.0.0's by more than 1 KB (+1,048 bytes, 15,176 → 16,224), a named reason:** the strip's two rows and its city link (FR-STRIP-1 as amended, FR-STRIP-7, R229),
the watch's loop wiring in the live page (FR-STRIP-2, R235), the day line in the box and the compact header (FR-DARK-3, FR-REV-1, R232) and `Up now` in the sheet (FR-REV-2, R237) are all imported by the lazy `Live.tsx`; × 1.1 = 17.4, so 20 stays.
**`settings`** gives back 257 bytes: 3.0.0's `SettingRow-*.js` (270 bytes) was a chunk the settings page and the dialog shared, and with one place form (R231) `LocationInput` imports it, so it is in `main`, which is still −36 bytes for the phase.
**`globe`** is +162 bytes, `GlobeRenderer.ts`'s horizon letters through the language's compass points (R238). 3.0.0's globe reads 12.4 here and 12.5 in §31.2: one `src/`, built in another checkout on another day; the delta of record is the one read beside the base in the same run.

### 32.3 What the phase removed

`npm run check:dead` reports nothing. No file went (`git diff --diff-filter=D f7ca9988`); the cases each task deleted are inside files that stay: `useFollow.test.tsx`'s at-mount cases (R230), `Legend.test.tsx`'s compact-form cases (R233), `live-strip.spec.ts`'s one-row assertions (R229) and `PlaceDialog.test.tsx`'s framed-field cases with `Field`'s `box` look (R231).

The usage report: `sdd-run/usage.jsonl` is not in this worktree (the driver writes it on the owner's machine), so the phase's total tokens and its most expensive task are the owner's to add, and no tier ceiling is set.
Changed lines per task, from each squash merge (+ / −): R228 380 / 45, R229 746 / 157, R230 282 / 66, R231 645 / 313, R232 554 / 149, R233 223 / 638, R234 402 / 81, R235 287 / 50, R236 206 / 41, R237 137 / 126, R238 256 / 111, R239 498 / 15, R240 149 / 67.
R229 (903 lines) and R231 (958) went past FR-SDD-21's 600.

### 32.4 What the owner decides

- [ ] The captures of §32.1, compared: `captures.yml`'s diff against `f7ca9988`, every moved file named by its requirement.
- [ ] F-104 stays open: on a phone the pass page's head cuts the name (`SkyHead`'s `max-inline-size`), already in 2.16; a task in a later phase.
- [ ] F-105 stays open: on a phone the facing readout is cut (`.fullReadout`'s width from `--sky-head-w`), already in 2.16; a task in a later phase.
- [ ] F-106 stays open: the wide strip's path line orders a point and its height both ways (`SSW 21° → 21° SSW → S`); compare with 2.16's form before calling it a regression.

### 32.5 The run on a device

The pages to check by hand (FR-DS-14), each in both themes and both languages:

- [ ] **The gallery:** `npm run dev`, then `dev/primitives.html` at 390 and 1280: option rows with their words on the column, the dashed disabled edge on the night ground, a whole ring on every focused control (FR-DS-12, FR-CTRL-17, FR-REV-9).
- [ ] **On the iPhone, a first visit in a private window (US-67):** no dialog on load; the question comes at the first tap on the sky, and `follow` asks the system directly (AC1); the header shows the mark and `en vivo` / `satélites` / `ajustes` (AC2).
- [ ] **On the phone, the strip:** two rows, `[ejemplo] Salta · Próximo` over the name whole, its time and countdown, idle and playing (AC3); `▶ ver` plays the pass in about 10 s, holds and loops until paused (FR-STRIP-2); `[ejemplo] Salta` opens the place dialog (AC5, FR-STRIP-7).
- [ ] **On the phone by day:** `De día · los satélites se ven al anochecer` in the sky's box without opening anything (AC4).
- [ ] **On the phone, the sheet:** `Vista` and `Hora` headings, `Arriba ahora` with the Sun's, the Moon's, `Nubes` and `Luna` rows, the counts under `Sobre <lugar>` (FR-REV-2, FR-REV-3).
- [ ] **The place dialog and the settings page:** one form at both widths, `Usar mi ubicación` with the accent edge, `continuar` at the column's edge (FR-OPEN-5, FR-LAND-4 as amended).
- [ ] **The pass page:** `← volver` with no box, share on the `Vista` row, `[cubierto]` on a card, the place line `Salta · ejemplo` (FR-REV-5..8, FR-REV-10, FR-REV-12).
- [ ] **At the desk:** `Time` offers `❚❚ pausa` and the speeds at real time with `1×` pressed (FR-REV-13); the rail's groups evenly apart (FR-REV-3); Spanish points read `O` for west on the globe, the dome and the window (FR-I18N-4).
- [ ] **The update bar:** with the site open, deploy, and within minutes the bar shows on `#live`, `#pass` and `#settings` (FR-REV-15).

### 32.6 The release itself — `v3.0.1`

- [ ] `package.json` is `3.0.1` on `main` and every task of the phase is checked off.
- [ ] §32.4 decided and §32.1's `captures.yml` runs recorded.
- [ ] `npm run check:dead` clean on the release commit, and the bundle table is §32.2's.
- [ ] §32.5's run written down.
- [ ] The release commit is the squash merge of R241's pull request, its SHA written here.
- [ ] Tag it: `git tag -a v3.0.1 <sha> -m "v3.0.1: the sky first, reviewed" && git push origin v3.0.1`. 3.0.0 is not tagged (V301-1).
- [ ] Deploy the same SHA: `git push origin <sha>:release` (D-739, `docs/DEPLOY.md`), and run `docs/RELEASE.md` §2 and §5 against the live site.
