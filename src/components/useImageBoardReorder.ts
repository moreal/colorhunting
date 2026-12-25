import { createEffect, createMemo, createSignal, onSettled } from "solid-js";
import { BOARD_SLOT_COUNT, moveBoardSlot, type BoardSlot, type Image } from "../domain/appState";
import { MOTION_DURATION_MS, prefersReducedMotion } from "../motion/animateElement";

export type ReorderImages = (
  fromIndex: number,
  toIndex: number,
) => boolean | Promise<boolean> | Promise<void> | void;
export type RemoveImage = (slotIndex: number) => boolean | Promise<boolean> | Promise<void> | void;
export type ImageBoardDragStatus = {
  active: boolean;
  overRemoveTarget: boolean;
};
export type ImageBoardRemoveDropTargetRect = Pick<
  DOMRect,
  "bottom" | "height" | "left" | "right" | "top" | "width"
>;

type UseImageBoardReorderOptions = {
  disabled?: boolean;
  getRemoveDropTargetRect?: () => ImageBoardRemoveDropTargetRect | null;
  images: readonly BoardSlot[];
  onDragStatusChange?: (status: ImageBoardDragStatus) => void;
  onRemoveImage?: RemoveImage;
  onReorderImages?: ReorderImages;
};

type Point = {
  x: number;
  y: number;
};

type Rect = {
  bottom: number;
  height: number;
  left: number;
  right: number;
  top: number;
  width: number;
};

type DragInput = "pointer" | "touch";
type DragPhase = "dragging" | "returning" | "settling";

type DragState = {
  dropIndex: number | null;
  image: Image;
  imageId: string;
  input: DragInput;
  isOverRemoveTarget: boolean;
  originIndex: number;
  phase: DragPhase;
  pointer: Point;
  pointerId: number;
  pointerOffset: Point;
  slotRects: Rect[];
};

type PressCandidate = {
  element: HTMLElement | null;
  input: DragInput;
  pointerId: number;
  startPoint: Point;
  timerId: number;
};

type TrackedTouch = {
  readonly clientX: number;
  readonly clientY: number;
  readonly identifier: number;
};

type TouchCollection = {
  readonly length: number;
  item?: (index: number) => TrackedTouch | null;
  readonly [index: number]: TrackedTouch | undefined;
};

const LONG_PRESS_REORDER_DELAY_MS = 260;
const POINTER_MOVE_CANCEL_DISTANCE = 14;

export const BOARD_SLOT_SELECTOR = ".ds-image-board-reorder-slot[data-slot-index]";

type SlotEvent<E extends UIEvent> = E & { currentTarget: HTMLDivElement };

