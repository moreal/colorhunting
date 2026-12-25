import type { Page } from "@playwright/test";
import { getSlotFrame, pickUpImage } from "./support/imageBoard";
import { expect, getCenter, openStory, test } from "./support/test";

type Frame = {
  elements: Array<{
    left: number;
    opacity: number;
    /** Sine and cosine of the rotation around the Y axis. */
    rotateCos: number;
    rotateSin: number;
    scaleX: number;
    text: string;
    top: number;
  }>;
  time: number;
};

test.use({ contextOptions: { reducedMotion: "no-preference" } });

test("색상 카드는 이전 카드가 뒤집혀 사라진 뒤에 새 카드가 나타난다", async ({ page }) => {
  await openStory(page, "pages-colorselectionpage--navy");
  await expect(page.locator(".color-selection-card-motion")).toHaveCSS("opacity", "1");

  const frames = await recordFrames(page, ".color-selection-card-motion", async () => {
    await page.getByRole("button", { name: "Reset" }).click();
  });
  const navyFrames = frames.filter((frame) => frame.elements[0]?.text === "NAVY");
  const blueFrames = frames.filter((frame) => frame.elements[0]?.text === "BLUE");

  expect(frames.every((frame) => frame.elements.length <= 1)).toBe(true);
  expect(navyFrames.some(({ elements: [card] }) => card.rotateSin < -0.3)).toBe(true);
  expect(navyFrames.every(({ elements: [card] }) => card.rotateSin < 0.01)).toBe(true);
  expect(blueFrames.some(({ elements: [card] }) => card.rotateSin > 0.1)).toBe(true);
  expect(blueFrames.every(({ elements: [card] }) => card.rotateSin > -0.01)).toBe(true);
  expect(blueFrames.some(({ elements: [card] }) => card.opacity < 0.95)).toBe(true);
  expect(blueFrames.at(-1)?.elements[0]).toMatchObject({ opacity: 1, rotateCos: 1 });
});

test("정보 팝업은 서서히 나타나고 사라진 뒤 제거된다", async ({ page }) => {
  await openStory(page, "design-system-infopopup--interactive");

  const openFrames = await recordFrames(page, ".ds-dialog-backdrop", async () => {
    await page.getByRole("button", { name: "Open information" }).click();
  });
  const openOpacities = openFrames.flatMap((frame) => frame.elements.map((el) => el.opacity));
  expectToRise(openOpacities);
  expect(openOpacities[0]).toBeLessThan(0.7);
  expect(openOpacities.at(-1)).toBe(1);

  const closeFrames = await recordFrames(page, ".ds-dialog-surface", async () => {
    await page.keyboard.press("Escape");
  });
  const closeScales = closeFrames.flatMap((frame) => frame.elements.map((el) => el.scaleX));
  expect(Math.min(...closeScales)).toBeLessThan(0.99);
  expect(closeFrames.at(-1)?.elements).toEqual([]);
});

test("닫히는 중인 팝업을 다시 열면 대화상자가 하나만 남는다", async ({ page }) => {
  await openStory(page, "design-system-infopopup--interactive");
  const opener = page.getByRole("button", { name: "Open information" });
  await opener.click();
  await expect(page.locator(".ds-dialog-backdrop")).toHaveCSS("opacity", "1");

  await page.evaluate(async () => {
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    await new Promise((resolve) => setTimeout(resolve, 60));
    document.querySelector<HTMLElement>('[aria-label="Open information"]')?.click();
  });

  await expect(page.locator(".ds-dialog-backdrop")).toHaveCSS("opacity", "1");
  await page.waitForTimeout(300);
  await expect(page.getByRole("dialog")).toHaveCount(1);
});

test("순서가 바뀐 이미지는 이전 위치에서 새 위치로 미끄러진다", async ({ page }) => {
  await openStory(page, "app-colorhunting--full-board");
  const startLeft = (await getSlotFrame(page, 0).boundingBox())?.x ?? Number.NaN;
  const endLeft = (await getSlotFrame(page, 1).boundingBox())?.x ?? Number.NaN;
  const distance = endLeft - startLeft;
  await page.getByRole("button", { name: "Move image in slot 1 forward" }).focus();

  const frames = await recordFrames(
    page,
    '.ds-image-board-reorder-slot:has(img[alt="Sample image 1"])',
    async () => {
      await page.keyboard.press("Enter");
    },
  );
  const progress = frames.flatMap((frame) =>
    frame.elements.map((el) => (el.left - startLeft) / distance),
  );

  expectToRise(progress);
  expect(progress[0]).toBeLessThan(0.3);
  expect(progress.some((value) => value > 0.1 && value < 0.9)).toBe(true);
  expect(progress.at(-1)).toBeCloseTo(1, 2);
});

test("끌고 있는 이미지는 포인터를 부드럽게 따라간다", async ({ page }) => {
  await openStory(page, "app-colorhunting--full-board");
  await pickUpImage(page, 0);
  const target = await getCenter(getSlotFrame(page, 8));

  const frames = await recordFrames(page, ".ds-image-board-drag-overlay", async () => {
    await page.mouse.move(target.x, target.y);
  });
  const lefts = frames.flatMap((frame) => frame.elements.map((el) => el.left));
  await page.mouse.up();

  expectToRise(lefts);
  expect(new Set(lefts.map(Math.round)).size).toBeGreaterThan(3);
});

/** Records matching elements on every animation frame around an action until motion ends. */
async function recordFrames(
  page: Page,
  selector: string,
  action: () => Promise<void>,
): Promise<Frame[]> {
  await page.evaluate((targetSelector) => {
    const frames: Frame[] = [];
    const recorder = { active: true, frames };

    Object.assign(window, { motionRecorder: recorder });
    requestAnimationFrame(record);

    function record(time: number) {
      frames.push({
        elements: Array.from(document.querySelectorAll(targetSelector), (element) => {
          const style = getComputedStyle(element);
          const matrix = new DOMMatrixReadOnly(style.transform);
          const rect = element.getBoundingClientRect();

          return {
            left: rect.left,
            opacity: Number(style.opacity),
            rotateCos: matrix.m11,
            rotateSin: -matrix.m13,
            scaleX: matrix.m11,
            text: element.textContent ?? "",
            top: rect.top,
          };
        }),
        time,
      });

      if (recorder.active) {
        requestAnimationFrame(record);
      }
    }
  }, selector);
  await action();
  await page.waitForTimeout(700);

  return await page.evaluate(() => {
    const { motionRecorder } = window as unknown as {
      motionRecorder: { active: boolean; frames: Frame[] };
    };

    motionRecorder.active = false;
    return motionRecorder.frames;
  });
}

function expectToRise(values: readonly number[]) {
  expect(values.length).toBeGreaterThan(3);

  for (const [index, value] of values.entries()) {
    expect(value).toBeGreaterThanOrEqual((values[index - 1] ?? value) - 0.01);
  }
}
