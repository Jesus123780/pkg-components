import { INITIAL_VIEWPORTS } from "@storybook/addon-viewport";
import type { Preview, Preview as StorybookPreview } from '@storybook/react';
// global styles
import '../stories/assets/public/global.dark.css';
import '../stories/assets/public/global.light.css';
import '../stories/assets/public/styles.css';

const preview: StorybookPreview = {
  parameters: {
    actions: {},
    viewport: {
      viewports: { ...INITIAL_VIEWPORTS },
    },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
  },
};


export default preview;