export function useImageBoardReorder(
  options: UseImageBoardReorderOptions,
  getBoardElement: () => HTMLDivElement | undefined,
) {
  // Pointer events can arrive before signals settle, so gestures read this value directly.
  let currentDrag: DragState | null = null;
  let pressCandidate: PressCandidate | null = null;
  let returnTimerId: number | null = null;
  const slots = createMemo(() => createBoardSlots(options.images));
  const [dragState, setDragState] = createSignal<DragState | null>(null);
  const [previewSlots, setPreviewSlots] = createSignal<BoardSlot[]>([]);
  const canRemoveImages = () =>
    options.onRemoveImage !== undefined &&
    options.getRemoveDropTargetRect !== undefined &&
    !options.disabled;
  const canReorder = () => options.onReorderImages !== undefined && !options.disabled;
  const canDragImages = () => canReorder() || canRemoveImages();
  const isReordering = createMemo(() => dragState() !== null);
  const renderedSlots = createMemo(() => (isReordering() ? previewSlots() : slots()));
  const dragPhase = createMemo(() => dragState()?.phase);
  const draggedImageId = createMemo(() => dragState()?.imageId);
  const activeInput = createMemo(() =>
    dragPhase() === "dragging" ? dragState()?.input : undefined,
  );
  const dragOverlay = createMemo(() => {
    const state = dragState();

    return state === null ? null : createDragOverlay(state);
  });

  function setNextDragState(nextState: DragState | null) {
    const previousStatus = getDragStatus(currentDrag);
    const nextStatus = getDragStatus(nextState);

    currentDrag = nextState;
    setDragState(nextState);

    if (
      previousStatus.active !== nextStatus.active ||
      previousStatus.overRemoveTarget !== nextStatus.overRemoveTarget
    ) {
      options.onDragStatusChange?.(nextStatus);
    }
  }

  onSettled(() => () => {
    clearPressCandidate();
    clearReturnTimer();
  });

  function clearDragAfterSettle() {
    clearReturnTimer();

    returnTimerId = window.setTimeout(
      () => {
        setNextDragState(null);
      },
      prefersReducedMotion() ? 0 : MOTION_DURATION_MS,
    );
  }

  function returnDragToOrigin(state: DragState) {
    const originRect = state.slotRects[state.originIndex];

    if (originRect === undefined) {
      setNextDragState(null);
      return;
    }

    setPreviewSlots(slots());
    setNextDragState({
      ...state,
      dropIndex: state.originIndex,
      isOverRemoveTarget: false,
      phase: "returning",
      pointer: getPointForSlot(originRect, state.pointerOffset),
    });
    clearDragAfterSettle();
  }

  function moveActiveDrag(input: DragInput, pointerId: number, point: Point) {
    const state = currentDrag;

    if (
      state === null ||
      state.input !== input ||
      state.pointerId !== pointerId ||
      state.phase !== "dragging"
    ) {
      return false;
    }

    if (canRemoveImages() && isPointInRemoveDropTarget(point, options.getRemoveDropTargetRect)) {
      setPreviewSlots(slots());
      setNextDragState({
        ...state,
        dropIndex: null,
        isOverRemoveTarget: true,
        pointer: point,
      });
      return true;
    }

    if (!canReorder()) {
      setPreviewSlots(slots());
      setNextDragState({
        ...state,
        dropIndex: null,
        isOverRemoveTarget: false,
        pointer: point,
      });
      return true;
    }

    const dropIndex = getSlotIndexAtPoint(point, state.slotRects);

    if (dropIndex === null) {
      setPreviewSlots(slots());
      setNextDragState({ ...state, dropIndex, isOverRemoveTarget: false, pointer: point });
      return true;
    }

    if (dropIndex === state.dropIndex && !state.isOverRemoveTarget) {
      setNextDragState({ ...state, pointer: point });
      return true;
    }

    const nextSlots = moveBoardSlot(slots(), state.originIndex, dropIndex);

    if (nextSlots === null) {
      setPreviewSlots(slots());
      setNextDragState({
        ...state,
        dropIndex: null,
        isOverRemoveTarget: false,
        pointer: point,
      });
      return true;
    }

    setPreviewSlots(nextSlots);
    setNextDragState({
      ...state,
      dropIndex,
      isOverRemoveTarget: false,
      pointer: point,
    });
    return true;
  }

  function finishActiveDrag(input: DragInput, pointerId: number, point: Point) {
    const state = currentDrag;

    if (
      state === null ||
      state.input !== input ||
      state.pointerId !== pointerId ||
      state.phase !== "dragging"
    ) {
      return false;
    }

    if (canRemoveImages() && isPointInRemoveDropTarget(point, options.getRemoveDropTargetRect)) {
      setPreviewSlots(slots());
      setNextDragState({
        ...state,
        dropIndex: null,
        isOverRemoveTarget: true,
        phase: "settling",
        pointer: point,
      });

      void commitRemove(state, options.onRemoveImage, returnDragToOrigin, clearDragAfterSettle);
      return true;
    }

    if (!canReorder()) {
      returnDragToOrigin(state);
      return true;
    }

    if (state.dropIndex === null || state.dropIndex === state.originIndex) {
      returnDragToOrigin(state);
      return true;
    }

    const targetRect = state.slotRects[state.dropIndex];

    if (targetRect === undefined) {
      returnDragToOrigin(state);
      return true;
    }

    setNextDragState({
      ...state,
      phase: "settling",
      pointer: getPointForSlot(targetRect, state.pointerOffset),
    });

    void commitReorder(state, options.onReorderImages, returnDragToOrigin, clearDragAfterSettle);
    return true;
  }

  function cancelActiveDrag(input: DragInput, pointerId: number) {
    const state = currentDrag;

    if (
      state === null ||
      state.input !== input ||
      state.pointerId !== pointerId ||
      state.phase !== "dragging"
    ) {
      return false;
    }

    returnDragToOrigin(state);
    return true;
  }

  function beginDrag(slotIndex: number, input: DragInput, pointerId: number, pointer: Point) {
    const image = slots()[slotIndex];
    const slotRects = getCurrentSlotRects(getBoardElement());

    if (image === null || slotRects === null) {
      return false;
    }

    const originRect = slotRects[slotIndex];

    if (originRect === undefined) {
      return false;
    }

    const nextDragState: DragState = {
      dropIndex: slotIndex,
      image,
      imageId: image.id,
      input,
      isOverRemoveTarget: false,
      originIndex: slotIndex,
      phase: "dragging",
      pointer,
      pointerId,
      pointerOffset: {
        x: pointer.x - originRect.left,
        y: pointer.y - originRect.top,
      },
      slotRects,
    };

    setPreviewSlots(slots());
    setNextDragState(nextDragState);
    return true;
  }

  function handlePointerDown(event: SlotEvent<PointerEvent>, slotIndex: number) {
    if (
      event.pointerType === "touch" ||
      options.disabled ||
      !canDragImages() ||
      event.button !== 0 ||
      isInteractiveElement(event.target) ||
      slots()[slotIndex] === null
    ) {
      return;
    }

    clearPressCandidate();
    clearReturnTimer();

    const startPoint = getEventPoint(event);
    const element = event.currentTarget;

    capturePointer(element, event.pointerId);
    pressCandidate = {
      element,
      input: "pointer",
      pointerId: event.pointerId,
      startPoint,
      timerId: window.setTimeout(() => {
        const candidate = pressCandidate;

        if (
          candidate === null ||
          candidate.input !== "pointer" ||
          candidate.pointerId !== event.pointerId
        ) {
          return;
        }

        pressCandidate = null;
        if (!beginDrag(slotIndex, "pointer", event.pointerId, startPoint)) {
          releasePointerCapture(element, event.pointerId);
        }
      }, LONG_PRESS_REORDER_DELAY_MS),
    };
  }

  function handlePointerMove(event: SlotEvent<PointerEvent>) {
    const point = getEventPoint(event);
    const candidate = pressCandidate;

    if (
      candidate !== null &&
      candidate.input === "pointer" &&
      candidate.pointerId === event.pointerId &&
      getPointDistance(candidate.startPoint, point) > POINTER_MOVE_CANCEL_DISTANCE
    ) {
      clearPressCandidate();
      return;
    }

    const state = currentDrag;

    if (
      state === null ||
      state.input !== "pointer" ||
      state.pointerId !== event.pointerId ||
      state.phase !== "dragging"
    ) {
      return;
    }

    event.preventDefault();
    moveActiveDrag("pointer", event.pointerId, point);
  }

  function handlePointerEnd(event: SlotEvent<PointerEvent>) {
    const candidate = pressCandidate;

    if (
      candidate !== null &&
      candidate.input === "pointer" &&
      candidate.pointerId === event.pointerId
    ) {
      clearPressCandidate();
      return;
    }

    const state = currentDrag;

    if (state === null || state.input !== "pointer" || state.pointerId !== event.pointerId) {
      return;
    }

    releasePointerCapture(event.currentTarget, event.pointerId);
    finishActiveDrag("pointer", event.pointerId, getEventPoint(event));
  }

  function handlePointerCancel(event: SlotEvent<PointerEvent>) {
    const candidate = pressCandidate;

    if (
      candidate !== null &&
      candidate.input === "pointer" &&
      candidate.pointerId === event.pointerId
    ) {
      clearPressCandidate();
      return;
    }

    const state = currentDrag;

    if (state === null || state.input !== "pointer" || state.pointerId !== event.pointerId) {
      return;
    }

    releasePointerCapture(event.currentTarget, event.pointerId);
    cancelActiveDrag("pointer", event.pointerId);
  }

  function handleTouchStart(event: SlotEvent<TouchEvent>, slotIndex: number) {
    const touch = getFirstTouch(event.changedTouches);

    if (
      touch === null ||
      event.touches.length !== 1 ||
      options.disabled ||
      !canDragImages() ||
      isInteractiveElement(event.target) ||
      slots()[slotIndex] === null
    ) {
      return;
    }

    clearPressCandidate();
    clearReturnTimer();

    const pointerId = touch.identifier;
    const startPoint = getTouchPoint(touch);

    pressCandidate = {
      element: event.currentTarget,
      input: "touch",
      pointerId,
      startPoint,
      timerId: window.setTimeout(() => {
        const candidate = pressCandidate;

        if (
          candidate === null ||
          candidate.input !== "touch" ||
          candidate.pointerId !== pointerId
        ) {
          return;
        }

        pressCandidate = null;
        beginDrag(slotIndex, "touch", pointerId, startPoint);
      }, LONG_PRESS_REORDER_DELAY_MS),
    };
  }

  function handleTouchMove(event: SlotEvent<TouchEvent>) {
    const candidate = pressCandidate;

    if (candidate !== null && candidate.input === "touch") {
      const touch = getTouchByIdentifier(event.changedTouches, candidate.pointerId);

      if (touch === null) {
        return;
      }

      if (
        event.touches.length !== 1 ||
        getPointDistance(candidate.startPoint, getTouchPoint(touch)) > POINTER_MOVE_CANCEL_DISTANCE
      ) {
        clearPressCandidate();
      }
      return;
    }

    const state = currentDrag;

    if (state === null || state.input !== "touch" || state.phase !== "dragging") {
      return;
    }

    const touch = getTouchByIdentifier(event.changedTouches, state.pointerId);

    if (touch === null) {
      return;
    }

    event.preventDefault();
    moveActiveDrag("touch", state.pointerId, getTouchPoint(touch));
  }

  function handleTouchEnd(event: SlotEvent<TouchEvent>) {
    const candidate = pressCandidate;

    if (
      candidate !== null &&
      candidate.input === "touch" &&
      getTouchByIdentifier(event.changedTouches, candidate.pointerId) !== null
    ) {
      clearPressCandidate();
      return;
    }

    const state = currentDrag;

    if (state === null || state.input !== "touch") {
      return;
    }

    const touch = getTouchByIdentifier(event.changedTouches, state.pointerId);

    if (touch === null) {
      return;
    }

    event.preventDefault();
    finishActiveDrag("touch", state.pointerId, getTouchPoint(touch));
  }

  function handleTouchCancel(event: SlotEvent<TouchEvent>) {
    const candidate = pressCandidate;

    if (
      candidate !== null &&
      candidate.input === "touch" &&
      getTouchByIdentifier(event.changedTouches, candidate.pointerId) !== null
    ) {
      clearPressCandidate();
      return;
    }

    const state = currentDrag;

    if (state === null || state.input !== "touch") {
      return;
    }

    if (getTouchByIdentifier(event.changedTouches, state.pointerId) === null) {
      return;
    }

    event.preventDefault();
    cancelActiveDrag("touch", state.pointerId);
  }

  // Once a drag starts, the pointer may leave the slot that received the first event.
  createEffect(activeInput, (input) => {
    if (input === "pointer") {
      return trackWindowPointer();
    }

    if (input === "touch") {
      return trackWindowTouch();
    }
  });

  function trackWindowPointer() {
    function handleWindowPointerMove(event: PointerEvent) {
      if (moveActiveDrag("pointer", event.pointerId, getEventPoint(event))) {
        event.preventDefault();
      }
    }

    function handleWindowPointerEnd(event: PointerEvent) {
      if (finishActiveDrag("pointer", event.pointerId, getEventPoint(event))) {
        event.preventDefault();
      }
    }

    function handleWindowPointerCancel(event: PointerEvent) {
      if (cancelActiveDrag("pointer", event.pointerId)) {
        event.preventDefault();
      }
    }

    window.addEventListener("pointermove", handleWindowPointerMove, { passive: false });
    window.addEventListener("pointerup", handleWindowPointerEnd);
    window.addEventListener("pointercancel", handleWindowPointerCancel);

    return () => {
      window.removeEventListener("pointermove", handleWindowPointerMove);
      window.removeEventListener("pointerup", handleWindowPointerEnd);
      window.removeEventListener("pointercancel", handleWindowPointerCancel);
    };
  }

  function trackWindowTouch() {
    function getDraggingTouch(event: TouchEvent): TrackedTouch | null {
      return currentDrag === null
        ? null
        : getTouchByIdentifier(event.changedTouches, currentDrag.pointerId);
    }

    function handleWindowTouchMove(event: TouchEvent) {
      const touch = getDraggingTouch(event);

      if (touch !== null && moveActiveDrag("touch", touch.identifier, getTouchPoint(touch))) {
        event.preventDefault();
      }
    }

    function handleWindowTouchEnd(event: TouchEvent) {
      const touch = getDraggingTouch(event);

      if (touch !== null && finishActiveDrag("touch", touch.identifier, getTouchPoint(touch))) {
        event.preventDefault();
      }
    }

    function handleWindowTouchCancel(event: TouchEvent) {
      const touch = getDraggingTouch(event);

      if (touch !== null && cancelActiveDrag("touch", touch.identifier)) {
        event.preventDefault();
      }
    }

    window.addEventListener("touchmove", handleWindowTouchMove, { passive: false });
    window.addEventListener("touchend", handleWindowTouchEnd, { passive: false });
    window.addEventListener("touchcancel", handleWindowTouchCancel, { passive: false });

    return () => {
      window.removeEventListener("touchmove", handleWindowTouchMove);
      window.removeEventListener("touchend", handleWindowTouchEnd);
      window.removeEventListener("touchcancel", handleWindowTouchCancel);
    };
  }

  function moveImageWithKeyboard(fromIndex: number, toIndex: number) {
    if (!canReorder() || toIndex < 0 || toIndex >= BOARD_SLOT_COUNT) {
      return;
    }

    void options.onReorderImages?.(fromIndex, toIndex);
  }

  function getSlotDragState(image: BoardSlot): DragPhase | undefined {
    return image !== null && draggedImageId() === image.id ? dragPhase() : undefined;
  }

  function clearPressCandidate() {
    if (pressCandidate === null) {
      return;
    }

    window.clearTimeout(pressCandidate.timerId);
    if (pressCandidate.input === "pointer" && pressCandidate.element !== null) {
      releasePointerCapture(pressCandidate.element, pressCandidate.pointerId);
    }
    pressCandidate = null;
  }

  function clearReturnTimer() {
    if (returnTimerId === null) {
      return;
    }

    window.clearTimeout(returnTimerId);
    returnTimerId = null;
  }

  return {
    canReorder,
    canDragImages,
    dragOverlay,
    dragPhase,
    getSlotDragState,
    handlePointerCancel,
    handlePointerDown,
    handlePointerEnd,
    handlePointerMove,
    handleTouchCancel,
    handleTouchEnd,
    handleTouchMove,
    handleTouchStart,
    moveImageWithKeyboard,
    renderedSlots,
    slots,
  };
}

