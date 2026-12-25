import type { JSX } from "@solidjs/web";
import { omit } from "solid-js";

export type ConfirmButtonProps = Omit<
  JSX.ButtonHTMLAttributes<HTMLButtonElement>,
  "children" | "color" | "style" | "type"
> & {
  color?: string;
  label?: string;
  style?: JSX.CSSProperties;
};

export function ConfirmButton(props: ConfirmButtonProps) {
  const buttonProps = omit(props, "class", "color", "label", "style");

  return (
    <button
      class={["ds-action-button", "ds-confirm-button", props.class]}
      style={{
        ...props.style,
        "--ds-confirm-button-background": props.color ?? "#EF4B4B",
      }}
      type="button"
      {...buttonProps}
    >
      <span class="ds-action-button-label">{props.label ?? "Confirm"}</span>
      <span aria-hidden="true" class="ds-action-button-icon" />
    </button>
  );
}
