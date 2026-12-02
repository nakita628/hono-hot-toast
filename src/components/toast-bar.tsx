import { memo, useMemo } from 'hono/jsx';
import type { CSSProperties, FC } from 'hono/jsx';
import { resolveValue } from '../core/types';
import type { Renderable, Toast, ToastPosition } from '../core/types';
import { prefersReducedMotion } from '../core/utils';
import { css, cx, keyframes } from './style';
import { ToastIcon } from './toast-icon';

const enterFromTop = keyframes`
0% {transform: translate3d(0,-200%,0) scale(.6); opacity:.5;}
100% {transform: translate3d(0,0,0) scale(1); opacity:1;}
`;
const enterFromBottom = keyframes`
0% {transform: translate3d(0,200%,0) scale(.6); opacity:.5;}
100% {transform: translate3d(0,0,0) scale(1); opacity:1;}
`;
const exitToTop = keyframes`
0% {transform: translate3d(0,0,-1px) scale(1); opacity:1;}
100% {transform: translate3d(0,-150%,-1px) scale(.6); opacity:0;}
`;
const exitToBottom = keyframes`
0% {transform: translate3d(0,0,-1px) scale(1); opacity:1;}
100% {transform: translate3d(0,150%,-1px) scale(.6); opacity:0;}
`;
const fadeIn = keyframes`0%{opacity:0;} 100%{opacity:1;}`;
const fadeOut = keyframes`0%{opacity:1;} 100%{opacity:0;}`;

const enterTiming = '0.35s cubic-bezier(.21,1.02,.73,1) forwards';
const exitTiming = '0.4s forwards cubic-bezier(.06,.71,.55,1)';

const animations = {
  enterTop: css`
    animation: ${enterFromTop} ${enterTiming};
  `,
  enterBottom: css`
    animation: ${enterFromBottom} ${enterTiming};
  `,
  exitTop: css`
    animation: ${exitToTop} ${exitTiming};
  `,
  exitBottom: css`
    animation: ${exitToBottom} ${exitTiming};
  `,
  fadeIn: css`
    animation: ${fadeIn} ${enterTiming};
  `,
  fadeOut: css`
    animation: ${fadeOut} ${exitTiming};
  `,
};

// Shown until the toast height is measured, so it never flashes un-positioned
const unmeasured = css`
  opacity: 0;
`;

// The defaults are meant to be overridden by a class:
// - `:where()` gives them zero specificity, so any unlayered class wins.
// - `@layer components` puts them below Tailwind v4's `utilities` layer
//   (unlayered rules would beat every layered utility) and above its `base`
//   layer, so preflight does not reset them. See LAYER_ORDER in ./style.
const toastBarBase = css`
  @layer components {
    :where(&) {
      display: flex;
      align-items: center;
      background: #fff;
      color: #363636;
      line-height: 1.3;
      will-change: transform;
      box-shadow:
        0 3px 10px rgba(0, 0, 0, 0.1),
        0 3px 3px rgba(0, 0, 0, 0.05);
      max-width: 350px;
      pointer-events: auto;
      padding: 8px 10px;
      border-radius: 8px;
    }
  }
`;

const messageClass = css`
  display: flex;
  justify-content: center;
  margin: 4px 10px;
  color: inherit;
  flex: 1 1 auto;
  white-space: pre-line;
`;

export type ToastBarProps = {
  toast: Toast;
  position?: ToastPosition;
  style?: CSSProperties;
  children?: (components: {
    icon: Renderable;
    message: Renderable;
  }) => Renderable;
};

const getAnimationClass = (position: ToastPosition, visible: boolean) => {
  if (prefersReducedMotion()) {
    return visible ? animations.fadeIn : animations.fadeOut;
  }
  if (position.includes('top')) {
    return visible ? animations.enterTop : animations.exitTop;
  }
  return visible ? animations.enterBottom : animations.exitBottom;
};

export const ToastBar: FC<ToastBarProps> = memo(
  ({ toast, position, style, children }) => {
    const measured = toast.height !== undefined && toast.height > 0;
    const animationClass = measured
      ? getAnimationClass(
          toast.position ?? position ?? 'top-center',
          toast.visible
        )
      : unmeasured;

    // Stable while neither source changes, so hono/jsx does not rewrite the
    // element's inline style on every render.
    const barStyle = useMemo(
      () => ({ ...style, ...toast.style }),
      [style, toast.style]
    );

    const icon = <ToastIcon toast={toast} />;
    const message = (
      <div class={messageClass} {...toast.ariaProps}>
        {resolveValue(toast.message, toast)}
      </div>
    );

    return (
      <div
        class={cx(toastBarBase, animationClass, toast.className)}
        style={barStyle}
      >
        {typeof children === 'function' ? (
          children({
            icon,
            message,
          })
        ) : (
          <>
            {icon}
            {message}
          </>
        )}
      </div>
    );
  }
);