function createBoardSlots(images: readonly BoardSlot[]): BoardSlot[] {
  return Array.from({ length: BOARD_SLOT_COUNT }, (_, index) => images[index] ?? null);
}

async function commitReorder(
  state: DragState,
  onReorderImages: ReorderImages | undefined,
  returnDragToOrigin: (state: DragState) => void,
  clearDragAfterSettle: () => void,
) {
  let result: Awaited<ReturnType<ReorderImages>>;

  try {
    result = await onReorderImages?.(state.originIndex, state.dropIndex ?? state.originIndex);
  } catch {
    result = false;
  }

  if (result === false) {
    returnDragToOrigin(state);
    return;
  }

  clearDragAfterSettle();
}

async function commitRemove(
  state: DragState,
  onRemoveImage: RemoveImage | undefined,
  returnDragToOrigin: (state: DragState) => void,
  clearDragAfterSettle: () => void,
) {
  let result: Awaited<ReturnType<RemoveImage>>;

  try {
    result = await onRemoveImage?.(state.originIndex);
  } catch {
    result = false;
  }

  if (result === false) {
    returnDragToOrigin(state);
    return;
  }

  clearDragAfterSettle();
}

function getDragStatus(dragState: DragState | null): ImageBoardDragStatus {
  const active = dragState?.phase === "dragging";

  return { active, overRemoveTarget: active && dragState.isOverRemoveTarget };
}

