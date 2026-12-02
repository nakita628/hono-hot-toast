import type { Meta, StoryObj } from '@storybook/html-vite';
import { css, cx } from 'hono/css';
import toast, { resolveValue, ToastBar, Toaster, useToaster } from '../src';
import type { ToasterProps, ToastPosition } from '../src';
import { mount } from './mount';
import { Button, Row } from './ui';

type Args = Pick<ToasterProps, 'position' | 'reverseOrder' | 'gutter'>;

const positions: ToastPosition[] = [
  'top-left',
  'top-center',
  'top-right',
  'bottom-left',
  'bottom-center',
  'bottom-right',
];

const meta = {
  title: 'Toaster',
  argTypes: {
    position: { control: 'select', options: positions },
    reverseOrder: { control: 'boolean' },
    gutter: { control: { type: 'number', min: 0, max: 40 } },
  },
  args: {
    position: 'top-center',
    reverseOrder: false,
    gutter: 8,
  },
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<Args>;

const fakeSave = () =>
  new Promise<string>((resolve, reject) => {
    setTimeout(() => {
      if (Math.random() > 0.3) {
        resolve('settings');
      } else {
        reject(new Error('The fake save failed'));
      }
    }, 1500);
  });

/** Every built-in toast type. Use the controls to move the toaster around. */
export const Playground: Story = {
  render: (args) =>
    mount(
      <>
        <Row>
          <Button onClick={() => toast('Hello from Hono!')}>Blank</Button>
          <Button onClick={() => toast.success('Successfully saved!')}>
            Success
          </Button>
          <Button onClick={() => toast.error("This didn't work.")}>
            Error
          </Button>
          <Button
            onClick={() => toast.loading('Waiting...', { duration: 3000 })}
          >
            Loading
          </Button>
          <Button
            onClick={() => {
              toast
                .promise(fakeSave(), {
                  loading: 'Saving...',
                  success: (what) => <b>Saved {what}!</b>,
                  error: <b>Could not save.</b>,
                })
                .catch(() => {
                  // The error toast already reports the failure
                });
            }}
          >
            Promise
          </Button>
          <Button onClick={() => toast('Good job!', { icon: '🔥' })}>
            Emoji
          </Button>
          <Button
            onClick={() =>
              toast(
                'This toast is super big.\nIt keeps line breaks and stays readable for a while.',
                { duration: 6000 }
              )
            }
          >
            Multi line
          </Button>
          <Button
            onClick={() =>
              toast('Hello darkness!', {
                icon: '👏',
                style: {
                  borderRadius: '10px',
                  background: '#333',
                  color: '#fff',
                },
              })
            }
          >
            Dark
          </Button>
          <Button
            onClick={() => {
              toast.dismiss();
            }}
          >
            Dismiss all
          </Button>
        </Row>
        <Toaster {...args} />
      </>
    ),
};

/** `position` can also be set per toast. */
export const Positions: Story = {
  render: (args) =>
    mount(
      <>
        <Row>
          {positions.map((position) => (
            <Button
              key={position}
              onClick={() => toast.success(position, { position })}
            >
              {position}
            </Button>
          ))}
        </Row>
        <Toaster {...args} />
      </>
    ),
};

/** Defaults for all toasts, and per type, via `toastOptions`. */
export const Themed: Story = {
  render: (args) =>
    mount(
      <>
        <Row>
          <Button onClick={() => toast.success('Look at my styles.')}>
            Success
          </Button>
          <Button onClick={() => toast.error('Something went wrong.')}>
            Error
          </Button>
        </Row>
        <Toaster
          {...args}
          toastOptions={{
            duration: 5000,
            style: {
              border: '1px solid #713200',
              padding: '16px',
              color: '#713200',
            },
            iconTheme: {
              primary: '#713200',
              secondary: '#FFFAEE',
            },
            error: {
              style: { background: '#fff1f1' },
            },
          }}
        />
      </>
    ),
};

/**
 * The default bar styles have zero specificity (`:where()`), so any class,
 * e.g. a Tailwind utility, overrides them without `!important`.
 */
export const ClassNameOverride: Story = {
  render: (args) =>
    mount(
      <>
        <style>
          {
            '.slate-toast { background: #1e293b; color: #f8fafc; border-radius: 2px; }'
          }
        </style>
        <Row>
          <Button
            onClick={() =>
              toast.success('Styled by a class', { className: 'slate-toast' })
            }
          >
            Class styled toast
          </Button>
        </Row>
        <Toaster {...args} />
      </>
    ),
};

/**
 * `containerStyle` and `containerClassName` style the fixed container the
 * toasts sit in: here it is moved down 80px, e.g. to clear a header.
 */
export const ContainerStyle: Story = {
  render: (args) =>
    mount(
      <>
        {/* containerClassName takes a plain string, not a hono/css class */}
        <style>
          {
            '.inset-toaster { outline: 2px dashed #fb923c; outline-offset: 4px; }'
          }
        </style>
        <Row>
          <Button onClick={() => toast('Below the header')}>Show toast</Button>
        </Row>
        <Toaster
          {...args}
          containerStyle={{ top: 80, left: 40, right: 40, bottom: 40 }}
          containerClassName="inset-toaster"
        />
      </>
    ),
};

const closeClass = css`
  border: none;
  background: transparent;
  color: #a1a1aa;
  cursor: pointer;
  font-size: 16px;
  line-height: 1;
  padding: 4px;
  &:hover {
    color: #27272a;
  }
`;

/** Pass a render function to `<Toaster>` and `<ToastBar>` to extend the bar. */
export const DismissibleToastBar: Story = {
  render: (args) =>
    mount(
      <>
        <Row>
          <Button
            onClick={() =>
              toast.success('Close me whenever', { duration: Infinity })
            }
          >
            Sticky toast
          </Button>
        </Row>
        <Toaster {...args}>
          {(t) => (
            <ToastBar toast={t} position={t.position ?? args.position}>
              {({ icon, message }) => (
                <>
                  {icon}
                  {message}
                  {t.type !== 'loading' && (
                    <button
                      type="button"
                      aria-label="Dismiss"
                      class={closeClass}
                      onClick={() => {
                        toast.dismiss(t.id);
                      }}
                    >
                      ✕
                    </button>
                  )}
                </>
              )}
            </ToastBar>
          )}
        </Toaster>
      </>
    ),
};

const cardClass = css`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  border-radius: 12px;
  background: #18181b;
  color: #fafafa;
  font-family: system-ui, sans-serif;
  font-size: 14px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.25);
  transition:
    opacity 0.3s,
    transform 0.3s;
`;

const hiddenCardClass = css`
  opacity: 0;
  transform: scale(0.9);
`;

const undoClass = css`
  border: none;
  background: transparent;
  color: #fb923c;
  font: inherit;
  font-weight: 600;
  cursor: pointer;
`;

/** `toast.custom()` renders your own JSX with no default styles. */
export const CustomJsx: Story = {
  render: (args) =>
    mount(
      <>
        <Row>
          <Button
            onClick={() =>
              toast.custom((t) => (
                <div class={cx(cardClass, !t.visible && hiddenCardClass)}>
                  <span>Message archived</span>
                  <button
                    type="button"
                    class={undoClass}
                    onClick={() => {
                      toast.dismiss(t.id);
                    }}
                  >
                    Undo
                  </button>
                </div>
              ))
            }
          >
            Custom toast
          </Button>
        </Row>
        <Toaster {...args} />
      </>
    ),
};

/** Toasters with different ids are independent; target one with `toasterId`. */
export const MultipleToasters: Story = {
  render: () =>
    mount(
      <>
        <Row>
          <Button onClick={() => toast('Top left toaster', { toasterId: 'a' })}>
            Toaster A
          </Button>
          <Button
            onClick={() =>
              toast.success('Bottom right toaster', { toasterId: 'b' })
            }
          >
            Toaster B
          </Button>
          <Button
            onClick={() => {
              toast.dismissAll('a');
            }}
          >
            Dismiss A
          </Button>
        </Row>
        <Toaster toasterId="a" position="top-left" />
        <Toaster toasterId="b" position="bottom-right" />
      </>
    ),
};

const listClass = css`
  position: fixed;
  top: 12px;
  right: 12px;
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-family: ui-monospace, monospace;
  font-size: 13px;
  & li {
    padding: 8px 12px;
    background: #ecfccb;
    border-left: 3px solid #65a30d;
  }
`;

const HeadlessNotifications = () => {
  const { toasts, handlers } = useToaster();
  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- hovering the list pauses the timers; nothing here is a control
    <ul
      class={listClass}
      onMouseEnter={handlers.startPause}
      onMouseLeave={handlers.endPause}
    >
      {toasts
        .filter((t) => t.visible)
        .map((t) => (
          <li key={t.id} {...t.ariaProps}>
            {resolveValue(t.message, t)}
          </li>
        ))}
    </ul>
  );
};

/** `useToaster()` gives you the state and timers; the markup is all yours. */
export const Headless: Story = {
  render: () =>
    mount(
      <>
        <Row>
          <Button
            onClick={() => toast(`Event at ${new Date().toLocaleTimeString()}`)}
          >
            Notify
          </Button>
        </Row>
        <HeadlessNotifications />
      </>
    ),
};
