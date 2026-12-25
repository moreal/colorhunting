import type { JSX } from "@solidjs/web";
import { omit } from "solid-js";
import infoIconUrl from "../info.svg";

export type InfoButtonProps = Omit<
  JSX.ButtonHTMLAttributes<HTMLButtonElement>,
  "children" | "type"
> & {
  label?: string;
};

export function InfoButton(props: InfoButtonProps) {
  const buttonProps = omit(props, "class", "label");

  return (
    <button
      aria-label={props.label ?? "Open information"}
      class={["ds-icon-button", props.class]}
      type="button"
      {...buttonProps}
    >
      <img alt="" aria-hidden="true" class="ds-icon-button-image" src={infoIconUrl} />
    </button>
  );
}