function createDragOverlay(dragState: DragState) {
  const originRect = dragState.slotRects[dragState.originIndex];
  const x = dragState.pointer.x - dragState.pointerOffset.x;
  const y = dragState.pointer.y - dragState.pointerOffset.y;
  const scale = dragState.phase === "dragging" ? 1.03 : 1;

  return {
    height: originRect?.height ?? 0,
    image: dragState.image,
    slotIndex: dragState.originIndex,
    transform: `translate(${x}px, ${y}px) scale(${scale})`,
    width: originRect?.width ?? 0,
  };
}

function getEventPoint(event: { clientX: number; clientY: number }): Point {
  return {
    x: event.clientX,
    y: event.clientY,
  };
}

function getTouchPoint(touch: TrackedTouch): Point {
  return {
    x: touch.clientX,
    y: touch.clientY,
  };
}

function getPointDistance(first: Point, second: Point): number {
  return Math.hypot(first.x - second.x, first.y - second.y);
}

function getPointForSlot(rect: Rect, offset: Point): Point {
  return {
    x: rect.left + offset.x,
    y: rect.top + offset.y,
  };
}

function getSlotIndexAtPoint(point: Point, slotRects: readonly Rect[]): number | null {
  const slotIndex = slotRects.findIndex(
    (rect) =>
      point.x >= rect.left &&
      point.x <= rect.right &&
      point.y >= rect.top &&
      point.y <= rect.bottom,
  );

  return slotIndex === -1 ? null : slotIndex;
}

