import type { JSX } from "@solidjs/web";
import { omit, Show } from "solid-js";
import { DownloadButton, type DownloadButtonProps } from "./DownloadButton";
import { RemoveButtonIcon } from "./RemoveButton";

export type DownloadBottomSheetState =
  | "DOWNLOAD_COMPLETED"
  | "ENOUGH_IMAGES"
  | "MANUAL_SAVE_READY"
  | "NON_ENOUGH_IMAGES";
export type DownloadBottomSheetMode = "download" | "remove";

export type DownloadBottomSheetProps = Omit<JSX.HTMLAttributes<HTMLDivElement>, "children"> & {
  buttonProps?: Omit<DownloadButtonProps, "disabled" | "fullWidth">;
  disabled?: boolean;
  mode?: DownloadBottomSheetMode;
  removeTargetActive?: boolean;
  state: DownloadBottomSheetState;
};

const DOWNLOAD_BOTTOM_SHEET_CONFIG: Record<
  DownloadBottomSheetState,
  {
    disabled: boolean;
    message: string | null;
  }
> = {
  DOWNLOAD_COMPLETED: {
    disabled: false,
    message: "다운로드 완료했어요!",
  },
  ENOUGH_IMAGES: {
    disabled: false,
    message: null,
  },
  MANUAL_SAVE_READY: {
    disabled: false,
    message: "이미지를 저장할 수 있어요!",
  },
  NON_ENOUGH_IMAGES: {
    disabled: true,
    message: "아직 비어있어요...",
  },
};

export function DownloadBottomSheet(props: DownloadBottomSheetProps) {
  const sheetProps = omit(
    props,
    "buttonProps",
    "class",
    "disabled",
    "mode",
    "removeTargetActive",
    "state",
  );
  const stateConfig = () => DOWNLOAD_BOTTOM_SHEET_CONFIG[props.state];

  return (
    <Show
      when={props.mode === "remove"}
      fallback={
        <div
          class={["ds-download-bottom-sheet", props.class]}
          data-mode="download"
          data-state={props.state}
          {...sheetProps}
        >
          <DownloadButton
            {...props.buttonProps}
            disabled={props.disabled === true || stateConfig().disabled}
            fullWidth
          />
          <p aria-live="polite" class="ds-download-bottom-sheet-message" role="status">
            {stateConfig().message ?? ""}
          </p>
        </div>
      }
    >
      <div
        class={["ds-download-bottom-sheet", props.class]}
        data-mode="remove"
        data-remove-target={props.removeTargetActive ? "active" : "idle"}
        data-state={props.state}
        {...sheetProps}
      >
        <div class="ds-download-bottom-sheet-remove-target">
          <span
            aria-hidden="true"
            class="ds-download-bottom-sheet-remove-icon ds-remove-button"
            data-size="default"
            data-state={props.removeTargetActive ? "pressed" : "enabled"}
          >
            <RemoveButtonIcon />
          </span>
          <p aria-live="polite" class="ds-download-bottom-sheet-message" role="status">
            삭제하려면 끌어다 놓으세요
          </p>
        </div>
      </div>
    </Show>
  );
}
