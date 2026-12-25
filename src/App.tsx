import { createEffect, createMemo, createSignal, Match, Show, Switch } from "solid-js";
import { resetToNoColor, type AppState, type ColorDeterminedAppState } from "./domain/appState";
import { findColorSelectionOption, type ColorSelectionOption } from "./domain/colorSelection";
import { createAppStateStorage, type AppStateStorage } from "./appStorage";
import { ColorSelectionPage, ImageBoardPage } from "./pages";
import "./App.css";

export type AppProps = {
  storage?: AppStateStorage;
};

type AppLoadState =
  | { status: "loading" }
  | { appState: AppState; message: string | null; status: "ready" };

export default function App(props: AppProps) {
  const storage = createMemo(() => props.storage ?? createAppStateStorage());
  const [loadState, setLoadState] = createSignal<AppLoadState>({ status: "loading" });
  const [initialSelectionColor, setInitialSelectionColor] = createSignal<
    ColorSelectionOption | undefined
  >();
  const appState = () => {
    const state = loadState();

    return state.status === "ready" ? state.appState : null;
  };
  const boardState = () => {
    const state = appState();

    return state?.state === "COLOR_DETERMINED" ? state : null;
  };
  const message = () => {
    const state = loadState();

    return state.status === "ready" ? state.message : null;
  };

  createEffect(storage, (currentStorage) => {
    let isActive = true;

    async function loadStoredState() {
      try {
        const storedState = await currentStorage.loadAppState();

        if (isActive) {
          showAppState(storedState);
        }
      } catch {
        if (isActive) {
          showAppState(resetToNoColor(), "저장된 상태를 불러오지 못해 새로 시작합니다.");
        }
      }
    }

    void loadStoredState();

    return () => {
      isActive = false;
    };
  });

  function showAppState(nextState: AppState, nextMessage: string | null = null) {
    setLoadState({ appState: nextState, message: nextMessage, status: "ready" });
  }

  async function saveColorDeterminedState(nextState: ColorDeterminedAppState) {
    await storage().saveAppState(nextState);
  }

  function handleColorConfirmed(nextState: ColorDeterminedAppState) {
    setInitialSelectionColor(undefined);
    showAppState(nextState);
  }

  async function resetFlow(currentState: ColorDeterminedAppState) {
    try {
      await storage().clearAppState();
      setInitialSelectionColor(findColorSelectionOption(currentState.color) ?? undefined);
      showAppState(resetToNoColor());
    } catch {
      setLoadState((state) =>
        state.status === "ready"
          ? {
              ...state,
              message: "저장된 보드를 지우지 못했어요. 다시 시도해주세요.",
            }
          : state,
      );
    }
  }

  return (
    <>
      <Show when={message()}>
        {(text) => (
          <p class="app-status-message" role="alert">
            {text()}
          </p>
        )}
      </Show>
      <Switch
        fallback={
          <main aria-busy="true" aria-live="polite" class="app-loading">
            Colorhunting 불러오는 중
          </main>
        }
      >
        <Match when={appState()?.state === "NO_COLOR"}>
          <ColorSelectionPage
            initialColor={initialSelectionColor()}
            onColorConfirmed={handleColorConfirmed}
            saveConfirmedState={saveColorDeterminedState}
          />
        </Match>
        <Match when={boardState()}>
          {(state) => (
            <ImageBoardPage
              onBoardChange={(nextState) => showAppState(nextState)}
              onResetFlow={(currentState) => void resetFlow(currentState)}
              saveBoardState={saveColorDeterminedState}
              state={state()}
            />
          )}
        </Match>
      </Switch>
    </>
  );
}
