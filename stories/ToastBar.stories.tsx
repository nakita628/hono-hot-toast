import type { Meta, StoryObj } from '@storybook/html-vite';
import { css } from 'hono/css';
import { ToastBar, ToastIcon } from '../src';
import type { Toast, ToastType } from '../src';
import { mount } from './mount';

type Args = {
  type: Exclude<ToastType, 'custom'>;
  message: string;
  icon: string;
  primary: string;
  secondary: string;
};

const meta = {
  title: 'ToastBar',
  argTypes: {
    type: {
      control: 'inline-radio',
      options: ['blank', 'success', 'error', 'loading'],
    },
    message: { control: 'text' },
    icon: {
      control: 'text',
      description: 'Replaces the status icon. Leave empty for the default.',
    },
    primary: { control: 'color' },
    secondary: { control: 'color' },
  },
  args: {
    type: 'success',
    message: 'Successfully saved!',
    icon: '',
    primary: '#61d345',
    secondary: '#ffffff',
  },
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<Args>;

/**
 * A toast as the store holds it. `height` is set so the bar counts as
 * measured and plays its enter animation, as it does inside a `<Toaster>`.
 */
const makeToast = (overrides: Partial<Toast>): Toast => ({
  id: crypto.randomUUID(),
  type: 'blank',
  message: '',
  createdAt: Date.now(),
  visible: true,
  dismissed: false,
  pauseDuration: 0,
  height: 1,
  ariaProps: { role: 'status', 'aria-live': 'polite' },
  ...overrides,
});

const stack = css`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
`;

/**
 * `<ToastBar>` rendered on its own, without a `<Toaster>` or timers.
 * Use the controls to try every type and icon theme.
 */
export const Playground: Story = {
  render: ({ type, message, icon, primary, secondary }) =>
    mount(
      <ToastBar
        toast={makeToast({
          type,
          message,
          ...(icon === '' ? {} : { icon }),
          iconTheme: { primary, secondary },
        })}
      />
    ),
};

/** The look of each built-in type, side by side. */
export const AllTypes: Story = {
  render: () =>
    mount(
      <div class={stack}>
        <ToastBar toast={makeToast({ message: 'Hello from Hono!' })} />
        <ToastBar
          toast={makeToast({ type: 'success', message: 'Successfully saved!' })}
        />
        <ToastBar
          toast={makeToast({ type: 'error', message: "This didn't work." })}
        />
        <ToastBar
          toast={makeToast({ type: 'loading', message: 'Saving...' })}
        />
        <ToastBar toast={makeToast({ message: 'Good job!', icon: '🔥' })} />
        <ToastBar
          toast={makeToast({
            message:
              'This toast is super big.\nLine breaks in the message are kept.',
          })}
        />
      </div>
    ),
};

/** `style` on the toast, and `iconTheme` for the built-in icons. */
export const Styled: Story = {
  render: () =>
    mount(
      <div class={stack}>
        <ToastBar
          toast={makeToast({
            type: 'success',
            message: 'Dark mode',
            style: { background: '#333', color: '#fff', borderRadius: '10px' },
            iconTheme: { primary: '#fff', secondary: '#333' },
          })}
        />
        <ToastBar
          toast={makeToast({
            type: 'error',
            message: 'Brand colours',
            style: {
              border: '1px solid #713200',
              padding: '16px',
              color: '#713200',
            },
            iconTheme: { primary: '#713200', secondary: '#FFFAEE' },
          })}
        />
      </div>
    ),
};

const titleClass = css`
  font-weight: 600;
`;

const bodyClass = css`
  display: flex;
  flex-direction: column;
  margin: 4px 10px;
  font-size: 14px;
`;

const mutedClass = css`
  color: #71717a;
`;

/**
 * The render function of `<ToastBar>` hands over the icon and the message,
 * so the bar can be rearranged; `<ToastIcon>` is exported for the same use.
 */
export const RenderFunction: Story = {
  render: () => {
    const t = makeToast({ type: 'success', message: 'Deployed' });
    return mount(
      <div class={stack}>
        <ToastBar toast={t}>
          {({ message, icon }) => (
            <>
              {message}
              {icon}
            </>
          )}
        </ToastBar>
        <ToastBar toast={t}>
          {() => (
            <>
              <ToastIcon toast={t} />
              <div class={bodyClass}>
                <span class={titleClass}>Deployed</span>
                <span class={mutedClass}>production · 2 minutes ago</span>
              </div>
            </>
          )}
        </ToastBar>
      </div>
    );
  },
};
