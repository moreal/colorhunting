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

test("닫히는 중인 팝업을 다시 열면 같은 대화상자가 다시 나타난다", async ({ page }) => {
  await openStory(page, "design-system-infopopup--interactive");
  await page.getByRole("button", { name: "Open information" }).click();
  await expect(page.locator(".ds-dialog-backdrop")).toHaveCSS("opacity", "1");
  await slowDownMotion(page);

  const interruption = await page.evaluate(async () => {
    const backdrop = document.querySelector(".ds-dialog-backdrop");

    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    await new Promise((resolve) => setTimeout(resolve, 200));

    const opacity = Number(backdrop === null ? 0 : getComputedStyle(backdrop).opacity);

    document.querySelector<HTMLElement>('[aria-label="Open information"]')?.click();
    await new Promise((resolve) => setTimeout(resolve, 100));

    return { isSameDialog: backdrop === document.querySelector(".ds-dialog-backdrop"), opacity };
  });

  expect(interruption.opacity).toBeGreaterThan(0);
  expect(interruption.opacity).toBeLessThan(1);
  expect(interruption.isSameDialog).toBe(true);
  await expect(page.locator(".ds-dialog-backdrop")).toHaveCSS("opacity", "1");
  await expect(page.getByRole("dialog")).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Close information" })).toBeFocused();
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

test("미끄러지는 중에 순서를 되돌리면 현재 위치에서 돌아간다", async ({ page }) => {
  await openStory(page, "app-colorhunting--full-board");
  const startLeft = (await getSlotFrame(page, 0).boundingBox())?.x ?? Number.NaN;
  const endLeft = (await getSlotFrame(page, 1).boundingBox())?.x ?? Number.NaN;
  await slowDownMotion(page);

  const frames = await recordFrames(
    page,
    '.ds-image-board-reorder-slot:has(img[alt="Sample image 1"])',
    async () => {
      await page.evaluate(async () => {
        document.querySelector<HTMLElement>('[aria-label="Move image in slot 1 forward"]')?.click();
        await new Promise((resolve) => setTimeout(resolve, 200));
        document
          .querySelector<HTMLElement>('[aria-label="Move image in slot 2 backward"]')
          ?.click();
      });
    },
  );
  const progress = frames.flatMap((frame) =>
    frame.elements.map((el) => (el.left - startLeft) / (endLeft - startLeft)),
  );

  expect(Math.max(...progress)).toBeGreaterThan(0.1);
  expect(Math.max(...progress)).toBeLessThan(0.95);
  expect(progress.at(-1)).toBeLessThan(0.1);
});

test.describe("모션 줄이기 설정", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("카드와 팝업은 중간 모습 없이 바로 바뀐다", async ({ page }) => {
    await openStory(page, "pages-colorselectionpage--navy");

    const cardFrames = await recordFrames(page, ".color-selection-card-motion", async () => {
      await page.getByRole("button", { name: "Reset" }).click();
    });
    const popupFrames = await recordFrames(page, ".ds-dialog-backdrop", async () => {
      await page.getByRole("button", { name: "컬러헌팅 정보 열기" }).click();
    });

    expect(cardFrames.at(-1)?.elements[0].text).toBe("BLUE");
    expect(popupFrames.at(-1)?.elements).toHaveLength(1);
    for (const { elements } of [...cardFrames, ...popupFrames]) {
      expect(elements.every((element) => element.opacity === 1)).toBe(true);
    }
  });

  test("이미지는 미끄러지지 않고 바로 이동한다", async ({ page }) => {
    await openStory(page, "app-colorhunting--full-board");
    const target = await getCenter(getSlotFrame(page, 8));

    await page.getByRole("button", { name: "Move image in slot 1 forward" }).focus();
    const slotFrames = await recordFrames(
      page,
      '.ds-image-board-reorder-slot:has(img[alt="Sample image 1"])',
      async () => {
        await page.keyboard.press("Enter");
      },
    );
    await pickUpImage(page, 0);
    const overlayFrames = await recordFrames(page, ".ds-image-board-drag-overlay", async () => {
      await page.mouse.move(target.x, target.y);
    });
    await page.mouse.up();

    expect(countPositions(slotFrames)).toBeLessThanOrEqual(2);
    expect(countPositions(overlayFrames)).toBeLessThanOrEqual(2);
  });
});

/** Plays motion at a fifth of its speed so that tests can interrupt it reliably. */
async function slowDownMotion(page: Page) {
  const session = await page.context().newCDPSession(page);

  await session.send("Animation.enable");
  await session.send("Animation.setPlaybackRate", { playbackRate: 0.2 });
}

function countPositions(frames: readonly Frame[]): number {
  return new Set(frames.flatMap((frame) => frame.elements.map((el) => Math.round(el.left)))).size;
}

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
