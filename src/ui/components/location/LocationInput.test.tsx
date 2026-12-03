/**
 * TASKS R10 container tests: the active observer as rounded coordinates
 * (accuracy 2 000 m shown, 300 m hidden), the clear action, the precision
 * note, pre-filling from a restored observer, Tab order and `jest-axe`.
 */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'jest-axe';
import { describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '../../../i18n/useT';
import type { Observer } from '../../../model';
import { LocationInput } from './LocationInput';
import type { PlaceSearchFn } from './PlacePicker';
import type { GeolocationEnv } from './UseMyLocation';

const search = vi.fn<PlaceSearchFn>().mockResolvedValue([]);
const geo: GeolocationEnv = { geolocation: { getCurrentPosition: vi.fn(), watchPosition: vi.fn(), clearWatch: vi.fn() } as unknown as Geolocation, secure: true };

const coords: Observer = { lat: -38.93, lon: -67.99, altM: 270, label: '−38.93, −67.99', source: 'coords', timeZone: null };
const device: Observer = { lat: -38.9339, lon: -67.9903, altM: 0, label: '−38.93, −67.99', source: 'device', timeZone: null, accuracyM: 2000 };
const geocoded: Observer = { lat: -38.93392, lon: -67.99032, altM: 267, label: 'Cipolletti, Rio Negro, Argentina', source: 'geocode', timeZone: 'America/Argentina/Salta' };

function setup(observer: Observer | null, over: Partial<{ geolocation: GeolocationEnv }> = { geolocation: geo }) {
  const onObserver = vi.fn();
  const onClear = vi.fn();
  const view = render(<LocationInput observer={observer} onObserver={onObserver} onClear={onClear} search={search} {...over} />);
  return { onObserver, onClear, ...view };
}

describe('<LocationInput>', () => {
  it('without an observer: inputs, the device button and the precision note; no active line, no clear action', () => {
    setup(null);
    expect(screen.getByRole('region', { name: 'Location' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Place name' })).toHaveValue('');
    expect(screen.getByLabelText('Coordinates · e.g. -38.93, -67.99')).toHaveValue('');
    expect(screen.getByLabelText('Altitude (m)')).toHaveValue('');
    expect(screen.getByRole('button', { name: 'Use my location' })).toBeInTheDocument();
    expect(screen.getByText(/Precision is city-level/)).toBeInTheDocument();
    expect(screen.queryByTestId('active-location')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Clear saved location' })).toBeNull();
  });

  it('shows a coordinates observer as rounded coordinates with its altitude, and the clear action', () => {
    setup(coords);
    expect(screen.getByTestId('active-location')).toHaveTextContent('Using −38.93, −67.99 at 270 m.');
    expect(screen.getByRole('button', { name: 'Clear saved location' })).toBeInTheDocument();
    expect(screen.getByText(/Saved in this browser only/)).toBeInTheDocument();
  });

  it('shows a device observer with the accuracy when worse than 1 km, hidden otherwise (US-3 AC3)', () => {
    const { rerender } = setup(device);
    expect(screen.getByTestId('active-location')).toHaveTextContent('Using −38.93, −67.99 from your device (accurate to about 2 km).');
    rerender(<LocationInput observer={{ ...device, accuracyM: 300 }} onObserver={vi.fn()} onClear={vi.fn()} search={search} geolocation={geo} />);
    expect(screen.getByTestId('active-location')).toHaveTextContent('Using −38.93, −67.99 from your device.');
  });

  it('leaves the coordinates line to the picker for a geocoded observer (US-1 AC4 already shows them)', () => {
    setup(geocoded);
    expect(screen.queryByTestId('active-location')).toBeNull();
    expect(screen.getByTestId('place-confirmation')).toHaveTextContent('Using the centre of Cipolletti, Rio Negro, Argentina (−38.93, −67.99).');
    expect(screen.getByRole('combobox', { name: 'Place name' })).toHaveValue('Cipolletti, Rio Negro, Argentina');
    expect(screen.getByRole('button', { name: 'Clear saved location' })).toBeInTheDocument();
  });

  it('pre-fills the coordinate fields from a restored coords observer without emitting (US-8)', () => {
    const { onObserver } = setup(coords);
    expect(screen.getByLabelText('Coordinates · e.g. -38.93, -67.99')).toHaveValue('-38.93, -67.99');
    expect(screen.getByLabelText('Altitude (m)')).toHaveValue('270');
    expect(screen.getByRole('combobox', { name: 'Place name' })).toHaveValue('');
    expect(onObserver).not.toHaveBeenCalled();
  });

  /**
   * R49 (F-29): `Favourites` picks through the store, so all this component
   * sees is a new observer prop. Before the fix the fields kept whatever was in
   * them, and the next altitude keystroke re-emitted the old place — or, from
   * the empty field of a fresh visit, emitted null and dropped the observer.
   */
  it('reseeds the fields from an observer picked outside them, so a later altitude edit keeps that place (F-29)', async () => {
    const user = userEvent.setup();
    const onObserver = vi.fn();
    const { rerender } = render(<LocationInput observer={null} onObserver={onObserver} onClear={vi.fn()} search={search} geolocation={geo} />);
    expect(screen.getByLabelText('Coordinates · e.g. -38.93, -67.99')).toHaveValue('');

    rerender(<LocationInput observer={coords} onObserver={onObserver} onClear={vi.fn()} search={search} geolocation={geo} />);
    expect(screen.getByLabelText('Coordinates · e.g. -38.93, -67.99')).toHaveValue('-38.93, -67.99');
    expect(screen.getByLabelText('Altitude (m)')).toHaveValue('270');
    // Nothing is emitted for it: the store already has this observer.
    expect(onObserver).not.toHaveBeenCalled();
    // And the focus stays where the reader put it; only the clear moves it.
    expect(screen.getByRole('combobox', { name: 'Place name' })).not.toHaveFocus();

    const altitude = screen.getByLabelText('Altitude (m)');
    await user.clear(altitude);
    await user.type(altitude, '300');
    expect(onObserver).toHaveBeenLastCalledWith(expect.objectContaining({ lat: -38.93, lon: -67.99, altM: 300 }));
  });

  it('does not remount the fields when the same place comes back with its zone filled in (D-3)', async () => {
    const user = userEvent.setup();
    const onObserver = vi.fn();
    const { rerender } = render(<LocationInput observer={null} onObserver={onObserver} onClear={vi.fn()} search={search} geolocation={geo} />);
    const field = screen.getByLabelText('Coordinates · e.g. -38.93, -67.99');
    await user.type(field, '-38.93, -67.99');
    expect(onObserver).toHaveBeenLastCalledWith(expect.objectContaining({ lat: -38.93, lon: -67.99 }));

    rerender(<LocationInput observer={{ ...coords, altM: 0, timeZone: 'America/Argentina/Salta' }} onObserver={onObserver} onClear={vi.fn()} search={search} geolocation={geo} />);
    // The text the reader typed, not the label the store made of it.
    expect(screen.getByLabelText('Coordinates · e.g. -38.93, -67.99')).toHaveValue('-38.93, -67.99');
  });

  it('the clear action calls onClear, empties the fields and moves focus to the place field (US-8 AC2)', async () => {
    const user = userEvent.setup();
    const { onClear, rerender } = setup(coords);
    await user.click(screen.getByRole('button', { name: 'Clear saved location' }));
    expect(onClear).toHaveBeenCalledTimes(1);
    rerender(<LocationInput observer={null} onObserver={vi.fn()} onClear={onClear} search={search} geolocation={geo} />);
    expect(screen.getByLabelText('Coordinates · e.g. -38.93, -67.99')).toHaveValue('');
    expect(screen.getByLabelText('Altitude (m)')).toHaveValue('');
    expect(screen.getByRole('combobox', { name: 'Place name' })).toHaveFocus();
    expect(screen.queryByRole('button', { name: 'Clear saved location' })).toBeNull();
  });

  // R231 (FR-OPEN-5 as amended, V301-21): the place, then the row of the device and the coordinates disclosure, whose fields it opens in place.
  it('every control is reachable by Tab in order and the container has no axe violations', async () => {
    const user = userEvent.setup();
    const { container } = setup(device);
    await user.tab();
    expect(screen.getByRole('combobox', { name: 'Place name' })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Use my location' })).toHaveFocus();
    await user.tab();
    const disclosure = screen.getByTestId('coords-disclosure');
    expect(disclosure).toHaveFocus();
    await user.keyboard('{Enter}');
    await user.tab();
    expect(screen.getByLabelText('Coordinates · e.g. -38.93, -67.99')).toHaveFocus();
    await user.tab();
    expect(screen.getByLabelText('Altitude (m)')).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Clear saved location' })).toHaveFocus();
    expect(await axe(container)).toHaveNoViolations();
  });

  it('has no device button without the API (jsdom) and still passes axe', async () => {
    const { container } = setup(coords, {});
    expect(screen.queryByRole('button', { name: 'Use my location' })).toBeNull();
    expect(await axe(container)).toHaveNoViolations();
  });
});

// D-1150 (FR-MEAS-7, FR-KEEP-4): no privacy line under the place search, in either language, whatever is stored.
describe('the privacy note is gone (FR-MEAS-7)', () => {
  const NOTES = ['Saved in this browser only', 'No account, no tracking', 'Guardada solo en este navegador', 'Sin cuenta, sin rastreo'];

  it.each(['en', 'es'] as const)('FR-MEAS-7: the boxed foot has no privacy line and no [ × ], in %s', (locale) => {
    const { container } = render(
      <I18nProvider locale={locale}>
        <LocationInput observer={null} onObserver={vi.fn()} onClear={vi.fn()} search={search} geolocation={geo} variant="group" look="boxed" />
      </I18nProvider>,
    );
    for (const text of NOTES) expect(container).not.toHaveTextContent(text);
    expect(screen.queryByTestId('privacy-note')).toBeNull();
    expect(screen.queryByTestId('privacy-close')).toBeNull();
    // With nothing to clear the boxed foot is gone, not an empty row.
    expect(screen.queryByTestId('location-foot')).toBeNull();
  });

  it('FR-MEAS-7: with a saved place the boxed foot keeps the clear action alone, with no gap before it', () => {
    render(<LocationInput observer={coords} onObserver={vi.fn()} onClear={vi.fn()} search={search} geolocation={geo} variant="group" look="boxed" />);
    expect(screen.getByTestId('location-foot')).toHaveTextContent(/^Clear saved location$/);
  });
});
