import type { JSX } from "@solidjs/web";
import { createMemo, createSignal, Show } from "solid-js";
import type { AppState, BoardSlot, ColorDeterminedAppState, Image } from "../domain/appState";
import { composeBoardImage } from "../domain/boardExport";
import { BOARD_IMAGE_FILE_ACCEPT, createBoardImageFromFile } from "../domain/boardImages";
import type { ManualBoardDownload } from "../domain/imageBoard";
import {
  DownloadBottomSheet,
  ImageBoard,
  InfoButton,
  InfoPopup,
  PageLogo,
  type ImageBoardDragStatus,
} from "../components";
import { designTokens } from "../designSystem/tokens";
import { useBrowserChromeTheme } from "../hooks/useBrowserChromeTheme";
import {
  useImageBoardController,
  type BoardExportDescriptor,
  type CreateImageFromFile,
  type ExportBoardImage,
  type SaveBoardState,
  type TriggerBoardDownload,
} from "../hooks/useImageBoardController";
import { triggerBoardDownload } from "./boardDownload";
import { ColorHuntingInfoPopup } from "./ColorHuntingInfoPopup";
import "../designSystem/styles.css";
import "./ImageBoardPage.css";

export type {
  BoardExportDescriptor,
  CreateImageFromFile,
  ExportBoardImage,
  SaveBoardState,
  TriggerBoardDownload,
} from "../hooks/useImageBoardController";

export type ImageBoardPageProps = {
  createImageFromFile?: CreateImageFromFile;
  exportBoardImage?: ExportBoardImage;
  onBoardChange?: (state: ColorDeterminedAppState) => void;
  onResetFlow?: (state: ColorDeterminedAppState) => void;
  saveBoardState?: SaveBoardState;
  state: AppState;
  triggerDownload?: TriggerBoardDownload;
};

export function ImageBoardPage(props: ImageBoardPageProps) {
  let removeDropTargetElement: HTMLDivElement | undefined;
  const [dragStatus, setDragStatus] = createSignal<ImageBoardDragStatus>({
    active: false,
    overRemoveTarget: false,
  });
  const controller = useImageBoardController({
    get createImageFromFile() {
      return props.createImageFromFile ?? defaultCreateImageFromFile;
    },
    get exportBoardImage() {
      return props.exportBoardImage ?? defaultExportBoardImage;
    },
    get onBoardChange() {
      return props.onBoardChange;
    },
    get saveBoardState() {
      return props.saveBoardState ?? noopSaveBoardState;
    },
    get state() {
      return props.state;
    },
    get triggerDownload() {
      return props.triggerDownload ?? triggerBoardDownload;
    },
  });
  const isDownloading = () => controller.downloadStatus() === "loading";

  useBrowserChromeTheme(() => controller.currentState()?.color.hex ?? null);

  return (
    <Show when={controller.currentState()}>
      {(currentState) => (
        <main
          aria-labelledby="image-board-title"
          class="ds-mobile-app-page image-board-page"
          style={createPageStyle(currentState().color.hex, controller.themeTextColor())}
        >
          <section class="ds-mobile-app-frame image-board-shell">
            <header class="image-board-header">
              <PageLogo
                as="button"
                aria-label="Choose current color again"
                class="image-board-logo"
                onClick={() => props.onResetFlow?.(currentState())}
              />
              <h1 class="image-board-title" id="image-board-title">
                {controller.colorLabel()}
              </h1>
              <InfoButton
                class="image-board-info-button"
                label="컬러헌팅 정보 열기"
                onClick={controller.openInfo}
              />
            </header>

            <div class="image-board-content">
              <ImageBoard
                accept={BOARD_IMAGE_FILE_ACCEPT}
                class="image-board-grid"
                disabled={controller.isBoardBusy()}
                getRemoveDropTargetRect={() =>
                  removeDropTargetElement?.getBoundingClientRect() ?? null
                }
                images={currentState().images}
                onDragStatusChange={setDragStatus}
                onImageSelect={(slotIndex, file) => void controller.selectImage(slotIndex, file)}
                onRemoveImage={controller.removeSelectedImage}
                onReorderImages={controller.reorderImages}
                variant="poster"
              />
              <Show when={controller.boardError()}>
                {(boardError) => (
                  <p class="image-board-error" role="alert">
                    {boardError()}
                  </p>
                )}
              </Show>
            </div>

            <footer class="image-board-footer">
              <div
                class="image-board-download-motion"
                ref={(element) => (removeDropTargetElement = element)}
                style={{ opacity: isDownloading() ? 0.72 : 1 }}
              >
                <DownloadBottomSheet
                  buttonProps={{
                    "aria-label": isDownloading() ? "보드 이미지 다운로드 준비 중" : "DOWNLOAD",
                    onClick: () => void controller.downloadBoard(),
                    status: isDownloading() ? "loading" : "idle",
                  }}
                  disabled={controller.isSavingBoard()}
                  mode={dragStatus().active ? "remove" : "download"}
                  removeTargetActive={dragStatus().overRemoveTarget}
                  state={controller.downloadSheetState()}
                />
              </div>
            </footer>
          </section>

          <ColorHuntingInfoPopup onClose={controller.closeInfo} open={controller.isInfoOpen()} />
          <BoardManualSaveDialog
            manualDownload={controller.manualDownload()}
            onClose={controller.closeManualDownload}
          />
        </main>
      )}
    </Show>
  );
}

type BoardManualSaveDialogProps = {
  manualDownload: ManualBoardDownload | null;
  onClose: () => void;
};

function BoardManualSaveDialog(props: BoardManualSaveDialogProps) {
  // The dialog keeps its content while it fades out after the download is cleared.
  const shownDownload = createMemo<ManualBoardDownload | null>(
    (previous) => props.manualDownload ?? previous ?? null,
  );

  return (
    <InfoPopup
      class="image-board-manual-save-dialog"
      closeLabel="저장 안내 닫기"
      onClose={() => props.onClose()}
      open={props.manualDownload !== null}
      title="보드 이미지 저장"
    >
      <Show when={shownDownload()}>
        {(download) => (
          <div class="image-board-manual-save-content">
            <img
              alt="저장할 보드 이미지"
              class="image-board-manual-save-preview"
              src={download().objectUrl}
            />
            <p class="image-board-manual-save-message">이미지를 길게 눌러 저장하세요.</p>
            <a
              class="image-board-manual-save-link ds-pixel-corner"
              download={download().fileName}
              href={download().objectUrl}
              rel="noopener noreferrer"
              target="_blank"
            >
              이미지 열기
            </a>
          </div>
        )}
      </Show>
    </InfoPopup>
  );
}

function createPageStyle(themeColor: string, themeTextColor: string): JSX.CSSProperties {
  return {
    "--ds-mobile-app-page-background": themeColor,
    "--ds-page-logo-height": designTokens.component.pageLogo.height,
    "--ds-page-logo-width": designTokens.component.pageLogo.width,
    "--image-board-theme-color": themeColor,
    "--image-board-theme-text-color": themeTextColor,
  };
}

async function defaultCreateImageFromFile(file: File): Promise<Image> {
  return await createBoardImageFromFile(file);
}

async function defaultExportBoardImage(
  images: readonly BoardSlot[],
  _descriptor: BoardExportDescriptor,
): Promise<Blob> {
  return await composeBoardImage(images);
}

async function noopSaveBoardState() {}
