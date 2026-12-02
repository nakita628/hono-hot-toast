import type { Meta, StoryObj } from '@storybook/html-vite';
import { css } from 'hono/css';
import { CheckmarkIcon, ErrorIcon, LoaderIcon } from '../src';
import { mount } from './mount';

type Args = {
  primary?: string;
  secondary?: string;
};

const meta = {
  title: 'Icons',
  argTypes: {
    primary: { control: 'color' },
    secondary: { control: 'color' },
  },
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<Args>;

const frame = css`
  display: flex;
  gap: 24px;
  align-items: center;
`;

/** The animated icons are exported for use in custom toasts. */
export const All: Story = {
  render: (args) =>
    mount(
      <div class={frame}>
        <CheckmarkIcon {...args} />
        <ErrorIcon {...args} />
        <LoaderIcon {...args} />
      </div>
    ),
};

export const Checkmark: Story = {
  args: { primary: '#61d345', secondary: '#ffffff' },
  render: (args) => mount(<CheckmarkIcon {...args} />),
};

export const Error: Story = {
  args: { primary: '#ff4b4b', secondary: '#ffffff' },
  render: (args) => mount(<ErrorIcon {...args} />),
};

export const Loader: Story = {
  args: { primary: '#616161', secondary: '#e0e0e0' },
  render: (args) => mount(<LoaderIcon {...args} />),
};
