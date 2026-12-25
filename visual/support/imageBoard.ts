import type { Locator, Page } from "@playwright/test";
import { expect, getCenter } from "./test";

export function getImageBoard(page: Page): Locator {
  return page.getByRole("group", { name: /^Image board/ });
}

export function getSlotFrame(page: Page, slotIndex: number): Locator {
  return page.locator(`.ds-image-board-reorder-slot[data-slot-index="${slotIndex}"]`);
}

export async function getBoardImageNames(page: Page): Promise<Array<string | null>> {
  return await page
    .locator(".ds-image-board-reorder-slot")
    .evaluateAll((slots) => slots.map((slot) => slot.querySelector("img")?.alt ?? null));
}

export async function pickUpImage(page: Page, slotIndex: number) {
  const point = await getCenter(getSlotFrame(page, slotIndex));

  await page.mouse.move(point.x, point.y);
  await page.mouse.down();
  await expect(getImageBoard(page)).toHaveAttribute("data-reordering", "dragging");
}

export async function dragTo(page: Page, target: Locator) {
  const point = await getCenter(target);

  await page.mouse.move(point.x, point.y, { steps: 4 });
}

export async function expectDragToSettle(page: Page) {
  await expect(getImageBoard(page)).not.toHaveAttribute("data-reordering");
}
