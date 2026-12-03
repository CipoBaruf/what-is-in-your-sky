import { useEffect, useId, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { useT } from '../../../i18n/useT';
import type { Observer } from '../../../model';
import { sameLocation } from '../../../state/slices/location';
import { SectionHeading } from '../primitives/SectionHeading';
import { SettingRow } from '../primitives/SettingRow';
import { Stack } from '../primitives/Stack';
import { TextButton } from '../primitives/TextButton';
import { CoordsInput, coordsLabel } from './CoordsInput';
import { Favourites } from './Favourites';
import styles from './LocationInput.module.css';
import { PlacePicker, type PlaceSearchFn } from './PlacePicker';
import { accuracyText, UseMyLocation, type GeolocationEnv } from './UseMyLocation';

/**
 * The location section (PLAN §4): place picker (R9), coordinates and
 * altitude (US-2), the device button (US-3), a line naming the active
 * observer as rounded coordinates (FR-LOC-4 MVP behaviour; for a geocoded
 * one the picker's own "Using the centre of" line already does this), the
 * "clear saved location" action (US-8 AC2) and the city-level precision note
 * (FR-LOC-6). The inputs are pre-filled from the observer present at mount
 * (the restored one) and remounted empty when the saved location is cleared;
 * focus then moves to the place field, since the button it was on is gone.
 * R12: the section is titled by a character-rule heading (FR-X-6).
 * R28: the saved places (FR-OFF-7) close the section — they are how the
 * location is chosen once there are some, so they belong with the inputs that
 * choose it. They read the store themselves rather than arriving as props: the
 * observer is only half of what they need and every operation is the store's
 * (D-139), so a prop for each would be four to pass through this component
 * untouched.
 *
 * R49 (F-29): an observer that arrives from outside these inputs — picking a
 * saved place is the only way there is — reseeds them, exactly as the restored
 * one seeds them at mount. Without that the coordinate field still holds the
 * place before last, and the next keystroke in the altitude field re-emits it
 * (or, on an empty field, emits nothing at all and drops the observer): the
 * fields are what a later edit is relative to, so they have to be what is
 * active. What is *not* a reseed is the observer this component's own inputs
 * emitted coming back through the store, or the same place with the zone the
 * forecast fills in later (D-3) — either would remount the field under the
 * hands of whoever is typing in it.
 */
export const COORDS_INPUT_ID = 'coords';
const PLACE_INPUT_ID = 'place';

export interface LocationInputProps {
  observer: Observer | null;
  onObserver: (observer: Observer | null) => void;
  /** Forgets the saved location and drops the active observer (`clearSavedObserver`). */
  onClear: () => void;
  search: PlaceSearchFn;
  geolocation?: GeolocationEnv;
  /**
   * R52 (FR-COMP-2): whether the clear action rides in the "saved in this
   * browser only" sentence. The wide panel says yes, which is where the
   * approved desktop mockup has it; the settings page says no and renders
   * `ClearSavedLocation` itself, last on the page, after the saved places and
   * the install offer. The sentence stays either way — it is a statement about
   * the location, not a label for the button.
   */
  showClear?: boolean;
  /** R75 (FR-SET-1): whether the "saved in this browser only" sentence is here. The settings page says it at its foot instead. */
  showSavedHere?: boolean;
  /** R75 (FR-SET-1): whether the saved places close this section. The settings page makes them a block of their own. */
  showFavourites?: boolean;
  /**
   * R76 (FR-FIRST-2): `group` is the place dialog's group (and the live page's fallback card), named by the
   * page's heading (`labelledBy`) and closed by the clear action and the saved places; `panel`, the default,
   * is the settings page's section under its own `Location` heading. R231 (FR-OPEN-5 as amended, V301-21):
   * both draw the one form below — the variant decides only what stands round it.
   */
  variant?: 'panel' | 'group';
  /**
   * R231 (V301-21): no longer read. The group had a boxed (phone) and a plain (wide) look; the one form has
   * neither. Kept so the live page's `PlaceGroup`, another lane's file, still compiles; it goes with that file's next task.
   */
  look?: 'boxed' | 'plain';
  /** The id of the heading that names the group (`variant: 'group'`). */
  labelledBy?: string;
  /** R84 (FR-FIRST-2 as amended v2.1, D-548): drawn under the coordinate fields, at the column's edge — the dialog's `[ continue ]`. */
  afterCoords?: ReactNode;
}

export function LocationInput({ observer, onObserver, onClear, search, geolocation, showClear = true, showSavedHere = true, showFavourites = true, variant = 'panel', labelledBy, afterCoords }: LocationInputProps) {
  const t = useT();
  // The observer the inputs were seeded from; a new key remounts them. `focus`
  // is set only by the clear, the one reseed that moves the reader's focus.
  const [seed, setSeed] = useState(() => ({ key: 0, observer, focus: false }));
  // The observer the inputs are already showing: whatever they last emitted, or
  // what they were last seeded from. Anything else is a change from outside.
  const shown = useRef(observer);
  const headingId = useId();
  const coordsRegionId = useId();
  // R75 (FR-SET-1) → R231: the coordinates disclosure is open at first when the observer came from coordinates, since
  // those fields are then what the reader set. Its fields stay mounted while it is closed, so what was typed survives.
  const [coordsOpen, setCoordsOpen] = useState(() => observer?.source === 'coords');

  const emit = (next: Observer | null): void => {
    shown.current = next;
    onObserver(next);
  };

  const clear = (): void => {
    shown.current = null;
    onClear();
    setSeed((s) => ({ key: s.key + 1, observer: null, focus: true }));
  };

  // F-29: a saved place picked below reseeds the fields above. "Same place" is
  // the effects' own test — everything but the zone (D-3) — so the store and
  // the form cannot disagree about what counts as a change.
  useEffect(() => {
    if (sameLocation(observer, shown.current)) return;
    shown.current = observer;
    // R52: a clear is the one reseed that moves focus, wherever it came from —
    // the sentence's own button, or the settings page's `ClearSavedLocation`,
    // which is removed by the very change it makes. The place field is where
    // the reader has to go next either way.
    setSeed((s) => ({ key: s.key + 1, observer, focus: observer === null }));
  }, [observer]);

  // After a clear the inputs are remounted, so the focus goes to the new place
  // field once it exists. Picking a place moves nothing: the reader is looking
  // at the list they picked from.
  useEffect(() => {
    if (seed.focus) document.getElementById(PLACE_INPUT_ID)?.focus();
  }, [seed]);

  const accuracy = observer?.source === 'device' ? accuracyText(observer.accuracyM, t) : null;
  const coords = <CoordsInput key={`coords-${String(seed.key)}`} id={COORDS_INPUT_ID} onObserver={emit} look="plain" {...(seed.observer?.source === 'coords' ? { initial: { lat: seed.observer.lat, lon: seed.observer.lon, altM: seed.observer.altM } } : {})} />;
  const device = <UseMyLocation onObserver={emit} primary className={styles.device} {...(geolocation ? { env: geolocation } : {})} />;
  const place = <PlacePicker key={`place-${String(seed.key)}`} search={search} onObserver={emit} observer={observer} coordsInputId={COORDS_INPUT_ID} inputId={PLACE_INPUT_ID} look="row" {...(seed.observer?.source === 'geocode' ? { initialText: seed.observer.label } : {})} />;
  const favourites = showFavourites && <Favourites />;
  const clearShown = observer !== null && showClear;

  /** The picker's "enter coordinates instead" link: open the fields first, so its own handler finds one to focus. */
  const openCoordsForLink = (event: MouseEvent<HTMLElement>): void => {
    if (coordsOpen || !(event.target instanceof Element)) return;
    if (event.target.closest(`a[href="#${COORDS_INPUT_ID}"]`)) {
      flushSync(() => {
        setCoordsOpen(true);
      });
    }
  };

  // R231 (FR-OPEN-5, FR-LAND-4 as amended, V301-21): the one place form, in the dialog and on the settings page alike —
  // the place input in a `SettingRow`, a row of the primary `Use my location` and the coordinates disclosure, the fields
  // it opens in place with `continue` at the column's edge, the note under them. Its rows are `--gap-row` apart (FR-DS-12).
  const form = (
    <Stack gap="row" className={styles.form} data-testid="location-form" onClickCapture={openCoordsForLink}>
      <SettingRow label={<span aria-hidden="true">{t.location.placeRow}</span>} className={styles.placeRow}>
        {place}
      </SettingRow>
      <div className={styles.actions} data-testid="location-actions">
        {device}
        <TextButton
          label={t.settings.coordinates}
          aria-expanded={coordsOpen}
          aria-controls={coordsRegionId}
          className={styles.disclosure}
          data-testid="coords-disclosure"
          onClick={() => {
            setCoordsOpen((open) => !open);
          }}
        />
      </div>
      <div id={coordsRegionId} hidden={!coordsOpen} className={styles.coords} data-testid="location-coords">
        {coords}
        {afterCoords}
      </div>
      <p className={styles.note}>{t.location.precisionNote}</p>
    </Stack>
  );

  if (variant === 'group') {
    return (
      // R218 (FR-DS-12): the dialog is one group, its rows `Stack`'s `row` apart: the form, the clear action, the saved places.
      <Stack as="section" gap="row" {...(labelledBy ? { 'aria-labelledby': labelledBy } : { 'aria-label': t.location.heading })} className={styles.group} data-testid="location-group">
        {form}
        {/* D-1150: the foot holds only the clear action, and is gone without it. */}
        {clearShown && (
          <p className={styles.foot} data-testid="location-foot">
            <TextButton inline label={t.location.clearSaved} onClick={clear} data-testid="clear-saved-location" />
          </p>
        )}
        {favourites}
      </Stack>
    );
  }

  return (
    <section aria-labelledby={headingId} className={styles.section}>
      <SectionHeading id={headingId}>{t.location.heading}</SectionHeading>
      {form}
      {observer && observer.source !== 'geocode' && (
        <p className={styles.active} data-testid="active-location">
          {t.location.active({
            coords: coordsLabel(observer.lat, observer.lon),
            fromDevice: observer.source === 'device',
            altitude: observer.altM === 0 ? null : String(Math.round(observer.altM)),
            accuracy,
          })}
        </p>
      )}
      {observer && (showSavedHere || showClear) && (
        <p className={styles.saved}>
          {showSavedHere && t.location.savedHere}
          {showClear && (
            <>
              {' '}
              <TextButton inline label={t.location.clearSaved} onClick={clear} data-testid="clear-saved-location" />
            </>
          )}
        </p>
      )}
      {/* R28 (FR-OFF-7, US-17): the saved places, below the inputs and the notes about them. */}
      {favourites}
    </section>
  );
}
