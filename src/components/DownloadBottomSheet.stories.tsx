import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { For, type Element } from "solid-js";
import { DownloadBottomSheet, type DownloadBottomSheetState } from "./DownloadBottomSheet";

const meta = {
  component: DownloadBottomSheet,
  parameters: {
    layout: "fullscreen",
  },
  title: "Design System/BottomSheet",
} satisfies Meta<typeof DownloadBottomSheet>;

export default meta;

type Story = StoryObj<typeof meta>;

const downloadStates: Array<{
  label: string;
  state: DownloadBottomSheetState;
}> = [
  { label: "ENOUGH_IMAGES", state: "ENOUGH_IMAGES" },
  { label: "DOWNLOAD_COMPLETED", state: "DOWNLOAD_COMPLETED" },
  { label: "NON_ENOUGH_IMAGES", state: "NON_ENOUGH_IMAGES" },
];

export const DownloadStates: Story = {
  args: {
    state: "ENOUGH_IMAGES",
  },
  render: () => (
    <BottomSheetStage>
      <div style={{ display: "grid", gap: "48px", width: "min(100%, 796px)" }}>
        <For each={downloadStates}>
          {(item) => (
            <div style={{ display: "grid", gap: "16px" }}>
              <span
                style={{
                  color: "#d2a6ff",
                  "font-size": "18px",
                  "font-weight": 700,
                }}
              >
                {item.label}
              </span>
              <DownloadBottomSheet state={item.state} />
            </div>
          )}
        </For>
      </div>
    </BottomSheetStage>
  ),
};

export const RemoveStates: Story = {
  args: {
    state: "ENOUGH_IMAGES",
  },
  render: () => (
    <BottomSheetStage>
      <div style={{ display: "grid", gap: "16px", "justify-items": "center" }}>
        <span
          style={{
            color: "#d2a6ff",
            "font-size": "18px",
            "font-weight": 700,
            "justify-self": "start",
          }}
        >
          Btn_Remove
        </span>
        <div style={{ display: "grid", gap: "24px", "justify-items": "center" }}>
          <DownloadBottomSheet mode="remove" state="ENOUGH_IMAGES" />
          <DownloadBottomSheet mode="remove" removeTargetActive state="ENOUGH_IMAGES" />
        </div>
      </div>
    </BottomSheetStage>
  ),
};

export const FullPreview: Story = {
  args: {
    state: "ENOUGH_IMAGES",
  },
  render: () => (
    <BottomSheetStage>
      <div style={{ display: "grid", gap: "88px", width: "min(100%, 796px)" }}>
        <div style={{ display: "grid", gap: "16px" }}>
          <span
            style={{
              color: "#d2a6ff",
              "font-size": "18px",
              "font-weight": 700,
            }}
          >
            Btn_DOWNLOAD
          </span>
          <DownloadBottomSheet state="ENOUGH_IMAGES" />
          <DownloadBottomSheet state="DOWNLOAD_COMPLETED" />
          <DownloadBottomSheet state="NON_ENOUGH_IMAGES" />
        </div>
        <div style={{ display: "grid", gap: "20px", "justify-items": "center" }}>
          <span
            style={{
              color: "#d2a6ff",
              "font-size": "18px",
              "font-weight": 700,
              "justify-self": "start",
            }}
          >
            Btn_Remove
          </span>
          <DownloadBottomSheet mode="remove" state="ENOUGH_IMAGES" />
        </div>
      </div>
    </BottomSheetStage>
  ),
};

function BottomSheetStage(props: { children: Element }) {
  return (
    <div
      style={{
        "align-items": "start",
        background: "#292a2c",
        "box-sizing": "border-box",
        display: "grid",
        "min-height": "100vh",
        padding: "88px min(9vw, 128px)",
        "place-items": "start center",
      }}
    >
      {props.children}
    </div>
  );
}
