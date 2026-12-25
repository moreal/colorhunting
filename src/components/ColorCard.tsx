import type { Color } from "../domain/appState";

export type ColorCardProps = {
  class?: string;
  color: Color;
  title?: string;
};

export function ColorCard(props: ColorCardProps) {
  const title = () => props.title ?? "Theme color";

  return (
    <div
      class={["ds-color-card-root", props.class]}
      style={{ "--ds-color-card-color": props.color.hex }}
    >
      <span aria-hidden="true" class="ds-color-card-glow" />
      <article aria-label={`${title()} ${props.color.hex}`} class="ds-color-card">
        <div aria-hidden="true" class="ds-color-card-preview" />
        <div class="ds-color-card-body">
          <p class="ds-color-card-title">{title()}</p>
        </div>
      </article>
    </div>
  );
}
