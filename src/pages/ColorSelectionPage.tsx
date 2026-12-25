import type { JSX } from "@solidjs/web";
import { Show } from "solid-js";
import type { ColorDeterminedAppState } from "../domain/appState";
import type { ColorSelectionOption, PickColorOption } from "../domain/colorSelection";
import { ColorCard, ConfirmButton, InfoButton, PageLogo, ResetButton } from "../components";
import { designTokens } from "../designSystem/tokens";
import { useColorSelectionController } from "../hooks/useColorSelectionController";
import {
  DEFAULT_BROWSER_CHROME_COLOR,
  useBrowserChromeTheme,
} from "../hooks/useBrowserChromeTheme";
import { animateElement } from "../motion/animateElement";
import { createPresence } from "../motion/createPresence";
import { ColorHuntingInfoPopup } from "./ColorHuntingInfoPopup";
import "../designSystem/styles.css";
import "./ColorSelectionPage.css";

export {
  COLOR_SELECTION_OPTIONS,
  pickRandomColorOption,
  type ColorSelectionOption,
  type PickColorOption,
} from "../domain/colorSelection";

export type ColorSelectionPageProps = {
  initialColor?: ColorSelectionOption;
  onColorConfirmed?: (state: ColorDeterminedAppState) => void;
  pickColorOption?: PickColorOption;
  saveConfirmedState?: (state: ColorDeterminedAppState) => Promise<void> | void;
};

const CARD_FLIP_DURATION_MS = designTokens.component.colorSelection.cardFlipDurationSeconds * 1000;
const CARD_VISIBLE = { opacity: "1", transform: "rotateY(0deg)" };
const CARD_ENTERING = { opacity: "0", transform: "rotateY(90deg)" };
const CARD_HIDDEN = { opacity: "0", transform: "rotateY(-90deg)" };

export function ColorSelectionPage(props: ColorSelectionPageProps) {
  const controller = useColorSelectionController(props);
  const selectedHex = () => controller.selectedColor().color.hex;

  useBrowserChromeTheme(() => DEFAULT_BROWSER_CHROME_COLOR);

  return (
    <main
      aria-labelledby="color-selection-title"
      class="ds-mobile-app-page color-selection-page"
      style={COLOR_SELECTION_PAGE_STYLE}
    >
      <section class="ds-mobile-app-frame color-selection-panel">
        <header class="color-selection-header">
          <PageLogo class="color-selection-logo" inert />
          <InfoButton
            class="color-selection-info-button"
            label="컬러헌팅 정보 열기"
            onClick={controller.openInfo}
          />
        </header>

        <div class="color-selection-content">
          <h1 class="ds-visually-hidden" id="color-selection-title">
            Colorhunting color selection
          </h1>
          <p class="color-selection-copy">
            오늘의 컬러를 발견하고
            <br />
            사진으로 기록해보세요!
          </p>

          <FlippingColorCard option={controller.selectedColor()} />

          <div class="color-selection-actions">
            <ResetButton
              disabled={controller.isConfirming()}
              label="Reset"
              onClick={controller.resetColor}
            />
            <ConfirmButton
              class="color-selection-confirm"
              color={selectedHex()}
              disabled={controller.isConfirming()}
              label={controller.isConfirming() ? "Saving" : "Confirm"}
              onClick={() => void controller.confirmColor()}
              style={{ color: controller.confirmTextColor() }}
            />
          </div>

          <Show when={controller.saveError()}>
            {(saveError) => (
              <p class="color-selection-error" role="alert">
                {saveError()}
              </p>
            )}
          </Show>
        </div>
      </section>

      <ColorHuntingInfoPopup onClose={controller.closeInfo} open={controller.isInfoOpen()} />
    </main>
  );
}

function FlippingColorCard(props: { option: ColorSelectionOption }) {
  let cardElement: HTMLDivElement | undefined;
  const shownOption = createPresence(() => props.option, {
    enter: (isReturning) => {
      if (cardElement !== undefined) {
        void animateElement(cardElement, {
          durationMs: CARD_FLIP_DURATION_MS,
          from: isReturning ? undefined : CARD_ENTERING,
          to: CARD_VISIBLE,
        });
      }
    },
    exit: () =>
      cardElement &&
      animateElement(cardElement, { durationMs: CARD_FLIP_DURATION_MS, to: CARD_HIDDEN }),
    getKey: (option) => option.color.hex,
  });

  return (
    <div class="color-selection-card-motion" ref={(element) => (cardElement = element)}>
      <ColorCard color={shownOption().color} title={shownOption().label} />
    </div>
  );
}

type ColorSelectionPageStyle = JSX.CSSProperties & {
  "--color-selection-action-gap": string;
  "--color-selection-content-gap": string;
  "--color-selection-content-top-gap": string;
  "--color-selection-copy-font-size": string;
  "--color-selection-copy-line-height": string;
  "--color-selection-info-button-right": string;
  "--color-selection-info-button-top": string;
  "--color-selection-panel-min-height": string;
  "--color-selection-panel-padding-bottom": string;
  "--color-selection-panel-padding-top": string;
  "--color-selection-panel-padding-x": string;
  "--color-selection-panel-width": string;
  "--ds-mobile-app-page-background": string;
  "--ds-page-logo-height": string;
  "--ds-page-logo-width": string;
};

const COLOR_SELECTION_PAGE_STYLE: ColorSelectionPageStyle = {
  "--color-selection-action-gap": designTokens.component.colorSelection.actionGap,
  "--color-selection-content-gap": designTokens.component.colorSelection.contentGap,
  "--color-selection-content-top-gap": designTokens.component.colorSelection.contentTopGap,
  "--color-selection-copy-font-size": designTokens.component.colorSelection.copyFontSize,
  "--color-selection-copy-line-height": designTokens.component.colorSelection.copyLineHeight,
  "--color-selection-info-button-right": designTokens.component.colorSelection.infoButtonRight,
  "--color-selection-info-button-top": designTokens.component.colorSelection.infoButtonTop,
  "--color-selection-panel-min-height": designTokens.component.colorSelection.panelMinHeight,
  "--color-selection-panel-padding-bottom":
    designTokens.component.colorSelection.panelPaddingBottom,
  "--color-selection-panel-padding-top": designTokens.component.colorSelection.panelPaddingTop,
  "--color-selection-panel-padding-x": designTokens.component.colorSelection.panelPaddingX,
  "--color-selection-panel-width": designTokens.component.colorSelection.panelWidth,
  "--ds-mobile-app-page-background": DEFAULT_BROWSER_CHROME_COLOR,
  "--ds-page-logo-height": designTokens.component.pageLogo.height,
  "--ds-page-logo-width": designTokens.component.pageLogo.width,
};
