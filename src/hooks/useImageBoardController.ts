import { createEffect, createMemo, createSignal } from "solid-js";
import {
  addImage,
  removeImage,
  reorderBoardImages,
  type AppState,
  type BoardSlot,
  type ColorDeterminedAppState,
  type Image,
} from "../domain/appState";
import {
  COLOR_HUNTING_COLOR_HEX,
  getColorHuntingThemeTextColor,
} from "../domain/colorHuntingTheme";
import { BoardImageFileSizeError, MAX_BOARD_IMAGE_FILE_SIZE_LABEL } from "../domain/boardImages";
import {
  countFilledBoardImages,
  createBoardDownloadFileName,
  getColorDeterminedState,
  getColorLabel,
  getImageBoardDownloadState,
  hasEnoughBoardImages,
  isManualBoardDownloadResult,
  type BoardDownloadResult,
  type BoardDownloadStatus,
  type ManualBoardDownload,
} from "../domain/imageBoard";

export type CreateImageFromFile = (file: File, slotIndex: number) => Promise<Image>;
export type SaveBoardState = (state: ColorDeterminedAppState) => Promise<void> | void;
export type BoardExportDescriptor = {
  color: string;
  colorLabel: string;
};
export type ExportBoardImage = (
  images: readonly BoardSlot[],
  descriptor: BoardExportDescriptor,
) => Promise<Blob>;
export type TriggerBoardDownload = (
  blob: Blob,
  fileName: string,
) => BoardDownloadResult | Promise<BoardDownloadResult | void> | void;

export type ImageBoardControllerOptions = {
  createImageFromFile: CreateImageFromFile;
  exportBoardImage: ExportBoardImage;
  onBoardChange?: (state: ColorDeterminedAppState) => void;
  saveBoardState: SaveBoardState;
  state: AppState;
  triggerDownload: TriggerBoardDownload;
};

type ImageBoardInteractionState = {
  boardError: string | null;
  downloadStatus: BoardDownloadStatus;
  manualDownload: ManualBoardDownload | null;
  isInfoOpen: boolean;
  isSavingBoard: boolean;
};

type ImageBoardAction =
  | { type: "boardStateChanged" }
  | { type: "downloadCompleted" }
  | { type: "downloadFailed"; error: string }
  | { manualDownload: ManualBoardDownload; type: "downloadManualSaveReady" }
  | { type: "downloadManualSaveClosed" }
  | { type: "downloadStarted" }
  | { type: "infoClosed" }
  | { type: "infoOpened" }
  | { type: "saveFailed"; error: string }
  | { type: "saveStarted" }
  | { type: "saveSucceeded" };

const ADD_IMAGE_ERROR =
  "이미지를 추가하지 못했어요. PNG, JPG, WebP, HEIF/HEIC 파일을 사용해주세요.";
const ADD_IMAGE_FILE_SIZE_ERROR = `이미지 파일이 너무 커요. ${MAX_BOARD_IMAGE_FILE_SIZE_LABEL} 이하의 이미지를 선택해주세요.`;
const REMOVE_IMAGE_ERROR = "이미지를 삭제하지 못했어요. 다시 시도해주세요.";
const REORDER_IMAGE_ERROR = "이미지 위치를 바꾸지 못했어요. 다시 시도해주세요.";
const DOWNLOAD_ERROR = "보드 이미지를 만들지 못했어요. 다시 시도해주세요.";

const INITIAL_IMAGE_BOARD_INTERACTION_STATE: ImageBoardInteractionState = {
  boardError: null,
  downloadStatus: "idle",
  manualDownload: null,
  isInfoOpen: false,
  isSavingBoard: false,
};

