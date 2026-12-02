import type { FC } from 'hono/jsx';
import type { IconProps } from './checkmark';
import { css, cx, keyframes } from './style';

const rotate = keyframes`
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
`;

export type LoaderTheme = {
  primary?: string;
  secondary?: string;
};

export const LoaderIcon: FC<LoaderTheme & IconProps> = ({
  primary,
  secondary,
  class: className,
  style,
}) => (
  <div
    class={cx(
      css`
        width: 12px;
        height: 12px;
        box-sizing: border-box;
        border: 2px solid;
        border-radius: 100%;
        border-color: ${secondary ?? '#e0e0e0'};
        border-right-color: ${primary ?? '#616161'};
        animation: ${rotate} 1s linear infinite;
      `,
      className
    )}
    style={style}
  />
);
