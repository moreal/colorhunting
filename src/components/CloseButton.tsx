import type { JSX } from "@solidjs/web";
import { omit } from "solid-js";
import closeIconUrl from "../close.svg";

export type CloseButtonProps = Omit<
  JSX.ButtonHTMLAttributes<HTMLButtonElement>,
  "children" | "type"
> & {
  label?: string;
};

export function CloseButton(props: CloseButtonProps) {
  const buttonProps = omit(props, "class", "label");

  return (
    <button
      aria-label={props.label ?? "Close"}
      class={["ds-icon-button ds-close-button", props.class]}
      type="button"
      {...buttonProps}
    >
      <img alt="" aria-hidden="true" class="ds-icon-button-image" src={closeIconUrl} />
    </button>
  );
}
