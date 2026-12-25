import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { BottomActionBar } from "./BottomActionBar";
import { DownloadButton } from "./DownloadButton";
import { InfoButton } from "./InfoButton";

const meta = {
  args: {
    children: null,
  },
  component: BottomActionBar,
  parameters: {
    layout: "centered",
  },
  title: "Design System/BottomActionBar",
} satisfies Meta<typeof BottomActionBar>;

export default meta;

type Story = StoryObj<typeof meta>;

export const SpaceBetween: Story = {
  render: () => (
    <BottomActionBar align="space-between">
      <InfoButton />
      <DownloadButton />
    </BottomActionBar>
  ),
};

export const EndAligned: Story = {
  render: () => (
    <BottomActionBar align="end">
      <DownloadButton />
    </BottomActionBar>
  ),
};
