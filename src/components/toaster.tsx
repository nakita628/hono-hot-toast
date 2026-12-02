import { useCallback, useMemo } from 'hono/jsx';
import type { CSSProperties, FC } from 'hono/jsx';
import { resolveValue } from '../core/types';
import type {
  Renderable,
  Toast,
  ToasterProps,
  ToastPosition,
} from '../core/types';
import { useToaster } from '../core/use-toaster';
import { prefersReducedMotion } from '../core/utils';
import { css, ensureStyle, Style } from './style';
import { ToastBar } from './toast-bar';

const getPositionStyle = (
  position: ToastPosition,
  offset: number
): CSSProperties => {
  const top = position.includes('top');
  let justifyContent: string | undefined;
  if (position.includes('center')) {
    justifyContent = 'center';
  } else if (position.includes('right')) {
    justifyContent = 'flex-end';
  }
  return {
    left: 0,
    right: 0,
    display: 'flex',
    position: 'absolute',
    ...(prefersReducedMotion()
      ? {}
      : { transition: `all 230ms cubic-bezier(.21,1.02,.73,1)` }),
    transform: `translateY(${offset * (top ? 1 : -1)}px)`,
    ...(top ? { top: 0 } : { bottom: 0 }),
    ...(justifyContent === undefined ? {} : { justifyContent }),
  };
};

type ToastWrapperProps = {
  id: string;
  className?: string | Promise<string>;
  position: ToastPosition;
  offset: number;
  onHeightUpdate: (id: string, height: number) => void;
  children?: Renderable;
};

const ToastWrapper: FC<ToastWrapperProps> = ({
  id,
  className,
  position,
  offset,
  onHeightUpdate,
  children,
}) => {
  const ref = useCallback(
    (el: HTMLElement | null) => {
      if (el === null) {
        return undefined;
      }
      let lastHeight: number | undefined;
      const updateHeight = () => {
        const { height } = el.getBoundingClientRect();
        if (height !== lastHeight) {
          lastHeight = height;
          onHeightUpdate(id, height);
        }
      };
      updateHeight();
      const observer = new MutationObserver(updateHeight);
      observer.observe(el, {
        subtree: true,
        childList: true,
        characterData: true,
      });
      return () => {
        observer.disconnect();
      };
    },
    [id, onHeightUpdate]
  );

  // Only a toast whose offset changed gets a new style object, so hono/jsx
  // rewrites the inline style of the toasts that actually move.
  const style = useMemo(
    () => getPositionStyle(position, offset),
    [position, offset]
  );

  return (
    <div ref={ref} class={className} style={style}>
      {children}
    </div>
  );
};

const activeClass = css`
  z-index: 9999;
  & > * {
    pointer-events: auto;
  }
`;

const DEFAULT_OFFSET = 16;

const CONTAINER_STYLE: CSSProperties = {
  position: 'fixed',
  zIndex: 9999,
  top: DEFAULT_OFFSET,
  left: DEFAULT_OFFSET,
  right: DEFAULT_OFFSET,
  bottom: DEFAULT_OFFSET,
  pointerEvents: 'none',
};

const isServer = typeof document === 'undefined';

export const Toaster: FC<ToasterProps> = ({
  reverseOrder,
  position = 'top-center',
  toastOptions,
  gutter,
  children,
  toasterId,
  containerStyle,
  containerClassName,
}) => {
  ensureStyle();
  const { toasts, handlers } = useToaster(toastOptions, toasterId);

  const style = useMemo(
    () => ({ ...CONTAINER_STYLE, ...containerStyle }),
    [containerStyle]
  );

  const renderToast = (t: Toast, toastPosition: ToastPosition) => {
    if (t.type === 'custom') {
      return resolveValue(t.message, t);
    }
    if (children !== undefined) {
      return children(t);
    }
    return <ToastBar toast={t} position={toastPosition} />;
  };

  return (
    <div
      data-hht-toaster={toasterId ?? ''}
      style={style}
      class={containerClassName}
      onMouseEnter={handlers.startPause}
      onMouseLeave={handlers.endPause}
    >
      {/* In the browser the <style> element lives in <head> (see ensureStyle) */}
      {isServer && <Style />}
      {toasts.map((t) => {
        const toastPosition = t.position ?? position;
        const offset = handlers.calculateOffset(t, {
          reverseOrder,
          gutter,
          defaultPosition: position,
        });

        return (
          <ToastWrapper
            id={t.id}
            key={t.id}
            onHeightUpdate={handlers.updateHeight}
            className={t.visible ? activeClass : undefined}
            position={toastPosition}
            offset={offset}
          >
            {renderToast(t, toastPosition)}
          </ToastWrapper>
        );
      })}
    </div>
  );
};
