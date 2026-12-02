import type { Meta, StoryObj } from '@storybook/html-vite';
import toast, { Toaster } from '../src';
import type { ToasterProps } from '../src';
import { mount } from './mount';
// oxlint-disable-next-line import/no-unassigned-import -- a stylesheet is imported for its side effect
import './tailwind.css';

type Args = Pick<ToasterProps, 'position'>;

const meta = {
  title: 'Tailwind CSS',
  args: { position: 'top-center' },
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
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<Args>;

const button =
  'rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-sm text-zinc-800 hover:bg-zinc-100 active:scale-95';

/** Utilities passed as `className` override the default bar styles. */
export const ClassName: Story = {
  render: (args) =>
    mount(
      <>
        <div class="flex flex-wrap justify-center gap-2 font-sans">
          <button
            type="button"
            class={button}
            onClick={() => toast.success('Default look')}
          >
            Default
          </button>
          <button
            type="button"
            class={button}
            onClick={() =>
              toast.success('Styled with utilities', {
                className:
                  'bg-slate-800 text-slate-50 rounded-none px-6 py-4 shadow-2xl max-w-md',
              })
            }
          >
            className
          </button>
        </div>
        <Toaster {...args} />
      </>
    ),
};

/** The same, as defaults for every toast via `toastOptions`. */
export const ToastOptions: Story = {
  render: (args) =>
    mount(
      <>
        <div class="flex flex-wrap justify-center gap-2 font-sans">
          <button
            type="button"
            class={button}
            onClick={() => toast.success('Saved')}
          >
            Success
          </button>
          <button
            type="button"
            class={button}
            onClick={() => toast.error('Failed')}
          >
            Error
          </button>
        </div>
        <Toaster
          {...args}
          containerClassName="font-sans"
          toastOptions={{
            className: 'rounded-full border border-zinc-200 px-4 text-sm',
            error: {
              className: 'rounded-full bg-red-50 px-4 text-sm text-red-900',
            },
          }}
        />
      </>
    ),
};

/** `toast.custom()` with markup styled entirely by Tailwind. */
export const Custom: Story = {
  render: (args) =>
    mount(
      <>
        <div class="flex justify-center font-sans">
          <button
            type="button"
            class={button}
            onClick={() =>
              toast.custom((t) => (
                <div
                  class={`flex w-80 items-center gap-3 rounded-xl bg-white p-4 font-sans shadow-lg ring-1 ring-black/5 transition duration-300 ${
                    t.visible ? 'opacity-100' : 'scale-95 opacity-0'
                  }`}
                >
                  <div class="flex size-10 items-center justify-center rounded-full bg-orange-100 text-lg">
                    🔥
                  </div>
                  <div class="flex-1">
                    <p class="text-sm font-medium text-zinc-900">
                      Hono Hot Toast
                    </p>
                    <p class="text-sm text-zinc-500">Built with Tailwind CSS</p>
                  </div>
                  <button
                    type="button"
                    class="text-sm font-medium text-orange-600 hover:text-orange-500"
                    onClick={() => {
                      toast.dismiss(t.id);
                    }}
                  >
                    Close
                  </button>
                </div>
              ))
            }
          >
            Custom toast
          </button>
        </div>
        <Toaster {...args} />
      </>
    ),
};
