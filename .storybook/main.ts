import type { StorybookConfig } from "storybook-solidjs-vite";

const config: StorybookConfig = {
  addons: [],
  docs: {
    autodocs: "tag",
  },
  framework: {
    name: "storybook-solidjs-vite",
    options: {},
  },
  stories: ["../src/**/*.stories.@(ts|tsx)"],
};

export default config;
