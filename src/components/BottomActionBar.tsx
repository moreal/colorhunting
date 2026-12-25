import type { Element } from "solid-js";

export type BottomActionBarAlign = "end" | "space-between";

export type BottomActionBarProps = {
  align?: BottomActionBarAlign;
  children: Element;
  class?: string;
  label?: string;
};

export function BottomActionBar(props: BottomActionBarProps) {
  return (
    <div
      aria-label={props.label ?? "Page actions"}
      class={["ds-bottom-action-bar", props.class]}
      data-align={props.align ?? "space-between"}
      role="toolbar"
    >
      {props.children}
    </div>
  );
}
