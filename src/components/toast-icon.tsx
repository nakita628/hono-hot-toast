import type { FC } from 'hono/jsx';
import type { Toast } from '../core/types';
import { CheckmarkIcon } from './checkmark';
import type { CheckmarkTheme } from './checkmark';
import { ErrorIcon } from './error';
import type { ErrorTheme } from './error';
import { LoaderIcon } from './loader';
import type { LoaderTheme } from './loader';
import { css, keyframes } from './style';

const statusWrapper = css`
  position: absolute;
`;

const indicatorWrapper = css`
  position: relative;
  display: flex;
  justify-content: center;
  align-items: center;
  min-width: 20px;
  min-height: 20px;
`;

const enter = keyframes`
from {
  transform: scale(0.6);
  opacity: 0.4;
}
to {
  transform: scale(1);
  opacity: 1;
}`;

const animatedIconWrapper = css`
  position: relative;
  transform: scale(0.6);
  opacity: 0.4;
  min-width: 20px;
  animation: ${enter} 0.3s 0.12s cubic-bezier(0.175, 0.885, 0.32, 1.275)
    forwards;
`;

export type IconThemes = Partial<{
  success: CheckmarkTheme;
  error: ErrorTheme;
  loading: LoaderTheme;
}>;

export const ToastIcon: FC<{
  toast: Toast;
}> = ({ toast }) => {
  const { icon, type, iconTheme } = toast;
  if (icon !== undefined) {
    if (typeof icon === 'string') {
      return <div class={animatedIconWrapper}>{icon}</div>;
    }
    // oxlint-disable-next-line react/jsx-no-useless-fragment -- `icon` is any renderable (a JSX node, `null`, ...); the fragment makes it a component's return value
    return <>{icon}</>;
  }

  if (type === 'blank') {
    return null;
  }

  return (
    <div class={indicatorWrapper}>
      <LoaderIcon {...iconTheme} />
      {type !== 'loading' && (
        <div class={statusWrapper}>
          {type === 'error' ? (
            <ErrorIcon {...iconTheme} />
          ) : (
            <CheckmarkIcon {...iconTheme} />
          )}
        </div>
      )}
    </div>
  );
};
