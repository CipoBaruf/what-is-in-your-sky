/**
 * R36 (SPEC §9 Phase 2): "Desktop and phone captures for every screen in both
 * languages and both themes in `docs/screenshots/`" is a claim about a
 * directory, so it is checked against the directory. `tests/e2e/captureSet.ts`
 * says what the set is; `tests/e2e/v1-captures.spec.ts` produces it.
 *
 * This is a unit test and not part of the e2e run on purpose: `npm test` is
 * what every branch runs, so a screen added to the set — or a capture deleted
 * — is caught without a browser. Regenerate with
 * `npx playwright test v1-captures --project=chromium`.
 *
 * R94 (SPEC §4.39, FR-CAP-1..3, FR-TAB-3): the set's shape after v2.1 — a
 * `-view` twin where a capture differs from what the reader opens, a 360 px
 * column beside every 390 one, a 768 px column for four screens and the home at
 * 1920 — is pinned here as well, so the arithmetic of D-626 is a test and not a
 * count somebody did once.
 *
 * R178 (FR-SDD-22, PLAN D-1068): the set lives on the orphan `captures` branch, not on `main`. So `main`
 * tracks no `v1-*` file, and the on-disk checks run where a whole set is on disk: `captures.yml` restores the
 * branch's set, shoots what the manifest picked and runs this file with `CAPTURES_SET=1`. Locally, a partial
 * `CAPTURES=1` run leaves untracked files (`.gitignore` keeps them out of commits) and the checks stay off.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CAPTURE_DIR, CAPTURE_FILE, captureSet, DESIGN_CAPTURE_DIR, DESIGN_FILE, designCaptureSet, LOCALES, SCREENS, THEMES } from '../e2e/captureSet';

const files = new Set(readdirSync(CAPTURE_DIR));
/** R178: a whole set is on disk only in `captures.yml`, which says so. */
const wholeSet = process.env['CAPTURES_SET'] === '1';
const v1Files = [...files].filter((file) => file.startsWith('v1-')).sort();
/** R108: the design captures' directory, read the same way; absent is an empty list and the test below says so. */
const designFiles = existsSync(DESIGN_CAPTURE_DIR) ? readdirSync(DESIGN_CAPTURE_DIR).sort() : [];

