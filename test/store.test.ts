import { describe, expect, it } from 'vite-plus/test';
import { ActionType, reducer } from '../src/core/store';
import type { ToasterState } from '../src/core/store';
import type { Toast } from '../src/core/types';

const makeToast = (id: string, overrides: Partial<Toast> = {}): Toast => ({
  id,
  type: 'blank',
  message: `toast ${id}`,
  createdAt: 0,
  visible: true,
  dismissed: false,
  pauseDuration: 0,
  ariaProps: { role: 'status', 'aria-live': 'polite' },
  ...overrides,
});

const emptyState = (toastLimit = 20): ToasterState => ({
  toasts: [],
  pausedAt: undefined,
  settings: { toastLimit },
});

describe('reducer', () => {
  it('adds new toasts to the front', () => {
    let state = reducer(emptyState(), {
      type: ActionType.ADD_TOAST,
      toast: makeToast('1'),
    });
    state = reducer(state, {
      type: ActionType.ADD_TOAST,
      toast: makeToast('2'),
    });
    expect(state.toasts.map((t) => t.id)).toStrictEqual(['2', '1']);
  });

  it('respects the toast limit', () => {
    let state = emptyState(2);
    for (const id of ['1', '2', '3']) {
      state = reducer(state, {
        type: ActionType.ADD_TOAST,
        toast: makeToast(id),
      });
    }
    expect(state.toasts.map((t) => t.id)).toStrictEqual(['3', '2']);
  });

  it('upserts: updates an existing toast, adds an unknown one', () => {
    let state = reducer(emptyState(), {
      type: ActionType.UPSERT_TOAST,
      toast: makeToast('1'),
    });
    state = reducer(state, {
      type: ActionType.UPSERT_TOAST,
      toast: makeToast('1', { type: 'success', message: 'done' }),
    });
    expect(state.toasts).toHaveLength(1);
    expect(state.toasts[0]).toMatchObject({ type: 'success', message: 'done' });
  });

  it('dismisses one toast, or all without an id', () => {
    const state: ToasterState = {
      ...emptyState(),
      toasts: [makeToast('1'), makeToast('2')],
    };
    const one = reducer(state, {
      type: ActionType.DISMISS_TOAST,
      toastId: '1',
    });
    expect(one.toasts.map((t) => t.visible)).toStrictEqual([false, true]);
    expect(one.toasts[0].dismissed).toBe(true);

    const all = reducer(state, { type: ActionType.DISMISS_TOAST });
    expect(all.toasts.every((t) => t.dismissed && !t.visible)).toBe(true);
  });

  it('removes one toast, or all without an id', () => {
    const state: ToasterState = {
      ...emptyState(),
      toasts: [makeToast('1'), makeToast('2')],
    };
    expect(
      reducer(state, {
        type: ActionType.REMOVE_TOAST,
        toastId: '1',
      }).toasts.map((t) => t.id)
    ).toStrictEqual(['2']);
    expect(
      reducer(state, { type: ActionType.REMOVE_TOAST }).toasts
    ).toStrictEqual([]);
  });

  it('adds the paused time to every toast when the pause ends', () => {
    let state: ToasterState = { ...emptyState(), toasts: [makeToast('1')] };
    state = reducer(state, { type: ActionType.START_PAUSE, time: 1000 });
    expect(state.pausedAt).toBe(1000);
    state = reducer(state, { type: ActionType.END_PAUSE, time: 1500 });
    expect(state.pausedAt).toBeUndefined();
    expect(state.toasts[0].pauseDuration).toBe(500);
  });
});