export function useImageBoardController(options: ImageBoardControllerOptions) {
  const currentState = createMemo(() => getColorDeterminedState(options.state));
  const [interactionState, setInteractionState] = createSignal<ImageBoardInteractionState>(
    INITIAL_IMAGE_BOARD_INTERACTION_STATE,
  );
  const manualDownload = createMemo(() => interactionState().manualDownload);
  const colorLabel = createMemo(() => getColorLabel(currentState()?.color.hex));
  const filledImageCount = createMemo(() => {
    const state = currentState();

    return state === null ? 0 : countFilledBoardImages(state.images);
  });
  const isBoardBusy = () =>
    interactionState().isSavingBoard || interactionState().downloadStatus === "loading";

  function dispatch(action: ImageBoardAction) {
    setInteractionState((state) => imageBoardInteractionReducer(state, action));
  }

  createEffect(
    () => options.state,
    () => dispatch({ type: "boardStateChanged" }),
    { defer: true },
  );

  createEffect(manualDownload, (download) => {
    if (download !== null) {
      return () => URL.revokeObjectURL(download.objectUrl);
    }
  });

  async function persistNextState(nextState: ColorDeterminedAppState) {
    await options.saveBoardState(nextState);
    options.onBoardChange?.(nextState);
  }

  async function selectImage(slotIndex: number, file: File) {
    const boardState = currentState();

    if (boardState === null || isBoardBusy()) {
      return;
    }

    dispatch({ type: "saveStarted" });

    try {
      const image = await options.createImageFromFile(file, slotIndex);
      const nextState = addImage(boardState, slotIndex, image);

      if (nextState.state !== "COLOR_DETERMINED") {
        throw new Error("Image slot update did not produce a board state.");
      }

      await persistNextState(nextState);
      dispatch({ type: "saveSucceeded" });
    } catch (error) {
      dispatch({ error: getAddImageErrorMessage(error), type: "saveFailed" });
    }
  }

  async function removeSelectedImage(slotIndex: number) {
    const boardState = currentState();

    if (boardState === null || isBoardBusy()) {
      return false;
    }

    dispatch({ type: "saveStarted" });

    try {
      const nextState = removeImage(boardState, slotIndex);

      if (nextState.state !== "COLOR_DETERMINED") {
        throw new Error("Image removal did not produce a board state.");
      }

      await persistNextState(nextState);
      dispatch({ type: "saveSucceeded" });
      return true;
    } catch {
      dispatch({ error: REMOVE_IMAGE_ERROR, type: "saveFailed" });
      return false;
    }
  }

  async function reorderImages(fromIndex: number, toIndex: number) {
    const boardState = currentState();

    if (
      boardState === null ||
      isBoardBusy() ||
      fromIndex === toIndex ||
      boardState.images[fromIndex] === null
    ) {
      return false;
    }

    const nextState = reorderBoardImages(boardState, fromIndex, toIndex);

    if (nextState === boardState || nextState.state !== "COLOR_DETERMINED") {
      return false;
    }

    dispatch({ type: "saveStarted" });

    try {
      await persistNextState(nextState);
      dispatch({ type: "saveSucceeded" });
      return true;
    } catch {
      dispatch({ error: REORDER_IMAGE_ERROR, type: "saveFailed" });
      return false;
    }
  }

  async function downloadBoard() {
    const boardState = currentState();

    if (boardState === null || !hasEnoughBoardImages(filledImageCount()) || isBoardBusy()) {
      return;
    }

    dispatch({ type: "downloadStarted" });

    try {
      const blob = await options.exportBoardImage(boardState.images, {
        color: boardState.color.hex,
        colorLabel: colorLabel(),
      });
      const downloadResult = await options.triggerDownload(
        blob,
        createBoardDownloadFileName(colorLabel()),
      );

      if (isManualBoardDownloadResult(downloadResult)) {
        dispatch({ manualDownload: downloadResult, type: "downloadManualSaveReady" });
        return;
      }

      dispatch({ type: "downloadCompleted" });
    } catch {
      dispatch({ error: DOWNLOAD_ERROR, type: "downloadFailed" });
    }
  }

  return {
    boardError: () => interactionState().boardError,
    closeInfo: () => dispatch({ type: "infoClosed" }),
    closeManualDownload: () => dispatch({ type: "downloadManualSaveClosed" }),
    colorLabel,
    currentState,
    downloadBoard,
    downloadSheetState: () =>
      getImageBoardDownloadState(filledImageCount(), interactionState().downloadStatus),
    downloadStatus: () => interactionState().downloadStatus,
    isBoardBusy,
    isInfoOpen: () => interactionState().isInfoOpen,
    isSavingBoard: () => interactionState().isSavingBoard,
    manualDownload,
    openInfo: () => dispatch({ type: "infoOpened" }),
    removeSelectedImage,
    reorderImages,
    selectImage,
    themeTextColor: () =>
      getColorHuntingThemeTextColor(currentState()?.color.hex ?? COLOR_HUNTING_COLOR_HEX.red),
  };
}

function imageBoardInteractionReducer(
  state: ImageBoardInteractionState,
  action: ImageBoardAction,
): ImageBoardInteractionState {
  switch (action.type) {
    case "boardStateChanged":
      return {
        ...state,
        boardError: null,
        downloadStatus: "idle",
        manualDownload: null,
      };
    case "downloadCompleted":
      return {
        ...state,
        boardError: null,
        downloadStatus: "completed",
        manualDownload: null,
      };
    case "downloadFailed":
      return {
        ...state,
        boardError: action.error,
        downloadStatus: "idle",
        manualDownload: null,
      };
    case "downloadManualSaveClosed":
      return {
        ...state,
        manualDownload: null,
      };
    case "downloadManualSaveReady":
      return {
        ...state,
        boardError: null,
        downloadStatus: "manualSaveReady",
        manualDownload: action.manualDownload,
      };
    case "downloadStarted":
      return {
        ...state,
        boardError: null,
        downloadStatus: "loading",
        manualDownload: null,
      };
    case "infoClosed":
      return {
        ...state,
        isInfoOpen: false,
      };
    case "infoOpened":
      return {
        ...state,
        isInfoOpen: true,
      };
    case "saveFailed":
      return {
        ...state,
        boardError: action.error,
        isSavingBoard: false,
      };
    case "saveStarted":
      return {
        ...state,
        boardError: null,
        isSavingBoard: true,
      };
    case "saveSucceeded":
      return {
        ...state,
        boardError: null,
        downloadStatus: "idle",
        isSavingBoard: false,
        manualDownload: null,
      };
  }
}

function getAddImageErrorMessage(error: unknown): string {
  if (isBoardImageFileSizeError(error)) {
    return ADD_IMAGE_FILE_SIZE_ERROR;
  }

  return ADD_IMAGE_ERROR;
}

function isBoardImageFileSizeError(error: unknown): boolean {
  return (
    error instanceof BoardImageFileSizeError ||
    (error instanceof Error && error.name === "BoardImageFileSizeError")
  );
}