describe('the v1 capture set', () => {
  it('F-50: names every screen at both widths, in as many themes and languages as there are', () => {
    // F-50 (R37): the variants are counted, not remembered. The hard-coded `* 4` was the two
    // themes times the two languages, so a third theme or a third language would have been a set
    // this test called complete while a quarter of it was missing.
    // R73 (FR-FSC-7 as amended): a screen may name fewer themes or languages than there are — `sky-screen-turned`
    // was a geometry and the same picture in all four — so the count is per screen and the default is still all.
    // R153 (FR-GYRO-9): that screen left the set with the sky screen, so today every screen has the whole matrix.
    // R94 (FR-CAP-1): a screen with `view` has every file twice, the second cropped to the viewport.
    expect(captureSet()).toHaveLength(SCREENS.reduce((total, screen) => total + screen.widths.length * (screen.themes ?? THEMES).length * (screen.locales ?? LOCALES).length * (screen.view ? 2 : 1), 0));
    // R202 (FR-OPEN-11): the first visit's states are shot in both languages and the dark theme, the example alone in both themes.
    // R203 (FR-OPEN-7): the pages the example opens, the same way. R212 (D-1245): the first visit's home states left.
    // R227 (FR-LAND-4, D-1245): and the compact sheet's head for the example.
    expect(SCREENS.filter((screen) => screen.themes ?? screen.locales).map((screen) => [screen.name, screen.themes, screen.locales])).toEqual(
      ['first-pass', 'first-live', 'first-sheet'].map((name) => [name, ['dark'], undefined]),
    );
    /*
     * Every screen is on the phone and on the wide layout; nothing is desktop-only or phone-only.
     *
     * R64 (FR-FSC-7), widened by R66 (V13-6, V13-9), is the one exception, and it is an exception because
     * the app is: the sky screen is reached by the view control's "window", which is offered only where
     * FR-WIN-4's presence test passes — never on a desktop. So its widths are the phone's two, the
     * landscape one for the states the reader holds it sideways for and the portrait one for the two R73
     * added (the picture upright, and the layer turned under a rotation lock), and a 1280 px file would be
     * a picture of a screen no reader can be on. `window`, the same screen opened from a pass detail, is in
     * the exception for the same reason.
     *
     * R94 (FR-CAP-2): every compact screen with a 390 px picture has a 360 px one beside it — the upright
     * sky screens included, since they are compact screens with a 390 px capture.
     *
     * R118 (FR-STAR-5, D-786): `stars-screen` is the same layer in its stars inventory, opened by
     * `[ hold up to the sky ]`, which is offered only where the presence test passes; it is shot sideways
     * at 844 like `sky-screen-sky`, and the `stars` page under it is an ordinary screen with all four widths.
     *
     * R128 (FR-SKY-9, D-829): `stars-passes-screen` is the same layer opened from the page with `[ passes ]` on,
     * so it joins the exception. And the other way round, two desk screens: `live-window-follow` (`a` is a key since R189,
     * FR-SKY-13) and `stars-zoom` (the narrowest field), each at the one width FR-SKY-9 names for it, 1280.
     *
     * R153 (FR-GYRO-6, FR-GYRO-9): v2.9 retires the sky screen, and the paragraphs above about it are history; no
     * screen of that name is left in the set.
     */
    // R186 (FR-WIDE-3): the globe on the live page and the pass detail is a desk's alone.
    // R187 (FR-WIDE-8): and the clouds on the stripe.
    // R188 (FR-FACT-2, FR-FACT-3, FR-WIDE-7): so are the facts groups and the hover, which compact never loads.
    // R189 (FR-WIDE-10): and the full sky, which compact does not offer.
    const DESK_ONLY = new Set(['live-window-follow', 'sky-live-globe', 'sky-pass-globe', 'sky-clouds', 'sky-pass-facts', 'sky-live-facts', 'sky-hover', 'sky-fullscreen']);
    // R135 (FR-FLOW-14): `live-window` is a desk's screen too — on a phone `live-watching` opens on the window, and
    // a 360 or 390 px `live-window` file was the same picture under a second name. It keeps both desk widths.
    const DESK_WIDE = new Set(['live-window']);
    // R135 (FR-FLOW-2, FR-FLOW-12): the Where opened by its `[ details ]` is a phone's screen — on wide the Where is
    // never folded (D-844), so there is nothing to open and no 1280 px file to shoot.
    // R145 (FR-TONIGHT-1): the jumped live page was a phone's screen too, at 360 and 390 — wide never jumps; R149
    // turned it into the card and gave it the turned phone, below.
    // R191 (FR-WIDE-2, D-1095): and the polar chart, which a desk no longer offers; a saved `polar` opens the globe there.
    // R212 (FR-LAND-1): `where-opened` left with the home.
    const PHONE_ONLY = new Set(['polar']);
    // R149 (FR-FULL-9, FR-FULL-10, D-937): the sheet open and the sheet with the list are the phone's two sizes
    // FR-FULL-9 names, upright and turned, and the card is the day's opening state upright (with the 360 beside the
    // 390) and turned; wide has no sheet and never asks, so a 1280 px file would be `live-watching`'s.
    const PHONE_TURNED: ReadonlyMap<string, readonly number[]> = new Map([
      // R227 (FR-NOW-3, D-1245): and at 1280 × 800, the desk's rail with nothing up.
      ['live-tonight', [360, 390, 844, 1280]],
      ['live-sheet', [390, 844]],
      ['live-sheet-list', [390, 844]],
      // R165 (FR-CLEAN-9, D-1001): the pass detail's sheet, at the same two sizes (R222: the stars page's left with it).
      ['guide-sheet', [390, 844]],
    ]);
    // R153 (FR-GYRO-9, D-958): the sky screen's exception went with its nine screens; following is FR-GYRO-9's one
    // size, the phone upright, on the live page and the stars page — a desk has no sensor to follow.
    // R161 (FR-PHONE-16, D-993): and the whole sky's outline while following, at the same one size.
    // R222 (FR-LAND-3): the stars page's two left with the page.
    // R229 (US-67 AC3, D-1323): and the strip playing, the phone upright — a desk's strip is the rail's head.
    // R232 (US-67, FR-REV-1): and the phone's first visit as it opens — the header is the phone's change.
    const FOLLOWING = new Set(['live-following', 'live-strip-watch', 'live-first']);
    // R171 (FR-GLOBE-18, D-1042): the whole sky keeps its 390 alone — its wide file left for the globe.
    // R222: `stars-whole` left with the stars page.
    const UPRIGHT_ONLY = new Set<string>([]);
    // R171 (FR-GLOBE-18, D-1042): the globe is a desk's screen — the compact stars page draws the whole sky as the polar
    // chart — at the sizes FR-GLOBE-18 names for each.
    // R222 (FR-LAND-3, D-1245): the five left with the stars page; the live page's globe is `sky-live-globe`.
    const GLOBE: ReadonlyMap<string, readonly number[]> = new Map([]);
    // R161 (FR-PHONE-16, FR-LOOK-12, D-993): the files the two requirements name at the phone's and the desk's width,
    // 390 and 1280 and no 360 beside them — `stars-zoom` among them, FR-LOOK-12's 390 joining FR-SKY-9's 1280.
    // R165 (FR-CLEAN-9): `stars-whole-passes` left with the stars page's passes. R171: `stars-whole` kept its 390 alone.
    // R222: `stars-zoom` left with the stars page.
    // R231 (FR-OPEN-5 as amended, FR-REV-18, FR-REV-3): the place dialog, its suggestions and the settings page with the example.
    // R232 (FR-DARK-3 as amended): the live page by day at the phone's and the desk's size.
    const NAMED_PAIR = new Set(['live-twilight', 'place-dialog', 'place-suggest', 'settings-example', 'live-day']);
    // R161 (FR-PHONE-16): the pass detail at 390 × 667, the one screen with a height of its own.
    const SHORT = new Set(['guide-short']);
    // R203 (FR-OPEN-7, D-1205): the pages the example opens, at the phone's and the desk's size. R212 (FR-LAND-1,
    // D-1245): R202's first-visit screens of the home left with it.
    const FIRST: ReadonlyMap<string, readonly number[]> = new Map([
      ['first-pass', [390, 1280]],
      // R227 (FR-LAND-4, D-1245): the header's place line at 1024 too, and the compact sheet's head.
      ['first-live', [390, 1024, 1280]],
      ['first-sheet', [390]],
    ]);
    // R239 (FR-REV-3, D-1365): the desk's rail scrolled to its end, nothing up, at the two desk sizes FR-REV-3 measures.
    const RAIL: ReadonlyMap<string, readonly number[]> = new Map([['live-rail', [1024, 1280]]]);
    expect(SCREENS.filter((screen) => screen.height !== undefined).map((screen) => [screen.name, screen.height])).toEqual([['guide-short', 667]]);
    for (const screen of SCREENS) {
      if (PHONE_ONLY.has(screen.name)) {
        expect(screen.widths, screen.name).toEqual([360, 390]);
        continue;
      }
      const rail = RAIL.get(screen.name);
      if (rail) {
        expect(screen.widths, screen.name).toEqual(rail);
        continue;
      }
      const first = FIRST.get(screen.name);
      if (first) {
        expect(screen.widths, screen.name).toEqual(first);
        continue;
      }
      const turned = PHONE_TURNED.get(screen.name);
      if (turned) {
        expect(screen.widths, screen.name).toEqual(turned);
        continue;
      }
      const globe = GLOBE.get(screen.name);
      if (globe) {
        expect(screen.widths, screen.name).toEqual(globe);
        continue;
      }
      if (FOLLOWING.has(screen.name)) {
        expect(screen.widths, screen.name).toEqual([390]);
        continue;
      }
      if (UPRIGHT_ONLY.has(screen.name)) {
        expect(screen.widths, screen.name).toEqual([390]);
        continue;
      }
      if (NAMED_PAIR.has(screen.name)) {
        expect(screen.widths, screen.name).toEqual([390, 1280]);
        continue;
      }
      if (SHORT.has(screen.name)) {
        expect(screen.widths, screen.name).toEqual([390]);
        continue;
      }
      expect(screen.name, 'the sky screen left the set (FR-GYRO-9)').not.toMatch(/^(window|sky-screen-.*|stars-screen|stars-passes-screen)$/);
      expect(screen.name, 'the stars page’s passes left the set (FR-CLEAN-9)').not.toMatch(/^stars(-whole)?-passes$/);
      if (DESK_WIDE.has(screen.name)) {
        expect(screen.widths, screen.name).toEqual([1280, 1920]);
        continue;
      }
      if (DESK_ONLY.has(screen.name)) {
        expect(screen.widths, screen.name).toEqual([1280]);
        continue;
      }
      expect(screen.widths, screen.name).toContain(390);
      expect(screen.widths, screen.name).toContain(360);
      expect(screen.widths, screen.name).toContain(1280);
    }
  });

  it('R94: the `-view` twin and the 768 column (FR-CAP-1, FR-TAB-3)', () => {
    // FR-CAP-1: the home was the one screen whose capture differed from what the reader opens; R212 (FR-LAND-1) removed
    // it, so no screen carries a `-view` twin now.
    expect(SCREENS.filter((screen) => screen.view).map((screen) => screen.name)).toEqual([]);
    // FR-TAB-3: the 768 px column for the guide, the live page (both states since R80) and settings.
    expect(SCREENS.filter((screen) => screen.widths.includes(768)).map((screen) => screen.name)).toEqual(['settings', 'guide', 'live-watching', 'live-scrubbing']);
    // D-626's arithmetic, as it came out: 161 + 45 (the 360 column) + 4 (home at 1920) + 20 (the 768 column) + 24 (the `-view` twins).
    // R118 (D-786): + 16 for the `stars` page (360, 390, 1280, 1920) and + 4 for `stars-screen` (844).
    // R128 (FR-SKY-9, D-829): + 16 `live-window` and + 16 `guide-window` (360, 390, 1280, 1920), + 12 `stars-passes`
    // (360, 390, 1280), + 4 each for `live-window-follow` and `stars-zoom` (1280) and `stars-passes-screen` (844).
    // R135 (FR-FLOW-12): + 16 each for `home-up-now`, `home-no-pass` and `home-daylight` (360, 390, 1280, 1920),
    // + 8 `where-opened` (360, 390), and + 4 each for `guide` and `stars` at 844 × 390, the phone turned; − 8 for
    // `live-window` at 360 and 390, which since FR-FLOW-14 is `live-watching`'s picture there.
    // R145 (FR-TONIGHT-1): + 8 `live-tonight` (360, 390).
    // R149 (FR-FULL-9, D-937): + 4 `live-tonight` at 844, + 8 each for `live-sheet` and `live-sheet-list` (390, 844).
    // R153 (FR-GYRO-9, D-958): − 38 for the sky screen's nine screens (`window`, the six `sky-screen-*`, `stars-screen`,
    // `stars-passes-screen`), + 4 each for `live-following` and `stars-following` (390).
    // R161 (FR-PHONE-16, FR-LOOK-12, D-993): + 8 each for `stars-whole`, `stars-whole-passes` and `live-twilight` (390,
    // 1280), + 4 each for `stars-whole-following` and `guide-short` (390) and for `stars-zoom` at 390.
    // R165 (FR-CLEAN-9, D-1001): − 12 `stars-passes` (360, 390, 1280) and − 8 `stars-whole-passes` (390, 1280), + 8
    // each for `stars-sheet` and `guide-sheet` (390, 844).
    // R171 (FR-GLOBE-18, D-1042): − 4 `stars-whole` at 1280, + 8 `stars-globe` (1280, 1920) and + 4 each for
    // `stars-globe-stars`, `stars-globe-place`, `stars-globe-named` (1280) and `stars-globe-faint` (1920).
    // R186 (FR-WIDE-3, D-1099): + 4 each for `sky-live-globe` and `sky-pass-globe` (1280).
    // R187 (FR-WIDE-8, D-1100): + 4 for `sky-clouds` (1280).
    // R188 (FR-FACT-2, FR-FACT-3, FR-WIDE-7): + 4 each for `sky-pass-facts`, `sky-live-facts`, `sky-stars-star-facts` and `sky-hover` (1280).
    // R189 (FR-WIDE-10, D-1103): + 4 for `sky-fullscreen` (1280).
    // R191 (FR-WIDE-2): − 4 `polar` at 1280, which a desk opens on the globe.
    // R202 (FR-OPEN-11): + 4 `location` at 1024 and + 2 `location-short`; + 12 `first-example` (390, 1024, 1280) and + 4
    // `first-example-short`; + 2 each for `first-wait`, `first-wait-short`, `first-place`, `first-place-short` and `first-noon`.
    // R203 (FR-OPEN-7, D-1205): + 4 each for `first-pass`, `first-live` and `first-stars` (390, 1280; dark, both languages).
    // R212 (FR-LAND-1, D-1245): − 16 `location`, − 2 `location-short`, − 12 `first-example`, − 4 `first-example-short`,
    // − 2 each for `first-wait`, `first-wait-short`, `first-place`, `first-place-short` and `first-noon`, − 48 `home`
    // with its `-view` twins, − 16 each for `home-up-now`, `home-no-pass` and `home-daylight`, − 8 `where-opened`.
    // R222 (FR-LAND-3, D-1245): − 20 `stars`, − 4 `stars-whole`, − 8 `stars-globe`, − 4 each for the other four
    // `stars-globe-*`, − 4 `sky-stars-star-facts`, − 4 each for `stars-whole-following` and `stars-following`, − 8 each
    // for `stars-sheet` and `stars-zoom`, − 4 `first-stars`.
    // R227 (FR-LAND-4, FR-NOW-3, D-1245): + 2 `first-live` at 1024, + 2 `first-sheet` (390), + 4 `live-tonight` at 1280.
    // R231 (FR-OPEN-5 as amended, FR-REV-18, FR-REV-3): + 8 each for `place-dialog`, `place-suggest` and `settings-example` (390, 1280).
    // R229 (FR-STRIP-1 as amended, D-1323): + 4 `live-strip-watch` (390).
    // R232 (FR-REV-1, FR-DARK-3 as amended, D-1325): + 4 `live-first` (390), + 8 `live-day` (390, 1280).
    // R239 (FR-REV-3, D-1365): + 8 `live-rail` (1024, 1280).
    expect(captureSet()).toHaveLength(336);
  });

  it("FR-WIDE-12: the eight v2.14 desk screens at 1280 in the set's themes and languages, and polar a phone's", () => {
    // R222 (D-1245): `sky-stars-star-facts` left with the stars page.
    const EIGHT = ['sky-live-globe', 'sky-pass-globe', 'sky-pass-facts', 'sky-live-facts', 'sky-hover', 'sky-clouds', 'sky-fullscreen'];
    for (const name of EIGHT) {
      expect(SCREENS.find((screen) => screen.name === name)?.widths, name).toEqual([1280]);
      expect(captureSet().filter((capture) => capture.file.startsWith(`v1-${name}-1280-`)), name).toHaveLength(4);
    }
    // R191 (FR-WIDE-2, D-1131): a desk opens a saved `polar` on the globe, so the polar chart is shot on a phone only.
    expect(SCREENS.find((screen) => screen.name === 'polar')?.widths).toEqual([360, 390]);
  });

  it('names every file by the one pattern, `-view` included (FR-CAP-1)', () => {
    for (const capture of captureSet()) expect(capture.file).toMatch(CAPTURE_FILE);
    expect(v1Files.filter((file) => !CAPTURE_FILE.test(file))).toEqual([]);
    expect(captureSet().filter((capture) => capture.view).every((capture) => capture.file.includes(`-${String(capture.width)}-view-`))).toBe(true);
  });

  it('R178: main tracks no file of the set — it lives on the captures branch (FR-SDD-22)', () => {
    const tracked = execFileSync('git', ['ls-files', '-z', '--', CAPTURE_DIR], { encoding: 'utf8' })
      .split('\0')
      .filter((path) => /\/v1-[^/]*\.png$/.test(path));
    expect(tracked).toEqual([]);
  });

  it.runIf(wholeSet)('has every capture on disk, and none of them empty', () => {
    const missing = captureSet()
      .filter((capture) => !files.has(capture.file))
      .map((capture) => capture.file);
    expect(missing).toEqual([]);
    const empty = captureSet().filter((capture) => statSync(join(CAPTURE_DIR, capture.file)).size === 0);
    expect(empty.map((capture) => capture.file)).toEqual([]);
  });

  it.runIf(wholeSet)('carries no v1 capture the set does not name', () => {
    const named = new Set(captureSet().map((capture) => capture.file));
    expect(v1Files.filter((file) => !named.has(file))).toEqual([]);
  });
});

