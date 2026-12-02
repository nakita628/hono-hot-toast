import type { Meta, StoryObj } from '@storybook/html-vite';
import toast, { Toaster } from '../src';
import type { ToasterProps } from '../src';
import { mount } from './mount';
import { Button, Row } from './ui';

type Args = Pick<ToasterProps, 'position'>;

const meta = {
  title: 'toast() API',
  argTypes: {
    position: {
      control: 'select',
      options: [
        'top-left',
        'top-center',
        'top-right',
        'bottom-left',
        'bottom-center',
        'bottom-right',
      ],
    },
  },
  args: { position: 'top-center' },
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<Args>;

const wait = (ms: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });

const settle = <T,>(value: T, ok: boolean, ms = 1500) =>
  wait(ms).then(() => {
    if (!ok) {
      throw new Error('Network error');
    }
    return value;
  });

const ignore = () => {
  // The toast already reports the failure
};

/**
 * Calling `toast()` again with the same `id` updates that toast in place
 * instead of stacking a new one.
 */
export const UpdateById: Story = {
  render: (args) =>
    mount(
      <>
        <Row>
          <Button
            onClick={() => {
              const id = toast.loading('Uploading...');
              setTimeout(() => {
                toast.success('Uploaded!', { id });
              }, 1500);
            }}
          >
            Loading → success
          </Button>
          <Button
            onClick={() => {
              toast.success('Copied to clipboard', { id: 'clipboard' });
            }}
          >
            Copy (click repeatedly)
          </Button>
        </Row>
        <Toaster {...args} />
      </>
    ),
};

/**
 * `toast.promise()` follows a promise from loading to success or error.
 * Messages can be functions of the result, each state takes its own options,
 * and a message that renders nothing dismisses the toast instead.
 */
export const PromiseOutcomes: Story = {
  render: (args) =>
    mount(
      <>
        <Row>
          <Button
            onClick={() => {
              toast
                .promise(settle('settings', true), {
                  loading: 'Saving...',
                  success: (what) => `Saved ${what}!`,
                  error: (e: Error) => `Could not save: ${e.message}`,
                })
                .catch(ignore);
            }}
          >
            Resolve
          </Button>
          <Button
            onClick={() => {
              toast
                .promise(settle('settings', false), {
                  loading: 'Saving...',
                  success: (what) => `Saved ${what}!`,
                  error: (e: Error) => `Could not save: ${e.message}`,
                })
                .catch(ignore);
            }}
          >
            Reject
          </Button>
          <Button
            onClick={() => {
              toast
                .promise(
                  () => settle(3, true),
                  {
                    loading: 'Syncing...',
                    success: (n) => `${n} files synced`,
                  },
                  {
                    loading: { icon: '⏳' },
                    success: { icon: '☁️', duration: 5000 },
                  }
                )
                .catch(ignore);
            }}
          >
            Options per state
          </Button>
          <Button
            onClick={() => {
              toast
                .promise(settle(null, true), {
                  loading: 'Checking for updates...',
                  success: null,
                })
                .catch(ignore);
            }}
          >
            Silent success
          </Button>
        </Row>
        <Toaster {...args} />
      </>
    ),
};

/**
 * `dismiss` plays the exit animation, `remove` drops the toast at once.
 * Without an id they apply to every toast.
 */
export const DismissAndRemove: Story = {
  render: (args) => {
    let count = 0;
    let lastId: string | undefined;
    return mount(
      <>
        <Row>
          <Button
            onClick={() => {
              count += 1;
              lastId = toast(`Sticky toast #${count}`, { duration: Infinity });
            }}
          >
            Add sticky toast
          </Button>
          <Button
            onClick={() => {
              toast.dismiss(lastId);
            }}
          >
            Dismiss latest
          </Button>
          <Button
            onClick={() => {
              toast.remove(lastId);
            }}
          >
            Remove latest
          </Button>
          <Button
            onClick={() => {
              toast.dismissAll();
            }}
          >
            Dismiss all
          </Button>
          <Button
            onClick={() => {
              toast.removeAll();
            }}
          >
            Remove all
          </Button>
        </Row>
        <Toaster {...args} />
      </>
    );
  },
};

/**
 * Each type has a default duration (success 2s, blank and error 4s, loading
 * until updated). `duration` overrides it; hovering the toaster pauses all
 * timers.
 */
export const Durations: Story = {
  render: (args) =>
    mount(
      <>
        <Row>
          <Button onClick={() => toast('Gone in 1 second', { duration: 1000 })}>
            1s
          </Button>
          <Button onClick={() => toast.success('Default for success: 2s')}>
            Success default
          </Button>
          <Button onClick={() => toast.error('Default for error: 4s')}>
            Error default
          </Button>
          <Button
            onClick={() => toast('Stays for 10 seconds', { duration: 10_000 })}
          >
            10s
          </Button>
          <Button
            onClick={() =>
              toast('Stays until dismissed', { duration: Infinity })
            }
          >
            Infinity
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

/**
 * `ariaProps` sets how screen readers announce the message: an urgent
 * error can be an assertive alert instead of a polite status.
 */
export const Accessibility: Story = {
  render: (args) =>
    mount(
      <>
        <Row>
          <Button onClick={() => toast.success('Polite status (default)')}>
            Polite
          </Button>
          <Button
            onClick={() =>
              toast.error('Session expired', {
                ariaProps: { role: 'alert', 'aria-live': 'assertive' },
              })
            }
          >
            Assertive alert
          </Button>
        </Row>
        <Toaster {...args} />
      </>
    ),
};
