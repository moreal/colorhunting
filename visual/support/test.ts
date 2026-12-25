import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { test as base, expect, type Locator, type Page } from "@playwright/test";

const require = createRequire(import.meta.url);

const PIXEL_FONT_FILE = join(
  dirname(require.resolve("@fontsource/press-start-2p/package.json")),
  "files/press-start-2p-latin-400-normal.woff2",
);
const DISPLAY_FONT_FILE = join(
  dirname(require.resolve("@kfonts/neodgm/package.json")),
  "neodgm.woff2",
);

/**
 * The app loads its web fonts from public CDNs. Serving them from npm packages keeps
 * screenshots independent of the network. NeoDunggeunmo stands in for NeoDunggeunmo Pro,
 * which is not published to npm.
 */
export const test = base.extend({
  page: async ({ page }, use) => {
    await page.route("https://fonts.googleapis.com/**", (route) =>
      route.fulfill({
        body: createFontFaceCss("Press Start 2P", PIXEL_FONT_FILE),
        contentType: "text/css",
      }),
    );
    await page.route("**/neodgm-pro-webfont**", (route) =>
      route.fulfill({
        body: createFontFaceCss("NeoDunggeunmo Pro", DISPLAY_FONT_FILE),
        contentType: "text/css",
      }),
    );
    await use(page);
  },
});

export { expect };

export async function openStory(page: Page, storyId: string) {
  await page.goto(`/iframe.html?id=${storyId}&viewMode=story`);
  await page.waitForFunction(isStoryRendered);
  await waitForStableAssets(page);
}

function isStoryRendered(): boolean {
  const { __STORYBOOK_PREVIEW__: preview } = window as unknown as {
    __STORYBOOK_PREVIEW__?: { currentRender?: { phase?: string } };
  };

  return ["completed", "finished"].includes(preview?.currentRender?.phase ?? "");
}

export async function waitForStableAssets(page: Page) {
  await page.evaluate(async () => {
    await Promise.all(['16px "Press Start 2P"', '16px "NeoDunggeunmo Pro"'].map(loadFont));
    await Promise.all(Array.from(document.images, (image) => image.decode().catch(() => {})));

    async function loadFont(font: string) {
      const loadedFonts = await document.fonts.load(font, "A가");

      if (loadedFonts.length === 0) {
        throw new Error(`Visual tests need the web font ${font}.`);
      }
    }
  });
}

export async function getCenter(locator: Locator) {
  const box = await locator.boundingBox();

  if (box === null) {
    throw new Error("Expected a visible element.");
  }

  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

function createFontFaceCss(family: string, filePath: string): string {
  const fontData = readFileSync(filePath).toString("base64");

  return `@font-face { font-family: "${family}"; src: url(data:font/woff2;base64,${fontData}) format("woff2"); }`;
}
