import type { Preview } from '@storybook/html-vite';

const preview: Preview = {
  parameters: {
    layout: 'centered',
    controls: {
      matchers: {
        color: /(background|color|primary|secondary)$/iu,
      },
    },
  },
};

export default preview;
