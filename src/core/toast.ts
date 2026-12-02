import {
  ActionType,
  createDispatch,
  dispatchAll,
  getToasterIdFromToastId,
} from './store';
import type { Action } from './store';
import { resolveValue } from './types';
import type {
  DefaultToastOptions,
  Renderable,
  Toast,
  ToastOptions,
  ToastType,
  ValueOrFunction,
} from './types';
import { genId } from './utils';

type Message = ValueOrFunction<Renderable, Toast>;

type ToastHandler = (message: Message, options?: ToastOptions) => string;

const createToast = (
  message: Message,
  type: ToastType = 'blank',
  opts?: ToastOptions
): Toast => ({
  createdAt: Date.now(),
  visible: true,
  dismissed: false,
  type,
  ariaProps: {
    role: 'status',
    'aria-live': 'polite',
  },
  message,
  pauseDuration: 0,
  ...opts,
  // An empty id counts as no id, as in react-hot-toast
  id: opts?.id === undefined || opts.id === '' ? genId() : opts.id,
});

const createHandler =
  (type?: ToastType): ToastHandler =>
  (message, options) => {
    const toast = createToast(message, type, options);

    const dispatch = createDispatch(
      toast.toasterId ?? getToasterIdFromToastId(toast.id)
    );

    dispatch({ type: ActionType.UPSERT_TOAST, toast });
    return toast.id;
  };

const dispatchTo = (action: Action, toasterId?: string) => {
  if (toasterId === undefined) {
    dispatchAll(action);
  } else {
    createDispatch(toasterId)(action);
  }
};

/**
 * Dismisses the toast with the given id. If no id is given, dismisses all toasts.
 * The toast will transition out and then be removed from the DOM.
 * Applies to all toasters, except when a `toasterId` is given.
 */
const dismiss = (toastId?: string, toasterId?: string) => {
  dispatchTo({ type: ActionType.DISMISS_TOAST, toastId }, toasterId);
};

/**
 * Removes the toast with the given id.
 * The toast will be removed from the DOM without any transition.
 */
const remove = (toastId?: string, toasterId?: string) => {
  dispatchTo({ type: ActionType.REMOVE_TOAST, toastId }, toasterId);
};

const showSuccess = createHandler('success');
const showError = createHandler('error');
const showLoading = createHandler('loading');

/**
 * A message that renders nothing means "no toast for this outcome":
 * the loading toast is dismissed instead.
 */
const rendersNothing = (message: Renderable) =>
  message === null ||
  message === undefined ||
  message === '' ||
  message === false ||
  message === 0;

/**
 * Create a loading toast that will automatically updates with the promise.
 */
const promise = <T>(
  promiseOrFactory: Promise<T> | (() => Promise<T>),
  msgs: {
    loading: Renderable;
    success?: ValueOrFunction<Renderable, T>;
    // oxlint-disable-next-line typescript/no-explicit-any -- a rejection reason has no type; `any` lets callers annotate it (`(e: Error) => ...`) as react-hot-toast does
    error?: ValueOrFunction<Renderable, any>;
  },
  opts?: DefaultToastOptions
) => {
  const id = showLoading(msgs.loading, { ...opts, ...opts?.loading });

  const pending =
    typeof promiseOrFactory === 'function'
      ? promiseOrFactory()
      : promiseOrFactory;

  pending
    .then((value) => {
      const message =
        msgs.success === undefined
          ? undefined
          : resolveValue(msgs.success, value);

      if (rendersNothing(message)) {
        dismiss(id);
      } else {
        showSuccess(message, { id, ...opts, ...opts?.success });
      }
      return value;
    })
    .catch((error: unknown) => {
      const message =
        msgs.error === undefined ? undefined : resolveValue(msgs.error, error);

      if (rendersNothing(message)) {
        dismiss(id);
      } else {
        showError(message, { id, ...opts, ...opts?.error });
      }
    });

  return pending;
};

export const toast = Object.assign(
  (message: Message, opts?: ToastOptions) =>
    createHandler('blank')(message, opts),
  {
    error: showError,
    success: showSuccess,
    loading: showLoading,
    custom: createHandler('custom'),
    dismiss,
    /**
     * Dismisses all toasts.
     */
    dismissAll: (toasterId?: string) => {
      dismiss(undefined, toasterId);
    },
    remove,
    /**
     * Removes all toasts.
     */
    removeAll: (toasterId?: string) => {
      remove(undefined, toasterId);
    },
    promise,
  }
);
