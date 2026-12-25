import { createEffect, createMemo, For, Show } from "solid-js";
import { BOARD_SLOT_COUNT, type BoardSlot } from "../domain/appState";
import { slideReorderedElements } from "../motion/slideReorderedElements";
import { ImageSlot } from "./ImageSlot";
import {
  BOARD_SLOT_SELECTOR,
  useImageBoardReorder,
  type ImageBoardDragStatus,
  type ImageBoardRemoveDropTargetRect,
  type RemoveImage,
  type ReorderImages,
} from "./useImageBoardReorder";

export type { ImageBoardDragStatus, ImageBoardRemoveDropTargetRect };

export type ImageBoardProps = {
  accept?: string;
  class?: string;
  disabled?: boolean;
  getRemoveDropTargetRect?: () => ImageBoardRemoveDropTargetRect | null;
  images: readonly BoardSlot[];
  onDragStatusChange?: (status: ImageBoardDragStatus) => void;
  onImageSelect?: (slotIndex: number, file: File) => void;
  onRemoveImage?: RemoveImage;
  onReorderImages?: ReorderImages;
  variant?: "default" | "poster";
};

export function ImageBoard(props: ImageBoardProps) {
  let boardElement: HTMLDivElement | undefined;
  const reorder = useImageBoardReorder(props, () => boardElement);
  const renderedSlots = createMemo(() =>
    reorder.renderedSlots().map((image, slotIndex) => ({
      image,
      key: getBoardSlotKey(image, slotIndex),
    })),
  );
  const filledSlotCount = () => reorder.slots().filter(Boolean).length;

  createEffect(
    () => renderedSlots().map((slot) => slot.key),
    (keys, previousKeys) => {
      if (boardElement !== undefined && previousKeys !== undefined) {
        slideReorderedElements(
          Array.from(boardElement.querySelectorAll<HTMLElement>(BOARD_SLOT_SELECTOR)),
          keys,
          previousKeys,
        );
      }
    },
  );

  return (
    <div
      aria-label={`Image board, ${filledSlotCount()} of ${BOARD_SLOT_COUNT} slots filled`}
      class={["ds-image-board", props.class]}
      data-reordering={reorder.dragPhase()}
      data-variant={props.variant ?? "default"}
      ref={(element) => (boardElement = element)}
      role="group"
    >
      <For each={renderedSlots()} keyed={(slot) => slot.key}>
        {(slot, slotIndex) => (
          <div
            class="ds-image-board-reorder-slot"
            data-drag-state={reorder.getSlotDragState(slot().image)}
            data-draggable={slot().image !== null && reorder.canDragImages() ? "true" : undefined}
            data-slot-index={slotIndex()}
            onDragStart={(event) => event.preventDefault()}
            onPointerCancel={reorder.handlePointerCancel}
            onPointerDown={(event) => reorder.handlePointerDown(event, slotIndex())}
            onPointerMove={reorder.handlePointerMove}
            onPointerUp={reorder.handlePointerEnd}
            onTouchCancel={reorder.handleTouchCancel}
            onTouchEnd={reorder.handleTouchEnd}
            onTouchMove={reorder.handleTouchMove}
            onTouchStart={(event) => reorder.handleTouchStart(event, slotIndex())}
            style={{ opacity: reorder.getSlotDragState(slot().image) === undefined ? 1 : 0 }}
          >
            <Show when={slot().image !== null && reorder.canReorder()}>
              <div class="ds-image-board-keyboard-actions">
                <button
                  aria-label={`Move image in slot ${slotIndex() + 1} backward`}
                  class="ds-image-board-keyboard-action"
                  disabled={slotIndex() === 0}
                  onClick={() => reorder.moveImageWithKeyboard(slotIndex(), slotIndex() - 1)}
                  type="button"
                >
                  <span aria-hidden="true">{"<"}</span>
                </button>
                <button
                  aria-label={`Move image in slot ${slotIndex() + 1} forward`}
                  class="ds-image-board-keyboard-action"
                  disabled={slotIndex() === BOARD_SLOT_COUNT - 1}
                  onClick={() => reorder.moveImageWithKeyboard(slotIndex(), slotIndex() + 1)}
                  type="button"
                >
                  <span aria-hidden="true">{">"}</span>
                </button>
              </div>
            </Show>
            <ImageSlot
              accept={props.accept}
              disabled={props.disabled}
              image={slot().image}
              onImageSelect={props.onImageSelect}
              slotIndex={slotIndex()}
            />
          </div>
        )}
      </For>
      <Show when={reorder.dragPhase()}>
        <span aria-live="polite" class="ds-visually-hidden">
          Moving image
        </span>
      </Show>
      <Show when={reorder.dragOverlay()}>
        {(overlay) => (
          <div
            aria-hidden="true"
            class="ds-image-board-drag-overlay"
            style={{
              height: `${overlay().height}px`,
              transform: overlay().transform,
              width: `${overlay().width}px`,
            }}
          >
            <ImageSlot disabled image={overlay().image} slotIndex={overlay().slotIndex} />
          </div>
        )}
      </Show>
    </div>
  );
}

function getBoardSlotKey(image: BoardSlot, slotIndex: number): string {
  return image === null ? `empty-${slotIndex}` : `image-${image.id}`;
}
