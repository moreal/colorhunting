import type { Page } from "@playwright/test";
import {
  dragTo,
  expectDragToSettle,
  getBoardImageNames,
  getSlotFrame,
  pickUpImage,
} from "./support/imageBoard";
import { expect, openStory, test, waitForStableAssets } from "./support/test";

test.use({ contextOptions: { reducedMotion: "reduce" } });

test("버튼은 hover, focus, pressed 상태의 모습을 유지한다", async ({ page }) => {
  await openStory(page, "pages-colorselectionpage--navy");
  const confirmButton = page.getByRole("button", { name: "Confirm" });

  await confirmButton.hover();
  await expect(page).toHaveScreenshot("confirm-hover.png");
  await page.mouse.down();
  await expect(page).toHaveScreenshot("confirm-pressed.png");
  await page.mouse.move(0, 0);
  await page.mouse.up();
  await page.keyboard.press("Tab");
  await expect(page).toHaveScreenshot("keyboard-focus.png");
});

test("색상을 다시 뽑으면 카드와 확인 버튼 색이 바뀐다", async ({ page }) => {
  await openStory(page, "pages-colorselectionpage--navy");

  await page.getByRole("button", { name: "Reset" }).click();

  await expect(page.getByRole("article", { name: /^BLUE/ })).toBeVisible();
  await page.mouse.move(0, 0);
  await expect(page).toHaveScreenshot("color-reset.png");
});

test("정보 팝업을 열고 닫으면 원래 화면으로 돌아온다", async ({ page }) => {
  await openStory(page, "app-colorhunting--partial-board");
  const infoButton = page.getByRole("button", { name: "컬러헌팅 정보 열기" });

  await infoButton.click();
  await expect(page.getByRole("button", { name: "컬러헌팅 정보 닫기" })).toBeFocused();
  await page.mouse.move(0, 0);
  await expect(page).toHaveScreenshot("info-popup-open.png");

  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(infoButton).toBeFocused();
  await expect(page).toHaveScreenshot("info-popup-closed.png");
});

test("로고로 색상 선택에 돌아가고 다시 확정하면 빈 보드가 열린다", async ({ page }) => {
  await openStory(page, "app-colorhunting--partial-board");

  await page.getByRole("button", { name: "Choose current color again" }).click();
  await expect(page.getByRole("article", { name: /^RED/ })).toBeVisible();
  await page.mouse.move(0, 0);
  await waitForStableAssets(page);
  await expect(page).toHaveScreenshot("returned-to-color-selection.png");

  await page.getByRole("button", { name: "Confirm" }).click();
  await expect(page.getByRole("heading", { name: "RED" })).toBeVisible();
  await page.mouse.move(0, 0);
  await waitForStableAssets(page);
  await expect(page).toHaveScreenshot("confirmed-empty-board.png");
});

test("이미지를 올리면 해당 슬롯이 채워진다", async ({ page }) => {
  await openStory(page, "app-colorhunting--partial-board");

  await page.getByLabel("Upload image to slot 5").setInputFiles({
    buffer: await createPngFile(page),
    mimeType: "image/png",
    name: "uploaded.png",
  });

  await expect(page.getByRole("img", { name: "Uploaded board image uploaded.png" })).toBeVisible();
  await waitForStableAssets(page);
  await expect(page).toHaveScreenshot("image-uploaded.png");
});

test("이미지를 끌어 다른 슬롯에 놓으면 순서가 바뀐다", async ({ page }) => {
  await openStory(page, "app-colorhunting--full-board");

  await pickUpImage(page, 0);
  await expect(page).toHaveScreenshot("drag-picked-up.png");
  await dragTo(page, getSlotFrame(page, 4));
  await expect(page).toHaveScreenshot("drag-over-slot.png");
  await page.mouse.up();
  await expectDragToSettle(page);
  await page.mouse.move(0, 0);

  await expect(page).toHaveScreenshot("drag-reordered.png");
  expect(await getBoardImageNames(page)).toEqual(
    [2, 3, 4, 5, 1, 6, 7, 8, 9].map((imageNumber) => `Sample image ${imageNumber}`),
  );
});

test("이미지를 삭제 영역에 놓으면 슬롯이 비워진다", async ({ page }) => {
  await openStory(page, "app-colorhunting--full-board");

  await pickUpImage(page, 1);
  await dragTo(page, page.locator(".image-board-download-motion"));
  await expect(page.locator("[data-remove-target]")).toHaveAttribute(
    "data-remove-target",
    "active",
  );
  await expect(page).toHaveScreenshot("drag-over-remove-target.png");
  await page.mouse.up();
  await expectDragToSettle(page);
  await page.mouse.move(0, 0);

  await expect(page).toHaveScreenshot("image-removed.png");
  expect((await getBoardImageNames(page))[1]).toBeNull();
});

test("키보드로 이미지를 다음 슬롯으로 옮긴다", async ({ page }) => {
  await openStory(page, "app-colorhunting--full-board");
  await page.getByRole("button", { name: "Move image in slot 1 forward" }).focus();

  await page.keyboard.press("Enter");

  await expect
    .poll(async () => (await getBoardImageNames(page)).slice(0, 2))
    .toEqual(["Sample image 2", "Sample image 1"]);
  await expect(page).toHaveScreenshot("keyboard-reordered.png");
});

test("저장에 실패하면 순서를 되돌리고 오류를 보여준다", async ({ page }) => {
  await openStory(page, "app-colorhunting--storage-failure");

  await pickUpImage(page, 0);
  await dragTo(page, getSlotFrame(page, 2));
  await page.mouse.up();
  await expectDragToSettle(page);
  await page.mouse.move(0, 0);
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(page).toHaveScreenshot("reorder-failed.png");

  await page.getByRole("button", { name: "Choose current color again" }).click();
  await expect(page.getByText("저장된 보드를 지우지 못했어요.")).toBeVisible();
  await page.mouse.move(0, 0);
  await expect(page).toHaveScreenshot("board-reset-failed.png");
});

test("다운로드를 마치면 완료 상태를 보여준다", async ({ page }) => {
  await openStory(page, "app-colorhunting--full-board");
  const downloadPromise = page.waitForEvent("download");

  await page.getByRole("button", { name: "DOWNLOAD" }).click();

  expect((await downloadPromise).suggestedFilename()).toMatch(/^colorhunting-red-.+\.png$/);
  await expect(page.getByText("다운로드 완료했어요!")).toBeVisible();
  await page.mouse.move(0, 0);
  await expect(page).toHaveScreenshot("download-completed.png");
});

async function createPngFile(page: Page): Promise<Buffer> {
  const dataUrl = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");

    canvas.width = 120;
    canvas.height = 80;
    context?.fillRect(0, 0, 60, 80);

    return canvas.toDataURL("image/png");
  });

  return Buffer.from(dataUrl.split(",")[1], "base64");
}
