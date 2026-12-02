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
} from '../core/types';

export { resolveValue } from '../core/types';
export { useToaster } from '../core/use-toaster';
export { useStore as useToasterStore } from '../core/store';

// oxlint-disable-next-line import/no-default-export -- `import toast from 'hono-hot-toast/headless'` is the documented API, as in react-hot-toast
export { toast, toast as default } from '../core/toast';
