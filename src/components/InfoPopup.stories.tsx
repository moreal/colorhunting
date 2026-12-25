import { createSignal } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { InfoButton } from "./InfoButton";
import { InfoPopup } from "./InfoPopup";

const meta = {
  args: {
    children: null,
    onClose: () => undefined,
    open: true,
    title: "About Colorhunting",
  },
  component: InfoPopup,
  parameters: {
    layout: "centered",
  },
  title: "Design System/InfoPopup",
} satisfies Meta<typeof InfoPopup>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Open: Story = {
  render: (args) => (
    <InfoPopup {...args}>
      <p>Colorhunting creates a small visual board from one confirmed color.</p>
    </InfoPopup>
  ),
};

export const Closed: Story = {
  args: {
    open: false,
  },
  render: (args) => (
    <InfoPopup {...args}>
      <p>Colorhunting creates a small visual board from one confirmed color.</p>
    </InfoPopup>
  ),
};

export const Interactive: Story = {
  args: {
    open: false,
  },
  render: () => <InteractivePopupExample />,
};

function InteractivePopupExample() {
  const [open, setOpen] = createSignal(false);

  return (
    <>
      <InfoButton onClick={() => setOpen(true)} />
      <InfoPopup onClose={() => setOpen(false)} open={open()} title="About Colorhunting">
        <p>Use this popup for concise product guidance without leaving the current flow.</p>
      </InfoPopup>
    </>
  );
}
