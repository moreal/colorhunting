import type { JSX } from "@solidjs/web";
import { omit } from "solid-js";

export type DownloadButtonStatus = "idle" | "loading";

export type DownloadButtonProps = Omit<
  JSX.ButtonHTMLAttributes<HTMLButtonElement>,
  "children" | "disabled" | "type"
> & {
  disabled?: boolean;
  fullWidth?: boolean;
  label?: string;
  status?: DownloadButtonStatus;
};

export function DownloadButton(props: DownloadButtonProps) {
  const buttonProps = omit(
    props,
    "aria-label",
    "class",
    "disabled",
    "fullWidth",
    "label",
    "status",
  );
  const isBusy = () => props.status === "loading";
  const isDisabled = () => props.disabled === true || isBusy();

  return (
    <button
      aria-busy={isBusy() ? "true" : undefined}
      aria-label={props["aria-label"] ?? (isBusy() ? "Preparing download" : undefined)}
      class={["ds-download-button", "ds-pixel-corner", props.class]}
      data-state={isDisabled() ? "disabled" : "enabled"}
      data-status={props.status ?? "idle"}
      data-width={props.fullWidth ? "full" : undefined}
      disabled={isDisabled()}
      type="button"
      {...buttonProps}
    >
      <span class="ds-download-button-label">{props.label ?? "DOWNLOAD"}</span>
      <svg
        aria-hidden="true"
        class="ds-download-button-icon"
        fill="none"
        height="14"
        viewBox="0 0 12 14"
        width="12"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M12 14H0V12H12V14ZM10 7H9V8H8V9H7V10H5V9H4V8H3V7H2V5H4V0H8V5H10V7Z"
          fill="currentColor"
        />
      </svg>
    </button>
  );
}
