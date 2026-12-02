import { css } from 'hono/css';
import type { FC, PropsWithChildren } from 'hono/jsx';

const buttonClass = css`
  font: inherit;
  font-size: 14px;
  padding: 8px 14px;
  border-radius: 8px;
  border: 1px solid #d4d4d8;
  background: #fff;
  color: #27272a;
  cursor: pointer;
  transition:
    background 0.15s,
    transform 0.05s;
  &:hover {
    background: #f4f4f5;
  }
  &:active {
    transform: scale(0.97);
  }
`;

const rowClass = css`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: center;
  max-width: 520px;
  font-family: system-ui, sans-serif;
`;

export const Button: FC<PropsWithChildren<{ onClick: () => void }>> = ({
  onClick,
  children,
}) => (
  <button type="button" class={buttonClass} onClick={onClick}>
    {children}
  </button>
);

export const Row: FC<PropsWithChildren> = ({ children }) => (
  <div class={rowClass}>{children}</div>
);
