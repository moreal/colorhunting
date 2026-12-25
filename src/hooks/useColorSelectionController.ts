import { createSignal, untrack } from "solid-js";
import type { ColorDeterminedAppState } from "../domain/appState";
import {
  COLOR_SELECTION_OPTIONS,
  createConfirmedColorState,
  getColorSelectionConfirmTextColor,
  pickRandomColorOption,
  type ColorSelectionOption,
  type PickColorOption,
} from "../domain/colorSelection";

export type SaveConfirmedState = (state: ColorDeterminedAppState) => Promise<void> | void;

export type ColorSelectionControllerOptions = {
  initialColor?: ColorSelectionOption;
  onColorConfirmed?: (state: ColorDeterminedAppState) => void;
  pickColorOption?: PickColorOption;
  saveConfirmedState?: SaveConfirmedState;
};

type ColorSelectionInteractionState = {
  isConfirming: boolean;
  isInfoOpen: boolean;
  saveError: string | null;
  selectedColor: ColorSelectionOption;
};

type ColorSelectionAction =
  | { type: "colorReset"; selectedColor: ColorSelectionOption }
  | { type: "confirmFailed"; error: string }
  | { type: "confirmStarted" }
  | { type: "confirmSucceeded" }
  | { type: "infoClosed" }
  | { type: "infoOpened" };

const SAVE_CONFIRMED_STATE_ERROR = "색상을 저장하지 못했어요. 다시 시도해주세요.";

export function useColorSelectionController(options: ColorSelectionControllerOptions) {
  const pickNextColor: PickColorOption = (...args) =>
    (options.pickColorOption ?? pickRandomColorOption)(...args);
  const [state, setState] = createSignal<ColorSelectionInteractionState>(
    untrack(() => createInitialColorSelectionState(options.initialColor, pickNextColor)),
  );

  function dispatch(action: ColorSelectionAction) {
    setState((currentState) => colorSelectionReducer(currentState, action));
  }

  function resetColor() {
    dispatch({
      selectedColor: pickNextColor(state().selectedColor, COLOR_SELECTION_OPTIONS),
      type: "colorReset",
    });
  }

  async function confirmColor() {
    if (state().isConfirming) {
      return;
    }

    const confirmedState = createConfirmedColorState(state().selectedColor);

    dispatch({ type: "confirmStarted" });

    try {
      await options.saveConfirmedState?.(confirmedState);
      dispatch({ type: "confirmSucceeded" });
      options.onColorConfirmed?.(confirmedState);
    } catch {
      dispatch({ error: SAVE_CONFIRMED_STATE_ERROR, type: "confirmFailed" });
    }
  }

  return {
    closeInfo: () => dispatch({ type: "infoClosed" }),
    confirmColor,
    confirmTextColor: () => getColorSelectionConfirmTextColor(state().selectedColor),
    isConfirming: () => state().isConfirming,
    isInfoOpen: () => state().isInfoOpen,
    openInfo: () => dispatch({ type: "infoOpened" }),
    resetColor,
    saveError: () => state().saveError,
    selectedColor: () => state().selectedColor,
  };
}

function colorSelectionReducer(
  state: ColorSelectionInteractionState,
  action: ColorSelectionAction,
): ColorSelectionInteractionState {
  switch (action.type) {
    case "colorReset":
      return {
        ...state,
        saveError: null,
        selectedColor: action.selectedColor,
      };
    case "confirmFailed":
      return {
        ...state,
        isConfirming: false,
        saveError: action.error,
      };
    case "confirmStarted":
      return {
        ...state,
        isConfirming: true,
        saveError: null,
      };
    case "confirmSucceeded":
      return {
        ...state,
        isConfirming: false,
        saveError: null,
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
  }
}

function createInitialColorSelectionState(
  initialColor: ColorSelectionOption | undefined,
  pickColorOption: PickColorOption,
): ColorSelectionInteractionState {
  return {
    isConfirming: false,
    isInfoOpen: false,
    saveError: null,
    selectedColor: initialColor ?? pickColorOption(null, COLOR_SELECTION_OPTIONS),
  };
}
