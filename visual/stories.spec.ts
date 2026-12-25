import { existsSync, readFileSync } from "node:fs";
import { expect, openStory, test } from "./support/test";

const STORY_INDEX_PATH = "storybook-static/index.json";

test.use({ contextOptions: { reducedMotion: "reduce" } });

for (const storyId of readStoryIds()) {
  test(`${storyId} 스토리의 모습이 유지된다`, async ({ page }) => {
    await openStory(page, storyId);

    await expect(page).toHaveScreenshot(`${storyId}.png`);
  });
}

function readStoryIds(): string[] {
  if (!existsSync(STORY_INDEX_PATH)) {
    throw new Error("Build Storybook before running the visual tests.");
  }

  const storyIndex = JSON.parse(readFileSync(STORY_INDEX_PATH, "utf8")) as {
    entries: Record<string, { id: string; type: string }>;
  };

  return Object.values(storyIndex.entries)
    .filter((entry) => entry.type === "story")
    .map((entry) => entry.id);
}