/**
 * R108 (FR-DS-6; D-706, D-728): the dev page's captures, the `design` group.
 * Four files — the two widths by the two themes, no language — in a directory
 * of their own under `docs/screenshots/`, held to the set the same way the
 * `v1-` files are: every one named is on disk and non-empty, and nothing else
 * is there. `docs/DESIGN.md` links them, so a missing one is also a broken link.
 * Regenerate with `npm run design:captures`.
 */
describe('the design captures', () => {
  it('are the two widths by the two themes, named by the one pattern', () => {
    expect(designCaptureSet().map((capture) => capture.file)).toEqual(['design-primitives-390-dark.png', 'design-primitives-390-night.png', 'design-primitives-1280-dark.png', 'design-primitives-1280-night.png']);
    for (const capture of designCaptureSet()) expect(capture.file).toMatch(DESIGN_FILE);
    expect(designCaptureSet()).toHaveLength(THEMES.length * 2);
  });

  it('are every one on disk, none of them empty', () => {
    const present = new Set(designFiles);
    expect(designCaptureSet().filter((capture) => !present.has(capture.file)).map((capture) => capture.file)).toEqual([]);
    expect(designCaptureSet().filter((capture) => statSync(join(DESIGN_CAPTURE_DIR, capture.file)).size === 0)).toEqual([]);
  });

  it('and the directory carries nothing the group does not name', () => {
    const named = new Set(designCaptureSet().map((capture) => capture.file));
    expect(designFiles.filter((file) => !named.has(file))).toEqual([]);
  });
});
