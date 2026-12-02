import { useEffect, useMemo, useRef, useState } from 'hono/jsx';
import type { DefaultToastOptions, Toast, ToastType } from './types';

export const TOAST_LIMIT = 20;
export const DEFAULT_TOASTER_ID = 'default';

type ToasterSettings = {
  toastLimit: number;
};

export const ActionType = {
  ADD_TOAST: 0,
  UPDATE_TOAST: 1,
  UPSERT_TOAST: 2,
  DISMISS_TOAST: 3,
  REMOVE_TOAST: 4,
  START_PAUSE: 5,
  END_PAUSE: 6,
} as const;

export type Action =
  | {
      type: typeof ActionType.ADD_TOAST;
      toast: Toast;
    }
  | {
      type: typeof ActionType.UPSERT_TOAST;
      toast: Toast;
    }
  | {
      type: typeof ActionType.UPDATE_TOAST;
      toast: Partial<Toast>;
    }
  | {
      type: typeof ActionType.DISMISS_TOAST;
      toastId?: string;
    }
  | {
      type: typeof ActionType.REMOVE_TOAST;
      toastId?: string;
    }
  | {
      type: typeof ActionType.START_PAUSE;
      time: number;
    }
  | {
      type: typeof ActionType.END_PAUSE;
      time: number;
    };

export type ToasterState = {
  toasts: Toast[];
  settings: ToasterSettings;
  pausedAt: number | undefined;
};

export const reducer = (state: ToasterState, action: Action): ToasterState => {
  const { toastLimit } = state.settings;

  switch (action.type) {
    case ActionType.ADD_TOAST:
      return {
        ...state,
        toasts: [action.toast, ...state.toasts].slice(0, toastLimit),
      };

    case ActionType.UPDATE_TOAST:
      return {
        ...state,
        toasts: state.toasts.map((t) =>
          t.id === action.toast.id ? { ...t, ...action.toast } : t
        ),
      };

    case ActionType.UPSERT_TOAST: {
      const { toast } = action;
      return reducer(state, {
        type: state.toasts.some((t) => t.id === toast.id)
          ? ActionType.UPDATE_TOAST
          : ActionType.ADD_TOAST,
        toast,
      });
    }

    case ActionType.DISMISS_TOAST: {
      const { toastId } = action;

      return {
        ...state,
        toasts: state.toasts.map((t) =>
          t.id === toastId || toastId === undefined
            ? {
                ...t,
                dismissed: true,
                visible: false,
              }
            : t
        ),
      };
    }

    case ActionType.REMOVE_TOAST:
      if (action.toastId === undefined) {
        return {
          ...state,
          toasts: [],
        };
      }
      return {
        ...state,
        toasts: state.toasts.filter((t) => t.id !== action.toastId),
      };

    case ActionType.START_PAUSE:
      return {
        ...state,
        pausedAt: action.time,
      };

    case ActionType.END_PAUSE: {
      const diff = action.time - (state.pausedAt ?? 0);

      return {
        ...state,
        pausedAt: undefined,
        toasts: state.toasts.map((t) => ({
          ...t,
          pauseDuration: t.pauseDuration + diff,
        })),
      };
    }

    default:
      // Every action type is handled above; a new one fails to compile here.
      return action satisfies never;
  }
};

type Listener = (state: ToasterState) => void;

const listeners = new Set<readonly [toasterId: string, listener: Listener]>();

const defaultToasterState: ToasterState = {
  toasts: [],
  pausedAt: undefined,
  settings: {
    toastLimit: TOAST_LIMIT,
  },
};

const memoryState = new Map<string, ToasterState>();

export const dispatch = (action: Action, toasterId = DEFAULT_TOASTER_ID) => {
  const next = reducer(
    memoryState.get(toasterId) ?? defaultToasterState,
    action
  );
  memoryState.set(toasterId, next);
  for (const [id, listener] of listeners) {
    if (id === toasterId) {
      listener(next);
    }
  }
};

export const dispatchAll = (action: Action) => {
  for (const toasterId of memoryState.keys()) {
    dispatch(action, toasterId);
  }
};

export const getToasterIdFromToastId = (toastId: string) => {
  for (const [toasterId, state] of memoryState) {
    if (state.toasts.some((t) => t.id === toastId)) {
      return toasterId;
    }
  }
  return undefined;
};

export const createDispatch =
  (toasterId = DEFAULT_TOASTER_ID) =>
  (action: Action) => {
    dispatch(action, toasterId);
  };

export const defaultTimeouts: {
  [key in ToastType]: number;
} = {
  blank: 4000,
  error: 4000,
  success: 2000,
  loading: Infinity,
  custom: 4000,
};

const NO_OPTIONS: DefaultToastOptions = {};

/**
 * The first value that is set and not zero. As in react-hot-toast, a `duration`
 * or `removeDelay` of `0` means "not set" and falls through to the next default.
 */
const firstSet = (...values: (number | undefined)[]) =>
  values.find((value) => value !== undefined && value !== 0);

const mergeToast = (toast: Toast, toastOptions: DefaultToastOptions): Toast => {
  const typeOptions = toastOptions[toast.type];
  return {
    ...toastOptions,
    ...typeOptions,
    ...toast,
    removeDelay: firstSet(
      toast.removeDelay,
      typeOptions?.removeDelay,
      toastOptions.removeDelay
    ),
    duration:
      firstSet(toast.duration, typeOptions?.duration, toastOptions.duration) ??
      defaultTimeouts[toast.type],
    style: {
      ...toastOptions.style,
      ...typeOptions?.style,
      ...toast.style,
    },
  };
};

// Merged toasts are cached per options object and per stored toast. The reducer
// keeps the identity of every toast an action does not touch, so those keep their
// merged object too and a memoized <ToastBar /> can skip them.
const mergedByOptions = new WeakMap<
  DefaultToastOptions,
  WeakMap<Toast, Toast>
>();

const mergeToastCached = (toast: Toast, toastOptions: DefaultToastOptions) => {
  let merged = mergedByOptions.get(toastOptions);
  if (merged === undefined) {
    merged = new WeakMap();
    mergedByOptions.set(toastOptions, merged);
  }
  let result = merged.get(toast);
  if (result === undefined) {
    result = mergeToast(toast, toastOptions);
    merged.set(toast, result);
  }
  return result;
};

export const useStore = (
  toastOptions: DefaultToastOptions = NO_OPTIONS,
  toasterId: string = DEFAULT_TOASTER_ID
): ToasterState => {
  const [state, setState] = useState<ToasterState>(
    () => memoryState.get(toasterId) ?? defaultToasterState
  );
  const initial = useRef(memoryState.get(toasterId));

  useEffect(() => {
    // Catch up with anything dispatched between render and subscription
    const current = memoryState.get(toasterId);
    if (current !== undefined && initial.current !== current) {
      setState(current);
    }
    const entry = [toasterId, setState] as const;
    listeners.add(entry);
    return () => {
      listeners.delete(entry);
    };
  }, [toasterId]);

  const toasts = useMemo(
    () => state.toasts.map((t) => mergeToastCached(t, toastOptions)),
    [state.toasts, toastOptions]
  );

  return useMemo(() => ({ ...state, toasts }), [state, toasts]);
};
