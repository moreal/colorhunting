import type { Meta, StoryObj } from "storybook-solidjs-vite";
import App from "./App";
import type { AppStateStorage } from "./appStorage";
import { createColor, createEmptyBoard, type AppState, type Image } from "./domain/appState";
import { designTokens } from "./designSystem/tokens";

const SAMPLE_IMAGE_COLORS = [
  "0f766e",
  "2563eb",
  "b4233a",
  "9a6b15",
  "2d7f5e",
  "605f7e",
  "162033",
  "d5dde2",
  "f5f7f1",
] as const;

const meta = {
  component: App,
  parameters: {
    layout: "fullscreen",
  },
  title: "App/Colorhunting",
} satisfies Meta<typeof App>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Loading: Story = {
  args: {
    storage: createStoryStorage({ loadAppState: () => new Promise(() => {}) }),
  },
};

export const EmptyBoard: Story = {
  args: {
    storage: createStoryStorage({ initialState: createBoardState(0) }),
  },
};

export const PartialBoard: Story = {
  args: {
    storage: createStoryStorage({ initialState: createBoardState(3) }),
  },
};

export const FullBoard: Story = {
  args: {
    storage: createStoryStorage({ initialState: createBoardState(9) }),
  },
};

export const StorageFailure: Story = {
  args: {
    storage: createStoryStorage({
      clearAppState: rejectStorageRequest,
      initialState: createBoardState(3),
      saveAppState: rejectStorageRequest,
    }),
  },
};

type StoryStorageOptions = Partial<AppStateStorage> & {
  initialState?: AppState;
};

function createStoryStorage({
  initialState = { state: "NO_COLOR" },
  ...overrides
}: StoryStorageOptions): AppStateStorage {
  let appState = initialState;

  return {
    clearAppState: async () => {
      appState = { state: "NO_COLOR" };
    },
    loadAppState: async () => appState,
    saveAppState: async (nextState) => {
      appState = nextState;
    },
    ...overrides,
  };
}

async function rejectStorageRequest(): Promise<void> {
  throw new Error("Story storage always fails.");
}

function createBoardState(imageCount: number): AppState {
  const color = createColor(designTokens.color.colorCard.red);

  if (color === null) {
    throw new Error("Story color must be valid.");
  }

  const images = createEmptyBoard();

  for (let slotIndex = 0; slotIndex < imageCount; slotIndex += 1) {
    images[slotIndex] = createSampleImage(slotIndex);
  }

  return { color, images, state: "COLOR_DETERMINED" };
}

function createSampleImage(slotIndex: number): Image {
  const imageNumber = slotIndex + 1;

  return {
    altText: `Sample image ${imageNumber}`,
    dataUrl: `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 200'%3E%3Crect width='200' height='200' fill='%23${SAMPLE_IMAGE_COLORS[slotIndex]}'/%3E%3Ccircle cx='60' cy='60' r='30' fill='white'/%3E%3C/svg%3E`,
    id: `sample-${imageNumber}`,
    mimeType: "image/svg+xml",
    name: `sample-${imageNumber}.svg`,
  };
}
