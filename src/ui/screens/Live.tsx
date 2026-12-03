import { createContext, lazy, Suspense, useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import { useLocale, useT } from '../../i18n/useT';
import { cloudVerdict } from '../../lib/cloudVerdict';
import { hintFitsBeside, scrubPlacement, type PageShape, type ScrubPlacement } from '../../lib/layout';
import { landmarkLine, landmarkNames } from '../../lib/landmarkLine';
import { legendKeys, legendRows } from '../../lib/legend';
import { LIVE_WINDOW_MS, livePasses } from '../../lib/livePasses';
import { isNoEvent, nextEvent as nextEventOf } from '../../lib/nextEvent';
import { contextLine } from '../../lib/contextLine';
import { BODIES_EVERY_MS, due, HASH_EVERY_MS, heldOffset, linkInstant, nightEnd, watchLoop } from '../../lib/playback';
import { liveLinkHash, shareUrl, type LiveLink } from '../../lib/shareLinks';
import { tonightBand } from '../../lib/shownTime';
import { formatClock } from '../../lib/timeFormat';
import type { Span } from '../../lib/timeStripe';
import { nextPassStrip, watchInstant } from '../../lib/nextPassStrip';
import { nextTarget, TONIGHT_LEAD_MS, tonightTarget } from '../../lib/tonightJump';
import type { ChartView, EpochMs, NoradId, Observer, Pass } from '../../model';
import type { SkyScene } from '../components/guide/skychart/window/scene';
import { STAR_LABEL_HOLD_S } from '../components/live/field';
import { PlaceGroup } from '../components/live/PlaceGroup';
import { LayersGroup, TurnGroup, useSkyLayers } from '../components/live/SkyLayers';
import { Disclosure } from '../components/primitives/Disclosure';
import { isFeatured, selectOrbitHeight, useAppStore, type ElementsState, type PassesState } from '../../state';
import { count } from '../../state/measure';
import { sameLocation } from '../../state/slices/location';
import { FailureLine } from '../components/common/FailureLine';
import { Header } from '../components/common/Header';
import { ShareButton } from '../components/common/ShareButton';
import { PageNotices, type LinkNoteKind } from '../components/common/VisitNotice';
import { SkyChart } from '../components/guide/skychart/SkyChart';
import { useChartHand } from '../components/guide/skychart/useChartHand';
import type { ChartHand } from '../components/guide/skychart/SkyChart.types';
import { viewFor } from './chartViewDefault';
import { LiveSkyRows, LiveUpNow, LiveView } from './sky/live/Group';
import { LazyFacts, useFactsPrefetch } from '../components/sky/facts/LazyFacts';
import { fromKeyboard } from '../components/sky/facts/keyboardIntent';
import type { FactsStars, FactsSubject, SkyPick } from '../components/sky/facts/subject';
import { LiveTime } from './sky/live/Time';
import { useSkyBodies } from '../components/guide/skychart/useSkyBodies';
import { useSkyScene } from '../components/guide/skychart/useSkyScene';
import { ControlsSheet } from '../components/sky/ControlsSheet';
import { FollowControl } from '../components/live/FollowControl';
import { drawnAt, hiddenMarkers } from '../components/live/hiddenObjects';
import { arcKey, withArcStates } from '../components/live/liveArcs';
import { NextPassStrip, type NextPassStripProps } from '../components/live/NextPassStrip';
import { FollowAsk } from '../components/sky/FollowAsk';
import { HiddenToggle, ScrubButton } from '../components/sky/time/PlaybackControls';
import { TimeControl } from '../components/sky/time/TimeControl';
import { ContextLine, DaytimeLine, ShownTime, shownTimeText, type ShownTimeProps } from '../components/live/ShownTime';
import { SkyHead } from '../components/sky/SkyHead';
import { INDICATOR_MARK_PX, StateIndicator } from '../components/live/StateIndicator';
import { StepControls } from '../components/live/StepControls';
import { TimeTaps } from '../components/live/TimeTaps';
import { TimeTrack, type TimeTrackProps } from '../components/live/TimeTrack';
import { useHiddenObjects } from '../components/live/useHiddenObjects';
import { usePageShape } from '../components/live/usePageShape';
import { usePlayback, type Opening } from '../components/sky/time/usePlayback';
import { useSkyBands } from '../components/live/useSkyBands';
import { useWakeLock, type WakeLockState } from '../components/live/useWakeLock';
import { useStarSource } from '../components/live/useStarSource';
import { useWallThrottle } from '../components/live/useWallThrottle';
import { Mark } from '../components/mark/Mark';
import { JumpControl, NextEventBlock } from '../components/passes/NextEventBlock';
import { FollowToggle } from '../components/sky/FollowToggle';
import { useFollow } from '../components/sky/useFollow';
import { SkyHint, useSkyHintLine, useSkyHintShown } from '../components/sky/SkyHint';
import { skyKeys } from '../components/sky/skyKeys';
import { PICK_SELECTOR, SkyViewChartSlot, SkyViewLayout } from '../components/sky/SkyViewLayout';
import { useLayoutMode } from '../hooks/useLayoutMode';
import { REDUCED_MOTION, useMediaQuery } from '../hooks/useMediaQuery';
import { useNow } from '../hooks/useNow';
import { usePageObserver } from '../hooks/useOwnObserver';
import { VisuallyHidden } from '../components/primitives/VisuallyHidden';
import { SectionHeading } from '../components/primitives/SectionHeading';
import styles from './Live.module.css';
import { jumpFitsOnPath, jumpPlacement, liveShape, rowsFor, type LiveRow } from './liveRows';
import { depth } from '../navigation';
import { requestPlace } from './home/placeRequest';

/**
 * R32 (FR-LIVE-1, FR-LIVE-2, FR-LIVE-3, FR-LIVE-9, FR-LIVE-10; US-15 AC1, AC2,
 * AC9): the live page at `#live`. The whole viewport is the dome, with a row
 * of controls above it and, under it, the time stripe, the playback controls
 * and the status strip. R222 (D-1230): live is a tab — it has no Back, and
 * `Esc` closes only what is open on it (the sheet, the facts). The
 * route itself is `LiveRoute.ts`; `App.tsx` mounts this page instead of the
 * home screen, as a lazy chunk of its own (PLAN §11).
 *
 * **One geometry (FR-LIVE-10).** Every satellite on this page is drawn by
 * `SkyChart` from `Pass.track`, with `now = t` and the passes whose interval
 * overlaps `now … now + 24 h`, coloured per satellite in pass order
 * (`colorBy="pass"`, D-158). The hidden objects (FR-LIVE-6) go through the
 * same props as pre-worded markers (D-168). Nothing here draws a satellite
 * any other way, and the count in the strip is the number of markers the
 * chart draws (D-160).
 *
 * **The instant (R33: FR-LIVE-4, FR-LIVE-5, FR-LIVE-9; D-81).** `usePlayback`
 * owns it: real time on the 10 s tick (each second on wide, where it runs at
 * 1×: R208, FR-STRIP-4), or an instant held by the link, a scrub or playback.
 * The window's `now` is always real time: what is drawn
 * is the coming 24 h, whatever instant inside it is shown. The hash follows
 * the shown instant at most twice a second while scrubbing and never while
 * playing (D-171), so a reload or a share lands on the same moment.
 *
 * **Sun, Moon and sky (FR-DOME-6, FR-LIVE-3, FR-LIVE-5).** `useSkyBodies`
 * evaluates them here, at most once per second of wall time whatever the
 * speed, and hands them to the chart, so the page owns the one evaluation
 * the strip and the dome both read (D-149).
 *
 * **Inert states (FR-LIVE-1).** No observer, or no elements, is one line and
 * the return control — the top row stays, so the language and the theme are
 * still reachable on a page with no header (on wide; compact is D-244).
 *
 * **Trajectories (R48: FR-TRAJ-1..5, FR-WIN-6, FR-LIVE-7 as amended).** Each
 * pass carries its arc state at the shown instant (`liveArcs.ts`, D-189), so
 * the tracks appear, grow and fade as time moves; the stripe block is the
 * readout, the three-row stripe and the stepping row (D-190); the window view
 * shows real time and hides the block and the playback row (FR-WIN-6).
 *
 * **Two states (R77: FR-WATCH-1..4, FR-WATCH-8; D-446, D-447).** The page is
 * watching while the shown instant is real time — the next event as its
 * headline, the drawing, one conditions line and the 24 h overview — and
 * scrubbing while an instant is held, when the held instant is the headline and
 * the stripe, the step row and the playback row come out. `[ scrub ]` enters it
 * and `[ back to live ]` leaves it; what each state renders is `liveRows.ts`'s
 * table, and a row it does not list is not in the DOM.
 *
 * **Tonight on the phone (R144: FR-TONIGHT-1, 2, 4, 6, 9; FR-WATCH-1..5 as
 * amended v2.7; D-898, D-901, D-902, D-904, D-905).** On compact the two states
 * are still a fact read from `t`, but the page renders one inventory in both:
 * the shown time with the time line's end, the context line, the view row, the time
 * track, the three taps and `[ list (n) ] Share`. Wide is R77's page, untouched.
 *
 * **The full sky (R148: FR-FULL-1..7; D-919..D-928, D-934..D-936).**
 * On compact the page is the layout's `full` form: the box is the screen, the
 * head (`[ ← ]` and the shown time) is the banner fixed over its top-left, and
 * `[ controls ]` at the bottom-right opens a sheet over the sky with the
 * context line, the track and the taps, the view row, the facing row and the
 * actions with the list panel. `Esc` takes the sheet and then the page.
 *
 * **The strip (R213: FR-STRIP-1..3, FR-STRIP-5; D-1232).** `#live` opens at
 * real time and asks nothing: the next-pass strip, at the box's foot on compact
 * and at the rail's head on wide, offers the pass (`▶ watch`) and, away from
 * real time, the way back (`● back to live`).
 *
 * **The sheet (R150: FR-GYRO-7, FR-GYRO-8, FR-GYRO-10; D-947..D-951).** The
 * sheet is a bottom sheet in both shapes and closes on its `×`, a swipe down,
 * `[ controls ]` or `Esc`; a tap on the sky with it open is the sky's. It ends
 * with the satellites: "Satellites (n)" with the hidden toggle at its end and
 * the list open under it, in place of `[ list (n) ]`.
 *
 * **Following the phone (R152: FR-GYRO-1, FR-GYRO-2, FR-GYRO-5, FR-GYRO-6;
 * D-943..D-945).** Where the phone has the sensor, `[ follow the phone ]`
 * stands in the sheet after the view row (compact) and in the rail's `View`
 * group (wide); on, the page's own window takes the sensor, and a drag or a
 * box key hands it back (`onFollowEnd`). The state is this page's
 * `useFollow()` (R159, FR-PHONE-1, FR-PHONE-2): on at mount where nothing has
 * to be asked, armed by a saved grant, off otherwise. The sky screen the view control used to open is gone, with the
 * `Esc` step and the inert top row it had.
 */
export interface LivePageProps {
  /** The `#live?…` link, or `null` for the bare route. */
  link: LiveLink | null;
  /**
   * R190 (R186's note): the hand camera's slot for the visit, held by `App`, which mounts the page in another shell on
   * each side of the wide breakpoint — so the facing survives the remount as it survives a turn. Absent, the page's own.
   */
  chartHand?: ChartHand;
}

/** FR-VIS-5's tick: real time advances at the pace of the Now panel. */
export const TICK_MS = 10_000;

export function LivePage({ link, chartHand: visitHand }: LivePageProps) {
  const t = useT();
  // R203 (FR-OPEN-7, D-1180, D-1205): the example opens the page; "needs a place" is for no example, or one the fallback replaced.
  const observer = usePageObserver();
  const elements = useAppStore((s) => s.elements);
  /*
   * R48 (FR-LIVE-7 as amended, FR-COMP-1, D-244): on compact the top row is one
   * row — the return control and the place, which ellipsises — and the language
   * and theme switches are not on it: with them it was three rows of 48 px
   * tap targets, and FR-COMP-2 puts both on the settings page on a phone
   * (R52). Wide has the room and keeps them, as R32 laid the page out.
   */
  /*
   * R222 (FR-A11Y-4, D-1230): live is a tab, with no Back to take the focus on the way in, so it takes the page's
   * `h1` as the shell gives a tab whose opener went — here from inside, the chunk being lazy. Only when the page was
   * entered from inside the app (`depth() > 0`): a load leaves the focus where the browser puts it.
   */
  useEffect(() => {
    if (depth() === 0 || document.activeElement !== document.body) return;
    const heading = document.querySelector<HTMLElement>('[data-testid="live-page"] h1');
    if (!heading) return;
    if (!heading.hasAttribute('tabindex')) {
      heading.setAttribute('tabindex', '-1');
      heading.addEventListener('blur', () => heading.removeAttribute('tabindex'), { once: true });
    }
    heading.focus();
  }, []);
  /*
   * R148 (FR-FULL-5; D-927) → R152 (FR-GYRO-6, D-945) → R222 (D-1230): `Esc` in steps, in this one listener — the
   * open sheet closes, then the facts do; with nothing open the key is not the page's (live is a tab, nothing to
   * leave to). The steps are the sky page's state (`LiveSky`, mounted only with a sky to draw), read through
   * `escRef`: it answers `true` when it took the key.
   */
  const escRef = useRef<() => boolean>(() => false);
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape') return;
      // R189: on wide the app's listener runs here too, and its `Esc` closes the shortcuts overlay first (D-73).
      if (event.defaultPrevented || document.querySelector('[data-testid="shortcuts-overlay"]') !== null) return;
      if (escRef.current()) event.preventDefault();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const passes = useAppStore((s) => s.passes);
  const retryElements = useAppStore((s) => s.retryElements);
  const state = liveState(observer, elements, passes);
  // R34 (FR-LIVE-7): the screen stays awake while there is a sky to watch; an inert page asks for nothing.
  const wakeLock = useWakeLock(state === 'sky');
  // D-1152 (FR-MEAS-2): the live page's start failing is its own failure line, counted where the page shows it.
  const failed = state === 'failed';
  useEffect(() => {
    if (failed) count('failure', 'live');
  }, [failed]);

  if (state !== 'sky' || observer === null) {
    return (
      <Page state="inert" wakeLock={wakeLock} placement={null} top={<TopRow place={observer?.label ?? null} />}>
        <div className={styles.inert} data-testid="live-inert" data-inert={state}>
          {/* R222 (FR-LAND-5): no place and no example — the place group in the sky's box, the tagline above it. */}
          {state === 'no-place' && <PlaceGroup />}
          {state === 'loading' && (
            <p className={styles.inertLine}>
              <Mark tier="header32" sizePx={INDICATOR_MARK_PX} running />
              <span role="status" data-testid="live-loading">
                {t.live.loadingElements}
              </span>
            </p>
          )}
          {state === 'failed' && elements.status === 'error' && <FailureLine failure={elements.failure} what={t.failure.what.elements} instead={t.live.failedInstead} onRetry={retryElements} />}
        </div>
      </Page>
    );
  }
  return <LiveSky observer={observer} link={link} wakeLock={wakeLock} escRef={escRef} visitHand={visitHand} />;
}

/**
 * R89 (FR-LIVE-1 as amended v2.1, FR-OFF-8, FR-FAIL-6; F-92): what the page can be before it draws, told apart.
 * No observer is **no place**. With one, the page draws once the elements are ready — or, with no usable
 * elements, once the passes for this place are on screen from the stored run (FR-OFF-8: the stored passes'
 * tracks, rather than standing inert for want of a network). Otherwise a failed load is **failed** and anything
 * else — idle before the effects start, a load or a retry under way — is **loading**, so a cold `#live` opens on
 * loading and never flashes the failed text.
 */
export type LiveState = 'no-place' | 'loading' | 'failed' | 'sky';

export function liveState(observer: Observer | null, elements: ElementsState, passes: PassesState): LiveState {
  if (observer === null) return 'no-place';
  if (elements.status === 'ready') return 'sky';
  if (sameLocation(passes.observer, observer) && passes.passes.length > 0) return 'sky';
  return elements.status === 'error' ? 'failed' : 'loading';
}

/**
 * The page's own element, rendered by whichever of the two pages there is. `data-scrub-placement` is
 * `scrubPlacement`'s answer, for the stylesheet and the tests. R187 (D-1133): on wide it is `under` at every size —
 * the scrub block is the rail's `Time` row — so the fold R69 and R78 wrote here is gone.
 */
function Page({ state, wakeLock, placement, shape = 'portrait', form = 'rows', top, title, children }: { state: 'live' | 'inert'; wakeLock: WakeLockState; placement: ScrubPlacement | null; shape?: PageShape; form?: 'rows' | 'full'; top: ReactNode; title?: string; children: ReactNode }) {
  const t = useT();
  const compact = useLayoutMode() === 'compact';
  const attributes = {
    'data-testid': 'live-page',
    'data-state': state,
    'data-wake-lock': wakeLock,
    'data-compact': compact,
    'data-shape': shape,
    'data-form': form,
    ...(placement === null ? {} : { 'data-scrub-placement': placement }),
  };
  /*
   * R186 (FR-WIDE-1, D-1098): on wide the page stands in the app's `main` under the app's header, as the stars page
   * does, so it renders neither landmark nor the top row; the `h1` stays, for the outline.
   */
  if (!compact) {
    return (
      <div className={styles.desk} {...attributes}>
        <VisuallyHidden as="h1">{title ?? t.live.open}</VisuallyHidden>
        {children}
      </div>
    );
  }
  if (form === 'full') return <FullPage attributes={attributes} title={title ?? t.live.open} top={top}>{children}</FullPage>;
  /*
   * R92 (FR-A11Y-1, D-529; F-71): the page's landmarks. The top row is the `banner` and everything under it the
   * `main`, both `display: contents`, so their children are still the cells of this grid and no area is re-cut
   * (FR-SHP-2). The `h1` is the page's name, for the outline and not the eye — the page already says where it is
   * with the `live` word beside the bead — and being absolutely positioned it takes no cell of the grid.
   */
  return (
    // R144 (FR-TONIGHT-9): every shape is one viewport high; R148 (FR-FULL-1, D-919): the compact sky page is the full form.
    <div className={styles.page} {...attributes}>
      <header className="landmark-contents">{top}</header>
      <main className="landmark-contents">
        <VisuallyHidden as="h1">{title ?? t.live.open}</VisuallyHidden>
        {children}
      </main>
    </div>
  );
}

/** R232 (D-1325): the header's bottom edge, in px from the viewport's top, written on the page root for its stylesheet. */
const HEAD_END = '--live-head-end';

/**
 * R232 (FR-REV-1, D-1325): the compact sky page. The header — the mark and `live` / `satellites` / `settings`, as
 * `#pass` draws it — is the page's `banner` and its grid's top row; the sky's box, fixed to the viewport, starts under
 * it, its edge measured here (`HEAD_END`) and read by `Live.module.css`. The head over the sky (the shown time) and
 * the link notes stand in the `main`, inside the box. A header that changes height without changing size goes unseen.
 */
function FullPage({ attributes, title, top, children }: { attributes: Record<string, unknown>; title: string; top: ReactNode; children: ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const root = rootRef.current;
    const head = headRef.current;
    if (!root || !head) return;
    const measure = (): void => {
      root.style.setProperty(HEAD_END, `${String(Math.ceil(head.getBoundingClientRect().bottom))}px`);
    };
    measure();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(head);
    window.addEventListener('resize', measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);
  return (
    <div ref={rootRef} className={styles.page} {...attributes}>
      <div ref={headRef} className={styles.fullHeader} data-testid="live-header-row">
        <Header page="live" />
      </div>
      <main className="landmark-contents">
        <VisuallyHidden as="h1">{title}</VisuallyHidden>
        {top}
        {children}
      </main>
    </div>
  );
}

/**
 * The page's top row. R129 (FR-FLOW-3, D-845): the row is the app's one `Header`, told it is the live page — on wide
 * the one header row every page has, with `live` marked in its links; on compact `[ ← ]`, the page's name and the
 * place. The language and theme switches the wide row used to carry here (D-244) are the settings page's (V26-10).
 * It is a `div`: the `banner` is the page's own, in its grid.
 *
 * R148, R149 (FR-FULL-2, D-934): the compact page with a place has `SkyHead` over the sky in its stead, so on compact
 * this row is the inert page's alone. R232 (D-1325): the compact sky page draws the tab row itself (`FullPage`).
 * R222 (D-1230): no Back — live is a tab.
 */
function TopRow({ place }: { place: string | null }) {
  return (
    /* R89 (FR-VISIT-2, FR-VISIT-3): the visit notice and the link's moment note head the page under this row,
       R87's components as home mounts them; empty, the strip is not drawn and the area is the row alone. */
    <div className={styles.topArea} data-testid="live-top-area">
      <div className={styles.topRow} data-testid="live-top-row">
        <Header page="live" landmark={false} context={place} />
      </div>
      <PageNotices kinds={LIVE_NOTES} />
    </div>
  );
}

/** FR-VISIT-3: the notes a live link can leave — its moment has passed, or is beyond the stripe's span. */
const LIVE_NOTES: readonly LinkNoteKind[] = ['past', 'far'];

/**
 * D-171: the hash follows the shown instant so a reload or a share lands on
 * it — written with `replaceState` (no history entry, no `hashchange`), at
 * most twice a second while scrubbing and never while playing from a held instant, where it would
 * be a write per frame for a URL nobody can copy in time. Real time is the
 * bare route, `#live`, not a link: a reload then opens on the saved observer
 * with its own label, where a `#live?lat=…` would rename it to coordinates
 * (D-162); the share action is where the observer goes into a URL.
 */
export const LIVE_ROUTE_HASH = '#live';

function useHashFollows(observer: Observer, shown: EpochMs, realTime: boolean, playing: boolean): void {
  const lastWrite = useRef<number | null>(null);
  useEffect(() => {
    // Real time running (FR-STRIP-4) still writes its bare route: it is one value however long it runs.
    if (playing && !realTime) return;
    const hash = realTime ? LIVE_ROUTE_HASH : liveLinkHash({ observer: { lat: observer.lat, lon: observer.lon, altM: observer.altM }, t: shown });
    const write = (): void => {
      if (window.location.hash === hash) return;
      lastWrite.current = Date.now();
      window.history.replaceState(window.history.state, '', `${window.location.pathname}${window.location.search}${hash}`);
    };
    const wall = Date.now();
    if (due(lastWrite.current, wall, HASH_EVERY_MS)) {
      write();
      return;
    }
    const timer = window.setTimeout(write, (lastWrite.current ?? wall) + HASH_EVERY_MS - wall);
    return () => {
      window.clearTimeout(timer);
    };
  }, [observer, shown, realTime, playing]);
}

/**
 * R101 (FR-JUMP-1, D-624): whether `[ see this pass ]` fits after the headline's path line on the wide page, for
 * `liveRows.ts`'s `jumpPlacement`. Measured, since the path is the pass's words and the rail is what the box
 * leaves: where the path's last line ends (a range over its words, which lay out the same wherever the control
 * goes, so the answer cannot feed itself), and the control's own width wherever it last stood. Until the control
 * has been seen the answer is "fits", so it is drawn on the path first and measured there.
 */
function useJumpFitsOnPath(active: boolean, headlineRef: RefObject<HTMLDivElement | null>, cells: number, passes: readonly Pass[], placement: ScrubPlacement): boolean {
  const [fits, setFits] = useState(true);
  const controlPx = useRef<number | null>(null);
  useLayoutEffect(() => {
    const root = headlineRef.current;
    if (!active || !root || typeof ResizeObserver === 'undefined') return;
    const measure = (): void => {
      const control = document.querySelector('[data-testid="next-event-see"]');
      const width = control?.getBoundingClientRect().width ?? 0;
      if (width > 0) controlPx.current = width;
      const line = root.querySelector('[data-testid="next-event-path"]');
      const words = line?.querySelector('[data-path-text]');
      if (!line || !words || controlPx.current === null) return;
      const range = document.createRange();
      range.selectNodeContents(words);
      if (typeof range.getClientRects !== 'function') return;
      const rects = range.getClientRects();
      const last = rects[rects.length - 1];
      if (!last) return;
      const row = line.getBoundingClientRect();
      const next = jumpFitsOnPath({ lastLineEndPx: last.right - row.left, spacePx: controlPx.current / cells, controlPx: controlPx.current, rowPx: row.width });
      setFits((was) => (was === next ? was : next));
    };
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    measure();
    return () => {
      observer.disconnect();
    };
  }, [active, headlineRef, cells, passes, placement]);
  return fits;
}

/**
 * R144 (FR-TONIGHT-7, D-911): the 1 s clock `ShownTime` reads its seconds from while `t` is real time. One clock for
 * the page, so the headline, the track's value text and `▶` from real time (`usePlayback`'s `realFrom`, through
 * `clockRef`) all read the same second. A provider of its own: its tick re-renders the readers below and not the
 * page, which hands it its children already made, so the page re-renders on its 10 s tick and the frames alone.
 */
const SecondClockContext = createContext<EpochMs>(0);

function SecondClock({ clockRef, children }: { clockRef: RefObject<EpochMs>; children: ReactNode }) {
  const clock = useNow(1_000);
  useLayoutEffect(() => {
    clockRef.current = clock;
  }, [clock, clockRef]);
  return <SecondClockContext.Provider value={clock}>{children}</SecondClockContext.Provider>;
}

/** R148 (FR-FULL-2, D-920): the head over the sky — the shown time — on the page's 1 s clock. R222 (D-1230): no `[ ← ]`, live is a tab. */
function ClockedHead(props: Omit<ShownTimeProps, 'clock'>) {
  const clock = useContext(SecondClockContext);
  return <SkyHead line={<ShownTime {...props} clock={clock} />} />;
}

/**
 * R213 (FR-STRIP-1): the strip on the second's clock while `t` is real time, so its countdown and the block's tick
 * with the headline. The block keeps its own form (V30-30), so it is handed the strip's pass and the same instant.
 * R229 (FR-REV-4, FR-STRIP-7; D-1323): `showFaint` is the list's switch, so the strip never offers a pass the list
 * hides; `openPlace` is the place dialog's opener, the example city's link.
 */
function ClockedStrip({
  passes,
  now,
  realTime,
  renderBlock,
  showFaint,
  openPlace,
  ...props
}: Omit<NextPassStripProps, 'strip' | 'live' | 'block' | 'onPlace'> & {
  passes: readonly Pass[];
  now: EpochMs;
  realTime: boolean;
  showFaint: boolean;
  openPlace: () => void;
  renderBlock?: (pass: Pass | null, at: EpochMs) => ReactNode;
}) {
  const clock = useContext(SecondClockContext);
  const at = realTime ? clock : props.t;
  const strip = nextPassStrip({ passes, shownMs: at, nowMs: now, faint: { showFaint, isIss: isFeatured } });
  return <NextPassStrip {...props} t={at} strip={strip} live={realTime} onPlace={openPlace} block={renderBlock?.(strip.kind === 'none' ? null : strip.pass, at)} />;
}

/** The time track, its value text the headline's words on the same 1 s clock (FR-TONIGHT-3, D-900). */
function ClockedTrack({ shownTime, ...props }: Omit<TimeTrackProps, 'valueText'> & { shownTime: Omit<ShownTimeProps, 'clock'> }) {
  const m = useT();
  const locale = useLocale();
  const clock = useContext(SecondClockContext);
  return <TimeTrack {...props} valueText={shownTimeText(m, locale, { ...shownTime, clock })} />;
}

/** R222 (FR-LAND-3, FR-GLOBE-12; D-1295): `Up from <place>`, its own lazy chunk (`UpFrom-*.js`), on every view and width. */
const UpFrom = lazy(() => import('../components/live/UpFrom').then((module) => ({ default: module.UpFromField })));

/** FR-LAND-2, FR-STRIP-4 (D-1233): a desk opens on real time running at 1×. */
const WIDE_OPENING: Opening = { speed: 1 };

/** The page with something to draw: the chart, the headline, the conditions, the timelines, the controls and the share action, for one observer. */
function LiveSky({ observer, link, wakeLock, escRef, visitHand }: { observer: Observer; link: LiveLink | null; wakeLock: WakeLockState; escRef: RefObject<() => boolean>; visitHand: ChartHand | undefined }) {
  const t = useT();
  const mode = useLayoutMode();
  const compact = mode === 'compact';
  const shape = usePageShape();
  /*
   * R148 (FR-FULL-4, FR-FULL-5; D-921): the sheet's open state is the page's — `useState`, so every visit opens with
   * it closed, and held here rather than in the sheet so the turn of the phone, which keeps this page mounted
   * (D-877), keeps it. Nothing of it reaches the hash or the history.
   */
  const [sheetOpen, setSheetOpen] = useState(false);
  // FR-FULL-5: closing by the page's own way — `Esc` (R150: the tap on the sky is withdrawn, D-948) — returns the focus to `[ controls ]`.
  const closeSheet = useCallback(() => {
    setSheetOpen(false);
    document.querySelector<HTMLElement>('[data-testid="live-controls"]')?.focus();
  }, []);
  // R85 (F-81): the dome row, inside which the short wide inventory's scroll box is measured.
  const domeRef = useRef<HTMLDivElement>(null);
  /*
   * D-789 (R121 review): the window in the box is this page's, not its chart's, so the hand camera's facing is held
   * here, where a turn of the phone keeps it (FR-FLOW-15).
   */
  const ownHand = useChartHand();
  const chartHand = visitHand ?? ownHand;
  /*
   * R152 (FR-GYRO-1, FR-GYRO-2, FR-GYRO-4; D-943, D-944): whether the page's own window follows the phone. R159
   * (FR-PHONE-1, FR-PHONE-2; D-962): the page's `useFollow()` — on at mount where nothing has to be asked, armed by a
   * saved grant so the first touch on the sky asks (`onFirstTouch`), off otherwise; the sheet's toggle (and wide's)
   * and the overlay's `[ follow ]` read it and press its `turnOn`/`turnOff`, and the window ends it when the finger
   * takes the sky back (`onFollowEnd`). The controls are drawn only where the sensor is (`follow.sensor`, FR-WIN-4's
   * presence test, asked once at mount), so a page without one has no row for them at all.
   */
  const follow = useFollow(compact);
  const following = follow.on;
  const sensor = follow.sensor;
  const followToggle = sensor ? <FollowToggle follow={follow} /> : null;
  // R157 (FR-PHONE-3, D-964): `[ follow ]` before `[ controls ]` on the overlay's bottom row, the same state as the sheet's toggle.
  const followControl = sensor ? <FollowControl follow={follow} showRefusal={!sheetOpen} /> : null;
  // R187 (D-1133): wide no longer measures the box, so the scrub block is never the overlay; the rail's `Time` row holds it.
  const placement = scrubPlacement({ mode, shape, boxHeightPx: null });
  const locale = useLocale();
  const passesState = useAppStore((s) => s.passes);
  const elements = useAppStore((s) => s.elements);
  const weather = useAppStore((s) => s.weather);
  const liveHidden = useAppStore((s) => s.liveHidden);
  const showFaint = useAppStore((s) => s.showFaint);
  const setLiveHidden = useAppStore((s) => s.setLiveHidden);
  const now = useNow(TICK_MS);
  const span = useMemo<Span>(() => ({ start: now, end: now + LIVE_WINDOW_MS }), [now]);
  // The passes belong to this observer only once the slice says so; before that the dome is empty rather than someone else's.
  // R89 (FR-OFF-8): by place and not by object, since a stored run's observer is the one it was stored with.
  const ownPasses = sameLocation(passesState.observer, observer);
  const passes = useMemo(() => (ownPasses ? livePasses(passesState.passes, now) : []), [ownPasses, passesState.passes, now]);
  const bands = useSkyBands(observer, span);
  // FR-LIVE-4, FR-LIVE-5, FR-LIVE-9: the link's instant, real time, or wherever the stripe and playback have taken it.
  // R89 (FR-VISIT-3): a link's moment that has passed opens watching, and one beyond the span holds at its end.
  const [initial] = useState(() => linkInstant(link?.t ?? null, now, LIVE_WINDOW_MS));
  /*
   * R144 (FR-TONIGHT-5, D-899, D-908): on compact playback runs at the automatic rate — 60× while a pass is up or
   * near, 600× between — read each frame from the visible passes, and stops at the end of the night the instant is
   * in (`nightEnd`, over the stripe's bands). Wide keeps the chosen speed and the span's end.
   *
   * R208 (FR-STRIP-4, FR-LAND-2; D-1233): wide opens playing — real time at 1×, each second — and is so again whenever
   * it returns to real time; compact opens at real time on its tick.
   */
  const nightEndRule = useCallback((from: EpochMs) => nightEnd(bands, from), [bands]);
  // R144 (FR-TONIGHT-7): `▶` from real time starts at the second the headline shows, not at the 10 s tick before it.
  const clockRef = useRef<EpochMs>(now);
  const readClock = useCallback(() => clockRef.current, []);
  const playback = usePlayback({ span, realNow: now, initial, ...(compact ? { speed: 'auto' as const, passes, end: nightEndRule, realFrom: readClock } : { opening: WIDE_OPENING }) });
  // The members are each `usePlayback`'s own callbacks; the object around them is new every render (R144 review).
  const { scrub, play, pause, toNow, watch } = playback;
  const shown = playback.t;
  const reducedMotion = useMediaQuery(REDUCED_MOTION);
  /*
   * R213 (FR-STRIP-2, D-1242): `▶ watch` lands a minute before the rise, or lands paused under reduced motion
   * (FR-TONIGHT-2). R235 (FR-STRIP-2 and FR-TONIGHT-5 as amended, D-1327): it plays the pass at `watchRate` at both
   * widths, holds at the set and starts again, until a pause, a move or `● back to live` (the hook's end conditions);
   * `autoSpeed` is not read meanwhile. `count` sends one `watch` per visit.
   */
  const watchPass = useCallback(
    (pass: Pass) => {
      count('watch');
      if (!reducedMotion) {
        watch(watchLoop(pass));
        return;
      }
      scrub(watchInstant(pass));
      pause();
    },
    [scrub, pause, watch, reducedMotion],
  );
  /*
   * R188 (FR-FACT-2, FR-FACT-3; D-1101): on wide a click, a tap or `Enter` on a legend row or an arc shows its
   * satellite's facts in the page group, and one on a star, a planet or the Moon its facts, until `Esc`, `[ × ]` or
   * another pick; the row's highlight is the chart's (FR-LEG-4). Page state, never in the hash or the store.
   */
  const [picked, setPicked] = useState<{ what: { kind: 'pass'; noradId: NoradId; name: string } | { kind: 'sky'; pick: SkyPick }; keyboard: boolean } | null>(null);
  // D-927: the middle steps of `Esc` — the sheet closed, then the facts.
  useLayoutEffect(() => {
    escRef.current = () => {
      if (sheetOpen) {
        closeSheet();
        return true;
      }
      // R188 (FR-FACT-2, FR-FACT-3): then the facts group, before the page is left.
      if (picked !== null) {
        setPicked(null);
        return true;
      }
      return false;
    };
  });
  useEffect(
    () => () => {
      escRef.current = () => false;
    },
    [escRef],
  );
  /*
   * R77 (FR-WATCH-1, D-446): the page is watching while the shown instant is real time and scrubbing while it is
   * held — paused, or playing from a held instant. The state is that predicate over the instant `usePlayback` already
   * holds, and nothing else: no flag in the store, nothing new in the hash. So a `#live?t=` link opens scrubbing
   * (its `t` is held from the first render), a bare `#live` opens watching, and no code here knows about states
   * beyond this line. `rowsFor` (D-447) is what the page renders in each.
   */
  const scrubbing = !playback.realTime;
  const inventory = useMemo(() => rowsFor(scrubbing ? 'scrubbing' : 'watching', mode, liveShape(placement)), [scrubbing, mode, placement]);
  const rows = useMemo(() => new Set(inventory), [inventory]);
  const has = (row: LiveRow): boolean => rows.has(row);
  // FR-LIVE-5: the two bodies at most once per second of wall time, whatever the speed.
  const bodiesAt = useWallThrottle(shown, BODIES_EVERY_MS);
  const bodies = useSkyBodies({ observer, now: bodiesAt });
  /*
   * R123 (FR-SKY-3, FR-SKY-8, FR-STAR-13; D-791): the stars under the arcs, at the shown instant — one scene for
   * whichever view the page draws and for the screen, rotated once per shown instant, so at 3600× the stars turn
   * with the arcs. The positions carry the Sun at the same shown instant, not the
   * once-a-second bodies, and no Sun altitude thins them (FR-DARK-2).
   */
  // R222 (FR-LAND-3, D-1240): the layers are the stars page's four switches now (`useSkyLayers`, below), so the source is always asked for.
  const starSource = useStarSource(true);
  /*
   * R127 (FR-SKY-11, FR-SKY-13; D-796, D-797): the highlighted pass is the one the headline is about — `nextEvent` on
   * the page's clock, as the next-event block reads it (the block ticks on the real time, not the shown instant) — so
   * the scene's landmark is its peak's, the window's picker offers its key and `f` faces it; a scrub does not move it.
   */
  const headline = useMemo(() => nextEventOf(passes, now), [passes, now]);
  const highlighted = isNoEvent(headline) ? null : headline.pass;
  const baseScene = useSkyScene({ observer, now: shown, starsLayer: true, source: starSource, pass: highlighted });
  // FR-SKY-11: the line under the headline's name line, worded once (`lib/landmarkLine.ts`) in the active language (D-832).
  const landmarkText = useMemo(() => {
    if (!starSource || !highlighted || baseScene.landmark?.passId !== highlighted.id) return null;
    return landmarkLine(
      baseScene.landmark,
      landmarkNames(starSource.names, starSource.catalog.con, locale),
      t.live,
    );
  }, [starSource, highlighted, baseScene.landmark, locale, t]);
  const headlineLine = landmarkText;
  const snapshot = weather.observer === observer && weather.status === 'ready' ? weather.snapshot : null;
  const cloud = cloudVerdict(snapshot, shown);
  // R144 (FR-FSC-2, D-914): the sheet's facing picker's open state is the page's, so a turn of the phone keeps it.
  const [pickerOpen, setPickerOpen] = useState(false);
  // FR-LIVE-6: the dimmed set at the shown instant, minus what is already on an arc (D-102), worded here (FR-I18N-2).
  // R77 (FR-WATCH-4, V20-8): the toggle's saved state applies in both states wherever the control stands.
  const hiddenState = useHiddenObjects(observer, shown, liveHidden);
  const hidden = useMemo(
    () => hiddenMarkers(hiddenState, drawnAt(passes, shown), (name, reason) => t.live.hiddenLabel({ name, reason: t.live.hiddenReason[reason] })),
    [hiddenState, passes, shown, t],
  );
  const toggleHidden = useCallback(() => {
    setLiveHidden(!liveHidden);
  }, [liveHidden, setLiveHidden]);
  useHashFollows(observer, shown, playback.realTime, playback.playing);
  // R48 (FR-TRAJ-1, FR-TRAJ-3, D-189): each pass carries the state its arc is drawn in at the shown instant; the
  // legend reads the same value. Memoised on the states, not the instant, so a frame that changes no state remakes nothing.
  const arcs = arcKey(passes, shown);
  const chartPasses = useMemo(() => withArcStates(passes, arcs), [passes, arcs]);
  /*
   * R71 (FR-LEG-7, D-387, D-388): the compact page's legend control and what it says. `n` is the rows
   * `lib/legend.ts` derives from the props the chart is given — the drawn passes, and the FR-LIVE-6 markers
   * where they are shown — and not the Sun and Moon lines (OQ-26). R150 (D-954): the panel is always open at the
   * sheet's end, and R152 took the `liveLegendOpen` pref out of the store with nothing reading it.
   */
  useFactsPrefetch(!compact);
  const pickPass = useCallback(
    (passId: string) => {
      const pass = passes.find((candidate) => candidate.id === passId);
      if (pass) setPicked({ what: { kind: 'pass', noradId: pass.noradId, name: pass.name }, keyboard: fromKeyboard() });
    },
    [passes],
  );
  const pickSky = useCallback((pick: SkyPick) => {
    setPicked({ what: { kind: 'sky', pick }, keyboard: fromKeyboard() });
  }, []);
  const closeFacts = useCallback(() => {
    setPicked(null);
  }, []);
  const factsSubject = useMemo<FactsSubject | null>(() => {
    if (picked === null) return null;
    const { what } = picked;
    return what.kind === 'sky' ? what : { kind: 'satellite', noradId: what.noradId, name: what.name, description: undefined, height: selectOrbitHeight(elements, what.noradId) };
  }, [picked, elements]);
  const factsStars = useMemo<FactsStars | null>(
    () => (starSource ? { names: starSource.names, ra: starSource.catalog.ra, dec: starSource.catalog.dec, mag: starSource.catalog.mag, desig: starSource.catalog.desig, con: starSource.catalog.con } : null),
    [starSource],
  );
  const legendRowsNow = useMemo(() => legendRows({ passes: chartPasses, highlightedPassId: null, now: shown, hidden, colorBy: 'pass' }), [chartPasses, shown, hidden]);
  const legendCount = legendRowsNow.length;
  /*
   * R187 (R186's review): the view `SkyChart` draws is held here, as the stars page holds its own — a pick saves it, a
   * hold the reader did not choose (following turning on, a pinch handoff) is shown and not saved — so the hint, the
   * facing row's slot and the chart read one value, and after following ends the window is what all three say.
   */
  const savedView = useAppStore((s) => s.chartView);
  const setChartView = useAppStore((s) => s.setChartView);
  const [heldView, setHeldView] = useState<ChartView | null>(null);
  const chartView = heldView ?? viewFor('live', mode, savedView);
  const onChartView = useCallback(
    (next: ChartView) => {
      setHeldView(null);
      setChartView(next);
    },
    [setChartView],
  );
  /*
   * R222 (FR-LAND-3, FR-STAR-3 as amended; D-1240): the stars page's `Turn`, `Layers` and `Up from <place>`. The
   * layers are the kept choices, laid over the scene the hook built (the landmark is the scene's whatever they say);
   * `Turn` and `faint` are the globe's, on wide. A name from the list or a tap on a mark holds for
   * `STAR_LABEL_HOLD_S` (FR-STAR-7), as on the stars page.
   */
  const skyLayers = useSkyLayers(chartView);
  const drawnLayers = skyLayers.layers;
  const scene = useMemo<SkyScene>(() => (baseScene.stars === null ? baseScene : { ...baseScene, stars: { ...baseScene.stars, layers: drawnLayers } }), [baseScene, drawnLayers]);
  const globeShown = !compact && !following && chartView === 'globe';
  const turn = useAppStore((s) => s.globeTurn);
  const setTurn = useAppStore((s) => s.setGlobeTurn);
  const [named, setNamed] = useState<{ index: number } | null>(null);
  const onName = useCallback((index: number | null) => {
    setNamed(index === null ? null : { index });
  }, []);
  useEffect(() => {
    if (named === null) return;
    const id = window.setTimeout(() => {
      setNamed(null);
    }, STAR_LABEL_HOLD_S * 1000);
    return () => {
      window.clearTimeout(id);
    };
  }, [named]);
  const namedIndex = named?.index ?? null;
  // R150 (FR-GYRO-10, D-949): the satellites' heading, which names the list at the sheet's end.
  const satellitesId = useId();
  // FR-SHARE-1's live form: the place, and the instant only when this page is showing one (real time is the recipient's own).
  const url = shareUrl(window.location.href, liveLinkHash({ observer: { lat: observer.lat, lon: observer.lon, altM: observer.altM }, t: playback.realTime ? null : shown }));
  // R77 (FR-WATCH-8): the same action and the same link; the name says what the link carries.
  const shareName = scrubbing ? t.live.shareMoment : t.live.share;
  // R77 (FR-WATCH-1 a, D-446): `[ scrub ]` is the pause at now — the instant of the tap, which is the one on screen.
  const scrubHere = useCallback(() => {
    pause();
    scrub(shown);
  }, [pause, scrub, shown]);
  /*
   * R76 (FR-FIRST-3) and R77 (FR-WATCH-2, V20-18): the watching headline is the home page's next-event block,
   * from the same stored run the drawing uses, at real time — the passes of the coming 24 h, so "no pass" says 24.
   */
  // R89 (FR-OFF-8): with no usable elements the page runs on the stored run, whose count is not known here.
  const elementCount = elements.status === 'ready' ? elements.records.length : null;
  const passesPending = !ownPasses || (passesState.status !== 'done' && passesState.status !== 'error');

  // R229 (FR-REV-14): `held` only while paused; a pass playing shows the offset, as the time line does.
  const indicator = has('indicator') ? <StateIndicator held={scrubbing} offset={scrubbing && playback.playing ? t.live.heldOffset(heldOffset(shown, now)) : null} /> : null;
  /*
   * R101 (FR-JUMP-1, FR-JUMP-2; D-624): `[ see this pass ]` dispatches the hold that exists — `stepTo`, the landing
   * `pass ▶|` makes (FR-SPAN-4) — at the rise the headline names. Holding is scrubbing (FR-WATCH-1), so the stripe
   * comes out with its chunk around the instant, the hash takes `t` (D-171) and `[ back to live ]` undoes it.
   * `liveRows.ts` says which row it rides on; it is only ever in the watching inventory, since its rows are.
   */
  const seePass = playback.stepTo;
  const nextEventContext = useMemo(() => ({ hasDarkness: passesState.hasDarkness, elementCount }), [passesState.hasDarkness, elementCount]);
  const liveHours = LIVE_WINDOW_MS / 3_600_000;
  const headlineRef = useRef<HTMLDivElement>(null);
  // The control's cells with its brackets, so one of them is the space before it; re-measured as the passes change.
  const fitsOnPath = useJumpFitsOnPath(!compact && has('next-event'), headlineRef, t.live.seeThisPass.length + 4, passes, placement);
  const jumpAt = scrubbing ? null : jumpPlacement(mode, fitsOnPath);
  /*
   * R213 (FR-STRIP-1, V30-30): the strip. On wide it is the rail's head round the next-event block; the landmark
   * line is the highlighted pass's alone, which a scrub does not move (R127).
   */
  const renderBlock = (pass: Pass | null, at: EpochMs): ReactNode => (
    <div className={styles.headline} ref={headlineRef}>
      <NextEventBlock
        passes={pass === null ? [] : [pass]}
        now={at}
        timeZone={observer.timeZone}
        context={nextEventContext}
        pending={passesPending}
        hours={liveHours}
        liveLink={false}
        line={pass !== null && pass.id === highlighted?.id ? headlineLine : null}
        {...(jumpAt === 'path' ? { onSee: seePass } : {})}
      />
    </div>
  );
  const strip = (
    <ClockedStrip
      passes={passes}
      now={now}
      t={shown}
      realTime={playback.realTime}
      timeZone={observer.timeZone}
      form={compact ? 'row' : 'head'}
      exampleCity={compact && observer.source === 'example' ? observer.label : null}
      placeName={compact && observer.source !== 'example' ? observer.label : null}
      pending={passesPending}
      showFaint={showFaint}
      openPlace={requestPlace}
      onWatch={watchPass}
      onLive={toNow}
      {...(compact ? {} : { renderBlock })}
    />
  );
  // FR-DARK-3: the Sun above 0° at the shown instant, whatever the sky's word is in twilight.
  const daytime = bodies.sun != null && bodies.sun.altDeg > 0 ? <DaytimeLine /> : null;
  // R187 (FR-WIDE-4, D-1100): the wide page's time control is `TimeControl`, shared with the stars page and the pass detail; the step row is this page's own.
  const conditions = has('conditions') ? <LiveSkyRows cloud={cloud} moon={bodies.moon} /> : null;
  const steps = has('steps') ? <StepControls t={shown} span={playback.span} passes={passes} onStep={playback.stepTo} /> : null;
  /*
   * R144 (FR-TONIGHT-3, FR-TONIGHT-4, FR-TONIGHT-7; D-897, D-900, D-901, D-911): the compact page's own rows. Tonight's
   * band is worked out once per tick for the chip and the context line (D-911). Every seek on the track pauses and
   * holds the instant; `tonight` and `next` land where `lib/tonightJump.ts` says (and `tonight` plays, or pauses at
   * an empty night's start); `now` is FR-LIVE-5's action. None of these pass `'page'`: they are the reader's writes.
   */
  const night = useMemo(() => tonightBand(bands, now), [bands, now]);
  const seek = useCallback(
    (at: EpochMs) => {
      pause();
      scrub(at);
    },
    [pause, scrub],
  );
  const onTonight = useCallback(() => {
    const target = tonightTarget(bands, passes, now, shown, span);
    if (target === null) return;
    scrub(target.t);
    if (target.play) play();
    else pause();
  }, [bands, passes, now, shown, span, scrub, play, pause]);
  const withTaps = rows.has('taps');
  // `tonight` has nowhere to land with no night in the bands (none yet, or a polar summer): disabled, as `next` and `now` are.
  const noTonight = useMemo(() => withTaps && tonightTarget(bands, passes, now, now, span) === null, [withTaps, bands, passes, now, span]);
  const nextAt = useMemo(() => (withTaps ? nextTarget(passes, shown) : null), [withTaps, passes, shown]);
  const onNext = useCallback(() => {
    if (nextAt === null) return;
    scrub(nextAt);
  }, [nextAt, scrub]);
  const shownTimeProps = { t: shown, realTime: playback.realTime, now, timeZone: observer.timeZone };
  const context = has('context') ? (
    <div data-testid="live-context" {...(compact ? { 'data-rhythm': 'group' } : {})}>
      <ContextLine parts={contextLine({ passes, t: shown, span, night, sky: bodies.sky, cloud: cloud.state })} timeZone={observer.timeZone} />
      {/* R232 (FR-DARK-3 as amended, D-1325): on compact the daytime line is the overlay's, in the sky's box, not the sheet's. */}
      {!compact && daytime}
    </div>
  ) : null;
  const track = has('track') ? (
    <div className={styles.trackRow} data-testid="live-track" data-rhythm="row">
      <ClockedTrack span={span} bands={bands} passes={passes} t={shown} onSeek={seek} leadMs={TONIGHT_LEAD_MS} timeZone={observer.timeZone} shownTime={shownTimeProps} />
    </div>
  ) : null;
  const taps = has('taps') ? (
    <div className={styles.tapsRow} data-rhythm="row">
      <TimeTaps playing={playback.playing} onPlay={play} onPause={pause} onTonight={onTonight} tonightDisabled={noTonight} onNext={onNext} nextDisabled={nextAt === null} onNow={toNow} nowDisabled={playback.realTime} />
    </div>
  ) : null;
  /*
   * R78 (FR-WATCH-5, FR-WATCH-6): on wide the rail's head is the indicator with the clock, then R213's strip, whose
   * last button is `● back to live` while scrubbing, so the way out of the state stands in one place. FR-STRIP-6:
   * the clock's line ends with `● live`; held, the time line is `TimeReadout`'s, which ends with the offset. The compact page has no such head: its time and chip are `SkyHead`'s and its `now` is
   * `TimeTaps`'s, in the sheet (FR-FULL-2, FR-FULL-4).
   */
  const indicatorLine = (
    <div className={styles.indicatorLine}>
      {indicator}
      {has('clock') && (
        <span className={styles.timeLine} data-testid="live-time-line">
          <time className={styles.clock} data-testid="live-clock" dateTime={new Date(shown).toISOString()}>
            {formatClock(shown, observer.timeZone, locale)}
          </time>{' '}
          <span className={styles.liveMark} data-testid="live-mark">
            {`● ${t.live.state.live}`}
          </span>
        </span>
      )}
    </div>
  );
  /*
   * R216 (FR-NOW-1, D-1239): the rail's groups. `[ scrub the night ]` and `[ see this pass ]` are buttons in `Time`
   * (`actions`, empty while scrubbing and hidden by its stylesheet then); `[ Share ]` is at `View`'s right; `[x] stars`
   * and `Hidden objects` are `Layers`.
   */
  const actions = has('actions') ? (
    <div className={styles.actions} data-testid="live-actions">
      {has('scrub') && <ScrubButton onScrub={scrubHere} />}
      {has('next-event') && jumpAt === 'actions' && <JumpControl passes={passes} context={nextEventContext} hours={liveHours} onSee={seePass} />}
    </div>
  ) : null;
  // R85 (FR-COMP-7, D-549): bracketed on compact, as every other action.
  const share = (
    <div className={styles.viewEnd} data-testid="live-share">
      <ShareButton url={url} title={t.live.shareTitle} text={t.live.shareText(observer.label)} label={compact ? t.live.shareShort : shareName} ariaLabel={shareName} />
    </div>
  );
  // R222 (FR-LAND-3): the stars page's layers, `faint` with the globe, and the page's own `Hidden objects` last.
  const layers = (
    <LayersGroup state={skyLayers} withFaint={globeShown} rhythm={compact}>
      {(compact || has('hidden')) && <HiddenToggle hidden={liveHidden} onToggle={toggleHidden} />}
    </LayersGroup>
  );
  // FR-LAND-3: `Turn` is drawn on wide only, where the globe is, and while it is the view.
  const turnGroup = globeShown ? <TurnGroup turn={turn} onTurn={setTurn} /> : null;
  // FR-LAND-3, FR-GLOBE-12: `Up from <place>` — the count, the planets up and the brightest above the place at the shown instant.
  const upFrom = (
    <div data-testid="live-up-from" {...(compact ? { 'data-rhythm': 'group' } : {})}>
      <Suspense fallback={null}>
        <UpFrom place={observer} instant={shown} layers={drawnLayers} faint={globeShown && skyLayers.faint} named={namedIndex} onName={onName} />
      </Suspense>
    </div>
  );

  /*
   * R148 (FR-FULL-2, FR-FLOW-3 as amended v2.8; D-920, D-934): on compact the head over the sky — the shown time on
   * the 1 s clock — is fixed at the box's top-left by `Live.module.css`, with R89's link notes under it; the page's
   * name and the place are the `h1`, visually hidden. R232 (FR-REV-1, D-1325): the header is the banner again, drawn
   * over the box by `FullPage`, and this head stands in the `main`. Wide keeps R129's top row.
   */
  const top = compact ? (
    <div className={styles.fullTop} data-testid="live-top-area">
      <ClockedHead {...shownTimeProps} />
      <PageNotices kinds={LIVE_NOTES} />
    </div>
  ) : (
    <TopRow place={observer.label} />
  );
  const page = (children: ReactNode): ReactNode => (
    <SecondClock clockRef={clockRef}>
      <Page state="live" wakeLock={wakeLock} placement={placement} shape={shape} top={top} {...(compact ? { form: 'full' as const, title: `${t.header.pages.live} · ${observer.label}` } : {})}>
        {children}
      </Page>
    </SecondClock>
  );
  // FR-FLOW-6: the hint's view is the chart's — the page's held view (above), D-1095's default under it.
  const hintView = chartView;
  const hintShown = useSkyHintShown(hintView);
  const highlightedId = highlighted?.id ?? null;
  const followKey = useMemo(() => (highlightedId === null ? null : (legendKeys(legendRowsNow)[highlightedId] ?? null)), [legendRowsNow, highlightedId]);
  // R148 (FR-FULL-3, D-924) → R157 (FR-PHONE-3, D-964): the hint's line, for where it stands beside the bottom row's controls.
  const hintLine = useSkyHintLine(hintView, followKey);
  const hintBeside = hintLine !== null && hintFitsBeside(hintLine.text, sensor ? [t.sheet.follow, t.sheet.controls] : [t.sheet.controls]);
  /*
   * R232 (FR-DARK-3 as amended, D-987, D-1345): the overlay's refusal line takes the hint's row only; by day the daytime
   * line stays drawn and stands over it, so its row is lifted by the refusal's measured height (one row, or two when
   * the line breaks), read again on a resize.
   */
  const refusalShown = compact && sensor && follow.refused && !sheetOpen;
  const hintAreaRef = useRef<HTMLDivElement>(null);
  const daytimeShown = daytime !== null;
  useLayoutEffect(() => {
    const area = hintAreaRef.current;
    const line = document.querySelector<HTMLElement>('[data-testid="live-follow-refused"]');
    if (!refusalShown || !daytimeShown || area === null || line === null) return;
    const read = (): void => area.style.setProperty('--live-refusal-block', `${line.getBoundingClientRect().height}px`);
    read();
    const watch = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(read);
    watch?.observe(line);
    return () => {
      watch?.disconnect();
      area.style.removeProperty('--live-refusal-block');
    };
  }, [refusalShown, daytimeShown]);
  /*
   * R157 (FR-PHONE-4, D-965): while the finger has the sky — not following — and the sheet is closed, the chart's
   * facing readout stands in the box's top-right corner; with the sheet open it is the facing row's, as before. The
   * chart portals it into one place, so the two places take turns. The polar chart's readout is its convention, not a
   * facing, and stays in the sheet.
   */
  const cornerReadout = compact && !following && !sheetOpen && hintView !== 'polar';
  /*
   * R148 (FR-FULL-4, D-923): the facing row in the sheet — the chart's readout as a button that opens the picker under
   * it, D-904's corner moved into the sheet. The chart portals both parts into the page's slots; the picker's slot is
   * on the page only while the row is open, so the chart places its facing row there on the tap and nowhere before
   * it. A pick — one of the row's options — closes it, read off the DOM, since a portal's events bubble through the
   * chart's tree and not through this row (D-904). On the dome, which has no picker, the readout stands alone.
   */
  /*
   * R157 (FR-PHONE-4, D-965): the head's width, written as `--sky-head-w` on the full layout's root, so the corner
   * readout ends in its ellipsis before it meets the head; by a resize observer and no render, since the head's chip
   * changes with the clock. The observer is held here and let go when the root is: `SkyViewLayout` calls the page's
   * ref from its own and does not hand back a ref callback's cleanup.
   */
  const headObserver = useRef<ResizeObserver | null>(null);
  const headRoom = useCallback((root: HTMLDivElement | null) => {
    headObserver.current?.disconnect();
    headObserver.current = null;
    if (!root || typeof ResizeObserver === 'undefined') return;
    const head = document.querySelector<HTMLElement>('[data-testid="live-head"]');
    if (!head) return;
    const write = (): void => {
      root.style.setProperty('--sky-head-w', `${String(Math.ceil(head.getBoundingClientRect().width))}px`);
    };
    write();
    const observer = new ResizeObserver(write);
    observer.observe(head);
    headObserver.current = observer;
  }, []);
  useEffect(
    () => () => {
      headObserver.current?.disconnect();
      headObserver.current = null;
    },
    [],
  );
  const facingPickerId = useId();
  const facingLabelId = useId();
  const hasPicker = hintView !== 'dome';
  const facingPickerRef = useCallback(
    (element: HTMLDivElement | null) => {
      if (!element) return;
      element.addEventListener('click', (event) => {
        const target = event.target instanceof Element ? event.target : null;
        if (target?.closest(PICK_SELECTOR)) setPickerOpen(false);
      });
    },
    [],
  );
  const facing = (
    <div className={styles.facing} data-testid="live-facing" data-rhythm="group">
      {/*
        R222 (FR-DS-11, D-1229): on a view with a picker a `Disclosure` laid over the readout opens it, named by the
        words; on the dome, the words alone. The words stay outside it: they are the chart's portal, and a click on a
        portal bubbles through the chart's React tree, never the button's.
      */}
      <div className={styles.facingReadout}>
        <div className={[styles.facingWords, hasPicker ? styles.facingWordsOpener : ''].filter(Boolean).join(' ')} id={facingLabelId} {...(hasPicker ? { 'aria-hidden': true } : {})}>
          {!cornerReadout && <SkyViewChartSlot name="readout" />}
        </div>
        {hasPicker && (
          <Disclosure
            open={pickerOpen}
            onToggle={() => {
              setPickerOpen(!pickerOpen);
            }}
            label=""
            className={styles.facingHit}
            // R232 (FR-REV-11, D-1325): named for what it opens; the readout's words are its description.
            aria-label={t.live.facingPicker}
            aria-describedby={facingLabelId}
            data-testid="sky-readout-toggle"
            {...(pickerOpen ? { 'aria-controls': facingPickerId } : {})}
          />
        )}
      </div>
      {hasPicker && pickerOpen && (
        <div className={styles.facingPicker} id={facingPickerId} ref={facingPickerRef} data-testid="live-facing-picker">
          <SkyViewChartSlot name="picker" />
        </div>
      )}
    </div>
  );
  /*
   * R132 (FR-FLOW-4, FR-FLOW-6; D-842, D-846, D-848): the page is `SkyViewLayout`'s slots, at every width and
   * shape — the layout is what knows whether it is the column, the box beside the rail, or the landscape phone.
   *
   * `answer` is the headline block: the indicator line where the page has a rail (wide, the landscape phone),
   * the next-event block (or the held instant, `liveRows.ts`) and, on compact, the time row. The view row is
   * the chart's control with `[x] stars` at its end; the readout and the facing picker are the chart's, placed
   * by the layout; the hint is `SkyHint`, with the highlighted pass's key to follow (FR-SKY-13). On compact the
   * actions row is `action`, the legend panel (behind `[ list (n) ]`), the conditions line and the overview are
   * `list`, and the stripe, the step row and the playback row — scrubbing — are `foot`. On wide the legend and
   * the conditions are `list`, and the rail's `Time` row is `TimeControl` (R187: the overview while watching; while scrubbing the time
   * row with the playback controls, the overview, the stripe and the step row).
   */
  /*
   * R144 (FR-TONIGHT-6, D-902, D-905): on compact the answer is the shown time and the context line; the list slot
   * is the legend panel behind `[ list (n) ]`, with the hidden-objects toggle in its head while it is open (its
   * saved state unchanged, FR-LIVE-6); the timeline slot is the track and the taps; and nothing stands in the foot.
   * Wide and its scrub block are as R77 and R78 left them.
   */
  const answer = (
    <div className={styles.railHead} data-testid="live-rail-head">
      {!compact && indicatorLine}
      {strip}
      {daytime}
    </div>
  );
  // R152 (FR-GYRO-1, D-944): on wide `[ follow the phone ]` is the rail's `View` group's second line. R216 (FR-NOW-1):
  // `[ Share ]` at the views' right; `[x] stars` moved to `Layers`.
  const viewRow = (
    <>
      <SkyViewChartSlot name="control" />
      {share}
      {!compact && sensor && <FollowToggle follow={follow} className={styles.followWide} />}
    </>
  );
  const timeline =
    track !== null || taps !== null ? (
      <div className={styles.timeline} data-testid="live-timeline" {...(compact ? { 'data-rhythm': 'group' } : {})}>
        {track}
        {taps}
      </div>
    ) : null;
  const drawing = (
    <div className={styles.dome} data-testid="live-dome" data-stripe-under={false} ref={domeRef}>
      {/* R61 (D-312) → R132: on wide the box is
          cut inside the drawing slot (`stacked`, `measureBox`); the rail is the layout's, not the frame's. */}
          <SkyChart
            passes={chartPasses}
            observer={observer}
            highlightedPassId={null}
            now={shown}
            sun={bodies.sun}
            moon={bodies.moon}
            hidden={hidden}
            colorBy="pass"
            fill
            initialFacingAzDeg={0}
            {...(compact ? { legendOpen: true } : {})}
            chartHand={chartHand}
            scene={scene}
            facingPassId={highlighted?.id ?? null}
            follow={following}
            onFollowEnd={follow.onFollowEnd}
            page="live"
            view={chartView}
            onViewChange={onChartView}
            onViewHold={setHeldView}
            namedStar={namedIndex}
            onNameStar={onName}
            globeTurn={turn}
            globeFaint={skyLayers.faint}
            onGlobeFaintFailed={skyLayers.onFaintFailed}
            {...(compact ? {} : { onSelectPass: pickPass, onSkyPick: pickSky })}
          />
    </div>
  );
  /*
   * R148 (FR-FULL-1..7; D-919, D-922..D-925): the compact page is the layout's full form — the box is the
   * screen, and over it the overlay (the strip at the foot, the hint until the first gesture) and the sheet slot
   * (`[ controls ]` at the right of the row above the strip, and the sheet it opens). The sheet's rows are FR-FULL-4's, in order: the
   * context line; the track and the taps; the view row; the facing row; `[ Share ]`; and (R150, FR-GYRO-10, D-949)
   * the satellites, open, under their heading with the hidden toggle at its end; R152's `[ follow the phone ]` row
   * stands between the view row and the facing row where the phone has the sensor (FR-GYRO-1, FR-GYRO-10). They
   * stay mounted while the sheet is closed, inert (D-932), so a turn of the phone keeps every state.
   * The hint stands on the button's row where both fit in 36 cells and in the row above it otherwise (D-924).
   */
  if (compact) {
    const overlay = (
      <>
        {/* v2.14.2 (FR-PHONE-17, D-1144): the follow question, the page's one dialog, on a phone with the sensor alone. */}
        <FollowAsk follow={follow} />
        {strip}
        {/* R159 (D-987): while the refusal's line stands it takes the hint's row, so the hint steps aside until the next press. */}
        {/* R232 (FR-DARK-3 as amended, D-1325, D-1345): by day the daytime line stands in the hint's area, above the hint while it shows; while the refusal stands the hint steps aside and the daytime line stands over the refusal's line. */}
        {(daytime !== null || (hintLine !== null && !follow.refused)) && (
          <div
            ref={hintAreaRef}
            className={styles.hintArea}
            data-beside={hintBeside && hintLine !== null && !follow.refused ? 'true' : 'false'}
            data-over-refusal={refusalShown ? 'true' : undefined}            data-testid="live-hint-area"
          >
            {daytime !== null && <DaytimeLine fit />}
            {hintLine !== null && !follow.refused && <SkyHint view={hintView} followKey={followKey} fit />}
          </div>
        )}
      </>
    );
    const sheet = (
      <ControlsSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        beside={followControl}
        className={styles.controls}
        // R216 (FR-NOW-1, D-1239): the wide rail's groups in its order; the strip itself stands over the sky.
        groups={{
          strip: context,
          view: (
            <>
              <div className={styles.viewRow} data-testid="live-view-row" data-rhythm="group">
                {viewRow}
              </div>
              {followToggle !== null && (
                <div className={styles.followRow} data-testid="live-follow" data-rhythm="group">
                  {followToggle}
                </div>
              )}
              {/* R152 (FR-GYRO-5, D-957): while following the facing row is not drawn — its readout is not (nothing describes the
                  sensor's view) and a pick by hand would fight the sensor; it is back, where the phone last pointed, when following ends. */}
              {!following && facing}
            </>
          ),
          time: timeline,
          layers,
          upFrom,
          upNow: (
            <section className={styles.satellites} aria-labelledby={satellitesId} data-testid="live-satellites" data-rhythm="group">
              <div className={styles.satellitesHead} data-testid="live-satellites-head">
                <SectionHeading id={satellitesId}>{t.live.satellites({ count: legendCount })}</SectionHeading>
              </div>
              <SkyViewChartSlot name="list" />
            </section>
          ),
        }}
      />
    );
    return page(
      <SkyViewLayout
        ref={headRoom}
        className={styles.layout}
        data-testid="live-layout"
        fill
        readoutIn="sheet"
        onFirstTouch={follow.firstTouch}
        drawing={drawing}
        overlay={overlay}
        {...(cornerReadout ? { readout: <SkyViewChartSlot name="readout" /> } : {})}
        sheet={sheet}
      />,
    );
  }
  /*
   * R186 (FR-WIDE-1, FR-WIDE-5; D-1098): on wide the page is the desk's one shell, under the app's header and over its
   * footer as the stars page is (the one-row top row and the footer under the fold are gone): the box at the left with
   * its corners, the rail in `SLOT_ORDER` — the head (the indicator line, the next event, the context line), `View`,
   * `Time` (`sky/live/Time.tsx`: the overview, and the scrub block while scrubbing), the page group
   * (`sky/live/Group.tsx`: `Facing` on the window, the actions) and the legend with the conditions line.
   */
  return page(
    <SkyViewLayout
      className={styles.layout}
      data-testid="live-layout"
      fill
      onFirstTouch={follow.firstTouch}
      // R189 (FR-WIDE-9, FR-WIDE-10): the desk keys over this page's view and instant, and the full screen's readout.
      keys={skyKeys(onChartView, playback)}
      clock={{ t: shown, now: playback.realTime ? shown : now, timeZone: observer.timeZone }}
      strip={answer}
      view={<LiveView view={following ? 'window' : chartView}>{viewRow}</LiveView>}
      drawing={drawing}
      hint={hintShown && <SkyHint view={hintView} followKey={followKey} />}
      time={
        <LiveTime actions={actions}>
          <TimeControl playback={playback} passes={passes} bands={bands} now={now} timeZone={observer.timeZone} clouds={snapshot?.hourly} under={steps} />
        </LiveTime>
      }
      turn={turnGroup}
      layers={layers}
      upFrom={upFrom}
      upNow={
        <LiveUpNow
          facts={factsSubject === null ? null : <LazyFacts subject={factsSubject} observer={observer} at={shown} stars={factsStars} onClose={closeFacts} focusOnOpen={picked?.keyboard ?? false} />}
        >
          <SkyViewChartSlot name="list" />
          {conditions}
        </LiveUpNow>
      }
    />,
  );
}
