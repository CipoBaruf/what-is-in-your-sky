// @vitest-environment jsdom
/**
 * R159 (FR-PHONE-1, FR-PHONE-2, FR-GYRO-1..3 as amended; US-45 AC1, AC2; PLAN D-962, §9.12): `useFollow` — on at
 * mount where nothing has to be asked; armed with a saved grant where a request exists; off otherwise and without the
 * sensor; a press asks exactly once inside the gesture, follows on a grant and saves it where a request exists;
 * a refusal leaves it off with `refused`, clears the saved grant and never writes one.
 * v2.14.2 (FR-PHONE-17, FR-PHONE-1 and FR-PHONE-2 as amended; D-1143): on compact the page asks first, once a visit.
 */
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PREFS_KEY } from '../../../data/localPrefs';
import { appStore } from '../../../state';
import { northReading, nullReading, undoPhone, withPhone, type PhoneAnswer } from '../../../../tests/support/phone';
import { resetOrientationAccess } from '../guide/skychart/window/orientationAccess';
import { count } from '../../../state/measure';
import { FOLLOW_ASKED_KEY, FOLLOW_DEFAULT, useFollow } from './useFollow';

vi.mock('../../../state/measure', () => ({ count: vi.fn() }));

const flush = async (): Promise<void> => {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
  });
};

const saved = (): unknown => (JSON.parse(localStorage.getItem(PREFS_KEY) ?? '{}') as { followGranted?: unknown }).followGranted;

