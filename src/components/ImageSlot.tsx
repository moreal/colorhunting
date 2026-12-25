import { createUniqueId, Show } from "solid-js";
import type { Image } from "../domain/appState";
import { BOARD_IMAGE_FILE_ACCEPT } from "../domain/boardImages";
import { animateElement } from "../motion/animateElement";
import { createPresence } from "../motion/createPresence";

export type ImageSlotProps = {
  accept?: string;
  class?: string;
  disabled?: boolean;
  image: Image | null;
  onImageSelect?: (slotIndex: number, file: File) => void;
  slotIndex: number;
};

const CONTENT_VISIBLE = { opacity: "1", transform: "none" };
const CONTENT_ENTERING = { opacity: "0.86", transform: "scale(0.98)" };
const CONTENT_HIDDEN = { opacity: "0", transform: "scale(0.98)" };

export function ImageSlot(props: ImageSlotProps) {
  let contentElement: HTMLDivElement | undefined;
  const inputId = createUniqueId();
  const slotNumber = () => props.slotIndex + 1;
  const shownImage = createPresence(() => props.image, {
    enter: (isReturning) => {
      if (contentElement !== undefined) {
        void animateElement(contentElement, {
          from: isReturning ? undefined : CONTENT_ENTERING,
          to: CONTENT_VISIBLE,
        });
      }
    },
    exit: () => contentElement && animateElement(contentElement, { to: CONTENT_HIDDEN }),
    getKey: (image) => image !== null,
    skipInitialEnter: true,
  });

  function setContentElement(element: HTMLDivElement) {
    contentElement = element;
  }

  function handleFileChange(event: Event & { currentTarget: HTMLInputElement }) {
    const file = event.currentTarget.files?.[0];

    if (file) {
      props.onImageSelect?.(props.slotIndex, file);
    }

    event.currentTarget.value = "";
  }

  return (
    <div
      aria-label={
        props.image
          ? `Image slot ${slotNumber()}: ${props.image.name}`
          : `Add image to slot ${slotNumber()}`
      }
      class={["ds-image-slot", props.class]}
      data-state={props.image ? "filled" : "empty"}
      role="group"
      style={{ opacity: props.disabled ? 0.64 : 1 }}
    >
      <Show
        when={shownImage()}
        fallback={
          <div class="ds-image-slot-content" ref={setContentElement}>
            <input
              accept={props.accept ?? BOARD_IMAGE_FILE_ACCEPT}
              aria-label={`Upload image to slot ${slotNumber()}`}
              class="ds-image-slot-input"
              disabled={props.disabled ?? false}
              id={inputId}
              onChange={handleFileChange}
              type="file"
            />
            <label class="ds-image-slot-empty" for={inputId}>
              <span aria-hidden="true" class="ds-image-slot-plus">
                +
              </span>
              <span class="ds-visually-hidden">Add image to slot {slotNumber()}</span>
            </label>
          </div>
        }
      >
        {(image) => (
          <div class="ds-image-slot-content" ref={setContentElement}>
            <img
              alt={image().altText}
              class="ds-image-slot-media"
              draggable="false"
              src={image().dataUrl}
            />
            <div class="ds-image-slot-overlay">
              <span class="ds-image-slot-name">{image().name}</span>
            </div>
          </div>
        )}
      </Show>
    </div>
  );
}