function isPointInRemoveDropTarget(
  point: Point,
  getRemoveDropTargetRect: (() => ImageBoardRemoveDropTargetRect | null) | undefined,
): boolean {
  const rect = getRemoveDropTargetRect?.();

  if (rect === undefined || rect === null) {
    return false;
  }

  return (
    point.x >= rect.left && point.x <= rect.right && point.y >= rect.top && point.y <= rect.bottom
  );
}

function getCurrentSlotRects(boardElement: HTMLDivElement | undefined): Rect[] | null {
  if (boardElement === undefined) {
    return null;
  }

  const slotRects: Array<Rect | null> = Array.from({ length: BOARD_SLOT_COUNT }, () => null);

  for (const slotElement of boardElement.querySelectorAll<HTMLElement>(BOARD_SLOT_SELECTOR)) {
    const slotIndex = Number(slotElement.dataset.slotIndex);

    if (!Number.isInteger(slotIndex) || slotIndex < 0 || slotIndex >= BOARD_SLOT_COUNT) {
      return null;
    }

    slotRects[slotIndex] = createRect(slotElement.getBoundingClientRect());
  }

  if (slotRects.some((rect) => rect === null)) {
    return null;
  }

  return slotRects as Rect[];
}

function createRect(rect: DOMRect): Rect {
  return {
    bottom: rect.bottom,
    height: rect.height,
    left: rect.left,
    right: rect.right,
    top: rect.top,
    width: rect.width,
  };
}

function getFirstTouch(touches: TouchCollection): TrackedTouch | null {
  return touches.item?.(0) ?? touches[0] ?? null;
}

function getTouchByIdentifier(touches: TouchCollection, identifier: number): TrackedTouch | null {
  for (let index = 0; index < touches.length; index += 1) {
    const touch = touches.item?.(index) ?? touches[index];

    if (touch !== undefined && touch.identifier === identifier) {
      return touch;
    }
  }

  return null;
}

function capturePointer(element: HTMLElement, pointerId: number) {
  try {
    element.setPointerCapture?.(pointerId);
  } catch {
    // Pointer capture can fail if the browser has already ended the pointer stream.
  }
}

function releasePointerCapture(element: HTMLElement, pointerId: number) {
  try {
    element.releasePointerCapture?.(pointerId);
  } catch {
    // Ignore stale pointer ids; cleanup should not alter the gesture outcome.
  }
}

function isInteractiveElement(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest("button, input, label, a") !== null;
}