describe('useFollow (FR-PHONE-1, FR-PHONE-2; D-962)', () => {
  beforeEach(() => {
    resetOrientationAccess();
    localStorage.clear();
    appStore.setState({ followGranted: false });
  });
  afterEach(() => {
    undoPhone();
    resetOrientationAccess();
    localStorage.clear();
    appStore.setState({ followGranted: false });
  });

  it('declares FOLLOW_DEFAULT on, the spec’s constant', () => {
    expect(FOLLOW_DEFAULT).toBe(true);
  });

  it('follows from the first reading with a north where the sensor is and nothing has to be asked (FR-PHONE-1), and asks nothing', () => {
    withPhone();
    const { result } = renderHook(() => useFollow());
    expect(result.current).toMatchObject({ sensor: true, on: false, armed: false, refused: false });
    // D-986: a desk Chromium's reading, every angle null, has no north and starts nothing.
    nullReading();
    expect(result.current.on).toBe(false);
    northReading(90);
    expect(result.current).toMatchObject({ sensor: true, on: true, armed: false, refused: false });
    expect(saved()).toBeUndefined();
  });

  it('a press before the first reading wins: off stays off when the reading comes', () => {
    withPhone();
    const { result } = renderHook(() => useFollow());
    act(() => {
      result.current.turnOff();
    });
    northReading(90);
    expect(result.current.on).toBe(false);
  });

  it('is off and unarmed without the sensor — no constructor, or no touch points — whatever is saved', () => {
    appStore.getState().setFollowGranted(true);
    vi.stubGlobal('DeviceOrientationEvent', undefined);
    Object.defineProperty(navigator, 'maxTouchPoints', { configurable: true, value: 5 });
    expect(renderHook(() => useFollow()).result.current).toMatchObject({ sensor: false, on: false, armed: false });
    withPhone(undefined, 0);
    expect(renderHook(() => useFollow()).result.current).toMatchObject({ sensor: false, on: false, armed: false });
  });

  it('is off and unarmed on a first visit where a request exists, and asks nothing at load (FR-WIN-4)', () => {
    const request = vi.fn<() => Promise<PhoneAnswer>>().mockResolvedValue('granted');
    withPhone(request);
    const { result } = renderHook(() => useFollow());
    expect(result.current).toMatchObject({ sensor: true, on: false, armed: false });
    expect(request).not.toHaveBeenCalled();
  });

  it('is armed, not on, with a saved grant where a request exists, and asks nothing at load (FR-PHONE-2)', () => {
    const request = vi.fn<() => Promise<PhoneAnswer>>().mockResolvedValue('granted');
    withPhone(request);
    appStore.getState().setFollowGranted(true);
    const { result } = renderHook(() => useFollow());
    expect(result.current).toMatchObject({ on: false, armed: true });
    expect(request).not.toHaveBeenCalled();
  });

  it('asks once inside the press, follows on a grant and saves it; the first visit’s grant arms the next visit', async () => {
    const request = vi.fn<() => Promise<PhoneAnswer>>().mockResolvedValue('granted');
    withPhone(request);
    const { result, unmount } = renderHook(() => useFollow());
    act(() => {
      result.current.turnOn();
    });
    // Inside the press, before anything is awaited (D-175).
    expect(request).toHaveBeenCalledTimes(1);
    await flush();
    expect(result.current).toMatchObject({ on: true, armed: false, refused: false });
    expect(appStore.getState().followGranted).toBe(true);
    expect(saved()).toBe(true);
    unmount();
    resetOrientationAccess();
    const next = renderHook(() => useFollow());
    expect(next.result.current).toMatchObject({ on: false, armed: true });
  });

  it('the armed visit’s press asks exactly once and disarms, whatever comes after', async () => {
    const request = vi.fn<() => Promise<PhoneAnswer>>().mockResolvedValue('granted');
    withPhone(request);
    appStore.getState().setFollowGranted(true);
    const { result } = renderHook(() => useFollow());
    act(() => {
      result.current.turnOn();
    });
    expect(result.current.armed).toBe(false);
    await flush();
    expect(result.current.on).toBe(true);
    // A drag takes the sky back; nothing is asked again and the saved grant stands.
    act(() => {
      result.current.onFollowEnd();
    });
    expect(result.current).toMatchObject({ on: false, armed: false });
    expect(request).toHaveBeenCalledTimes(1);
    expect(saved()).toBe(true);
  });

  it('a refusal leaves it off with `refused`, clears the saved grant, and the next press takes the line away', async () => {
    const request = vi.fn<() => Promise<PhoneAnswer>>().mockResolvedValue('denied');
    withPhone(request);
    appStore.getState().setFollowGranted(true);
    const { result } = renderHook(() => useFollow());
    act(() => {
      result.current.turnOn();
    });
    await flush();
    expect(result.current).toMatchObject({ on: false, armed: false, refused: true });
    expect(appStore.getState().followGranted).toBe(false);
    expect(saved()).toBeUndefined();
    expect(request).toHaveBeenCalledTimes(1);
    request.mockResolvedValueOnce('granted');
    act(() => {
      result.current.turnOn();
    });
    expect(result.current.refused).toBe(false);
    await flush();
    expect(result.current.on).toBe(true);
  });

  it('a refusal on a first visit writes nothing; a throwing request is a refusal', async () => {
    withPhone(vi.fn<() => Promise<PhoneAnswer>>().mockRejectedValue(new Error('insecure')));
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    const { result } = renderHook(() => useFollow());
    act(() => {
      result.current.turnOn();
    });
    await flush();
    expect(result.current.refused).toBe(true);
    expect(setItem).not.toHaveBeenCalled();
    expect(localStorage.getItem(PREFS_KEY)).toBeNull();
    setItem.mockRestore();
  });

  it('leaves it off when the grant answers after the reader turned it off or a drag took the sky (the last word stands)', async () => {
    let answer: (value: PhoneAnswer) => void = () => undefined;
    withPhone(() => new Promise<PhoneAnswer>((resolve) => (answer = resolve)));
    const { result } = renderHook(() => useFollow());
    act(() => {
      result.current.turnOn();
    });
    act(() => {
      result.current.onFollowEnd();
    });
    answer('granted');
    await flush();
    expect(result.current.on).toBe(false);
    // The grant is the reader's all the same: saved, and the next press follows.
    expect(saved()).toBe(true);
  });

  it('starts on, asking nothing, where this page session has already been granted and the grant is saved (iOS answers from memory)', async () => {
    const request = vi.fn<() => Promise<PhoneAnswer>>().mockResolvedValue('granted');
    withPhone(request);
    const first = renderHook(() => useFollow());
    act(() => {
      first.result.current.turnOn();
    });
    await flush();
    first.unmount();
    const next = renderHook(() => useFollow());
    expect(next.result.current).toMatchObject({ on: true, armed: false });
    expect(next.result.current.firstTouch).toBeUndefined();
    expect(request).toHaveBeenCalledTimes(1);
  });

  it('hands SkyViewLayout its first touch only while armed', () => {
    withPhone(() => Promise.resolve('granted'));
    appStore.getState().setFollowGranted(true);
    const { result } = renderHook(() => useFollow());
    expect(result.current.firstTouch).toBe(result.current.turnOn);
    act(() => {
      result.current.turnOn();
    });
    expect(result.current.firstTouch).toBeUndefined();
  });

  it('turns off without asking, and a grant where no request exists is saved too (D-1143: an Android allow carries to the next visit)', async () => {
    withPhone();
    const { result } = renderHook(() => useFollow());
    northReading();
    act(() => {
      result.current.turnOff();
    });
    expect(result.current.on).toBe(false);
    act(() => {
      result.current.turnOn();
    });
    await flush();
    expect(result.current.on).toBe(true);
    expect(saved()).toBe(true);
  });
});

