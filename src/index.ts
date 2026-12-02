export type {
  DefaultToastOptions,
  IconTheme,
  Renderable,
  Toast,
  ToasterProps,
  ToastOptions,
  ToastPosition,
  ToastType,
  ValueFunction,
  ValueOrFunction,
} from './core/types';

export { resolveValue } from './core/types';
export { useToaster } from './core/use-toaster';
export { useStore as useToasterStore } from './core/store';

export { ToastBar } from './components/toast-bar';
export { ToastIcon } from './components/toast-icon';
export { Toaster } from './components/toaster';
export { CheckmarkIcon } from './components/checkmark';
export { ErrorIcon } from './components/error';
export { LoaderIcon } from './components/loader';

// oxlint-disable-next-line import/no-default-export -- `import toast from 'hono-hot-toast'` is the documented API, as in react-hot-toast
export { toast, toast as default } from './core/toast';
