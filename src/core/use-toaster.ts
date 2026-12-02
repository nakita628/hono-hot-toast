import { useCallback, useEffect, useMemo, useRef } from 'hono/jsx';
import { ActionType, createDispatch, useStore } from './store';
import { toast } from './toast';
import type { DefaultToastOptions, Toast, ToastPosition } from './types';

export const REMOVE_DELAY = 1000;

type Timeout = ReturnType<typeof setTimeout>;

/** A toast takes part in stacking once its height has been measured. */
const isMeasured = (t: Toast) => t.height !== undefined && t.height > 0;

export const useToaster = (
  toastOptions?: DefaultToastOptions,
  toasterId = 'default'
) => {
  const { toasts, pausedAt } = useStore(toastOptions, toasterId);
  const removeTimeouts = useRef(new Map<Toast['id'], Timeout>());

  const dispatch = useMemo(() => createDispatch(toasterId), [toasterId]);

  const addToRemoveQueue = useCallback(
    (toastId: string, removeDelay = REMOVE_DELAY) => {
      if (removeTimeouts.current.has(toastId)) {
        return;
      }

      const timeout = setTimeout(() => {
        removeTimeouts.current.delete(toastId);
        dispatch({
          type: ActionType.REMOVE_TOAST,
          toastId,
        });
      }, removeDelay);

      removeTimeouts.current.set(toastId, timeout);
    },
    [dispatch]
  );

  // Auto-dismiss toasts once their duration has passed.
  // The pending timers live in a ref and every run clears them first: hono/jsx
  // runs effects in an animation frame, so a re-render that lands before the
  // previous effect ran (e.g. the height update right after a toast is added)
  // would otherwise leave that effect's timers without a cleanup.
  const dismissTimeouts = useRef(new Set<Timeout>());

  useEffect(() => {
    const pending = dismissTimeouts.current;
    const clearDismissTimeouts = () => {
      for (const timeout of pending) {
        clearTimeout(timeout);
      }
      pending.clear();
    };
    clearDismissTimeouts();

    if (pausedAt === undefined) {
      const now = Date.now();
      for (const t of toasts) {
        if (t.duration !== Infinity) {
          const durationLeft =
            (t.duration ?? 0) + t.pauseDuration - (now - t.createdAt);

          if (durationLeft >= 0) {
            pending.add(
              setTimeout(() => {
                toast.dismiss(t.id, toasterId);
              }, durationLeft)
            );
          } else if (t.visible) {
            toast.dismiss(t.id);
          }
        }
      }
    }

    return clearDismissTimeouts;
  }, [toasts, pausedAt, toasterId]);

  const startPause = useCallback(() => {
    dispatch({
      type: ActionType.START_PAUSE,
      time: Date.now(),
    });
  }, [dispatch]);

  const updateHeight = useCallback(
    (toastId: string, height: number) => {
      dispatch({
        type: ActionType.UPDATE_TOAST,
        toast: { id: toastId, height },
      });
    },
    [dispatch]
  );

  const endPause = useCallback(() => {
    if (pausedAt !== undefined) {
      dispatch({ type: ActionType.END_PAUSE, time: Date.now() });
    }
  }, [pausedAt, dispatch]);

  const calculateOffset = useCallback(
    (
      target: Toast,
      opts?: {
        reverseOrder?: boolean;
        gutter?: number;
        defaultPosition?: ToastPosition;
      }
    ) => {
      const { reverseOrder = false, gutter = 8, defaultPosition } = opts ?? {};
      const position = target.position ?? defaultPosition;

      const relevantToasts = toasts.filter(
        (t) => (t.position ?? defaultPosition) === position && isMeasured(t)
      );
      const toastIndex = relevantToasts.findIndex((t) => t.id === target.id);
      const toastsBefore = relevantToasts.filter(
        (t, i) => i < toastIndex && t.visible
      ).length;

      const visibleToasts = relevantToasts.filter((t) => t.visible);
      const stackedBefore = reverseOrder
        ? visibleToasts.slice(toastsBefore + 1)
        : visibleToasts.slice(0, toastsBefore);

      let offset = 0;
      for (const t of stackedBefore) {
        offset += (t.height ?? 0) + gutter;
      }
      return offset;
    },
    [toasts]
  );

  // Keep track of dismissed toasts and remove them after the delay
  useEffect(() => {
    for (const t of toasts) {
      if (t.dismissed) {
        addToRemoveQueue(t.id, t.removeDelay);
      } else {
        // If toast becomes visible again, remove it from the queue
        const timeout = removeTimeouts.current.get(t.id);
        if (timeout !== undefined) {
          clearTimeout(timeout);
          removeTimeouts.current.delete(t.id);
        }
      }
    }
  }, [toasts, addToRemoveQueue]);

  return {
    toasts,
    handlers: {
      updateHeight,
      startPause,
      endPause,
      calculateOffset,
    },
  };
};