describe('useFollow on compact: the question (FR-PHONE-17; D-1143)', () => {
  beforeEach(() => {
    resetOrientationAccess();
    localStorage.clear();
    sessionStorage.clear();
    appStore.setState({ followGranted: false });
  });
  afterEach(() => {
    undoPhone();
    resetOrientationAccess();
    localStorage.clear();
    sessionStorage.clear();
    appStore.setState({ followGranted: false });
  });

  it('FR-PHONE-17 (D-1324): where a request exists nothing is shown at mount; the first tap opens it, and allow asks exactly once inside the press and follows on a grant', async () => {
    const request = vi.fn<() => Promise<PhoneAnswer>>().mockResolvedValue('granted');
    withPhone(request);
    appStore.getState().setFollowGranted(true);
    const { result } = renderHook(() => useFollow(true));
    expect(result.current).toMatchObject({ asking: false, on: false, armed: false });
    expect(request).not.toHaveBeenCalled();
    act(() => {
      result.current.firstTouch?.();
    });
    expect(result.current.asking).toBe(true);
    expect(result.current.firstTouch).toBeUndefined();
    expect(request).not.toHaveBeenCalled();
    act(() => {
      result.current.allow();
    });
    expect(request).toHaveBeenCalledTimes(1);
    expect(result.current.asking).toBe(false);
    await flush();
    expect(result.current.on).toBe(true);
    expect(sessionStorage.getItem(FOLLOW_ASKED_KEY)).toBe('1');
    expect(saved()).toBe(true);
  });

  it('a refusal in the question clears the grant and sets refused', async () => {
    const request = vi.fn<() => Promise<PhoneAnswer>>().mockResolvedValue('denied');
    withPhone(request);
    appStore.getState().setFollowGranted(true);
    const { result } = renderHook(() => useFollow(true));
    act(() => {
      result.current.allow();
    });
    await flush();
    expect(result.current).toMatchObject({ asking: false, on: false, refused: true });
    expect(appStore.getState().followGranted).toBe(false);
  });

  it('not now asks nothing, leaves it off, and the next mount in the visit does not ask', () => {
    const request = vi.fn<() => Promise<PhoneAnswer>>().mockResolvedValue('granted');
    withPhone(request);
    const { result, unmount } = renderHook(() => useFollow(true));
    act(() => {
      result.current.notNow();
    });
    expect(result.current).toMatchObject({ asking: false, on: false, armed: false });
    expect(request).not.toHaveBeenCalled();
    unmount();
    expect(renderHook(() => useFollow(true)).result.current).toMatchObject({ asking: false, on: false, armed: false });
  });

  it('FR-PHONE-17 (D-1324): the first tap opens the question once; a mount after any answer this visit has no first touch', () => {
    withPhone(() => Promise.resolve('granted'));
    const { result, unmount } = renderHook(() => useFollow(true));
    act(() => {
      result.current.firstTouch?.();
    });
    expect(result.current.asking).toBe(true);
    act(() => {
      result.current.notNow();
    });
    expect(result.current).toMatchObject({ asking: false, on: false });
    expect(result.current.firstTouch).toBeUndefined();
    unmount();
    const next = renderHook(() => useFollow(true));
    expect(next.result.current.firstTouch).toBeUndefined();
  });

  it('FR-PHONE-17 (D-1324): a tap after the question was answered on another page of the visit opens nothing', () => {
    withPhone(() => Promise.resolve('granted'));
    const { result } = renderHook(() => useFollow(true));
    sessionStorage.setItem(FOLLOW_ASKED_KEY, '1');
    act(() => {
      result.current.firstTouch?.();
    });
    expect(result.current.asking).toBe(false);
  });

  it('FR-PHONE-17 (D-1324): follow’s press asks the system once and shows no question, and the visit is answered', async () => {
    const request = vi.fn<() => Promise<PhoneAnswer>>().mockResolvedValue('granted');
    withPhone(request);
    const { result, unmount } = renderHook(() => useFollow(true));
    act(() => {
      result.current.turnOn();
    });
    expect(request).toHaveBeenCalledTimes(1);
    expect(result.current.asking).toBe(false);
    expect(result.current.firstTouch).toBeUndefined();
    expect(sessionStorage.getItem(FOLLOW_ASKED_KEY)).toBe('1');
    await flush();
    expect(result.current).toMatchObject({ on: true, asking: false });
    unmount();
    resetOrientationAccess();
    expect(renderHook(() => useFollow(true)).result.current).toMatchObject({ asking: false, firstTouch: undefined });
  });

  it('FR-PHONE-17 (D-1324): where none exists the first reading with a north shows nothing; the first tap does', () => {
    withPhone();
    const { result } = renderHook(() => useFollow(true));
    nullReading();
    northReading(90);
    expect(result.current).toMatchObject({ asking: false, on: false });
    act(() => {
      result.current.firstTouch?.();
    });
    expect(result.current).toMatchObject({ asking: true, on: false });
  });

  it('where none exists allow follows at once; with the allow saved the next visit follows from the first reading, unasked', async () => {
    withPhone();
    const { result, unmount } = renderHook(() => useFollow(true));
    northReading(90);
    act(() => {
      result.current.firstTouch?.();
    });
    act(() => {
      result.current.allow();
    });
    await flush();
    expect(result.current).toMatchObject({ asking: false, on: true });
    expect(saved()).toBe(true);
    unmount();
    sessionStorage.clear();
    const next = renderHook(() => useFollow(true));
    expect(next.result.current.firstTouch).toBeUndefined();
    northReading(90);
    expect(next.result.current).toMatchObject({ asking: false, on: true });
  });

  it('a storage that throws reads as unasked', () => {
    const getItem = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    withPhone(() => Promise.resolve('granted'));
    const { result } = renderHook(() => useFollow(true));
    act(() => {
      result.current.firstTouch?.();
    });
    expect(result.current.asking).toBe(true);
    getItem.mockRestore();
  });

  it('is not shown on wide, and stops showing when the page crosses to wide', () => {
    withPhone(() => Promise.resolve('granted'));
    const wide = renderHook(() => useFollow(false)).result.current;
    expect(wide).toMatchObject({ asking: false, firstTouch: undefined });
    const { result, rerender } = renderHook(({ compact }) => useFollow(compact), { initialProps: { compact: true } });
    act(() => {
      result.current.firstTouch?.();
    });
    expect(result.current.asking).toBe(true);
    rerender({ compact: false });
    expect(result.current.asking).toBe(false);
  });
});

