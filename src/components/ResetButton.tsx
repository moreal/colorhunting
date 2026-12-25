import type { JSX } from "@solidjs/web";
import { omit } from "solid-js";

export type ResetButtonProps = Omit<
  JSX.ButtonHTMLAttributes<HTMLButtonElement>,
  "children" | "type"
> & {
  label?: string;
};

export function ResetButton(props: ResetButtonProps) {
  const buttonProps = omit(props, "class", "label");

  return (
    <button
      class={["ds-action-button", "ds-reset-button", props.class]}
      type="button"
      {...buttonProps}
    >
      <span class="ds-action-button-label">{props.label ?? "Reset"}</span>
      <span aria-hidden="true" class="ds-action-button-icon" />
    </button>
  );
}