describe('useFollow counts the question’s answer (FR-MEAS-2: follow_answer)', () => {
  beforeEach(() => {
    resetOrientationAccess();
    localStorage.clear();
    sessionStorage.clear();
    appStore.setState({ followGranted: false });
    vi.mocked(count).mockClear();
  });
  afterEach(() => {
    undoPhone();
    resetOrientationAccess();
    localStorage.clear();
    sessionStorage.clear();
    appStore.setState({ followGranted: false });
  });

  it.each([
    ['granted', 'allow'],
    ['denied', 'refused'],
  ] as const)('allow answered %s by the phone is counted as %s once the answer is in, not at the press', async (answer, detail) => {
    withPhone(vi.fn<() => Promise<PhoneAnswer>>().mockResolvedValue(answer));
    const { result } = renderHook(() => useFollow(true));
    act(() => {
      result.current.firstTouch?.();
    });
    expect(result.current.asking).toBe(true);
    act(() => {
      result.current.allow();
    });
    expect(count).not.toHaveBeenCalled();
    await flush();
    expect(count).toHaveBeenCalledExactlyOnceWith('follow_answer', detail);
  });

  it('not now is counted as not_now at the press', () => {
    withPhone(vi.fn<() => Promise<PhoneAnswer>>().mockResolvedValue('granted'));
    const { result } = renderHook(() => useFollow(true));
    expect(count).not.toHaveBeenCalled();
    act(() => {
      result.current.notNow();
    });
    expect(count).toHaveBeenCalledExactlyOnceWith('follow_answer', 'not_now');
  });

  it('a press of the toggle outside the question counts nothing, granted or refused', async () => {
    withPhone(vi.fn<() => Promise<PhoneAnswer>>().mockResolvedValue('denied'));
    const { result } = renderHook(() => useFollow());
    act(() => {
      result.current.turnOn();
    });
    await flush();
    expect(result.current.refused).toBe(true);
    expect(count).not.toHaveBeenCalled();
  });
});
