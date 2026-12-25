import { animateElement } from "./animateElement";

/**
 * Slides elements from the position of their previous index to their current one.
 * Elements must be listed in their current order and share a grid with stable positions.
 */
export function slideReorderedElements(
  elements: readonly HTMLElement[],
  keys: readonly string[],
  previousKeys: readonly string[],
) {
  const slides = elements.flatMap((element, index) => {
    const previousIndex = previousKeys.indexOf(keys[index]);
    const previousPosition = elements[previousIndex];

    if (previousPosition === undefined || previousIndex === index) {
      return [];
    }

    const { m41: currentX, m42: currentY } = readTransform(element);

    return [
      {
        element,
        x: previousPosition.offsetLeft - element.offsetLeft + currentX,
        y: previousPosition.offsetTop - element.offsetTop + currentY,
      },
    ];
  });

  for (const { element, x, y } of slides) {
    void animateElement(element, {
      from: { transform: `translate(${x}px, ${y}px)` },
      to: { transform: "none" },
    });
  }
}

function readTransform(element: HTMLElement): Pick<DOMMatrixReadOnly, "m41" | "m42"> {
  const { transform } = getComputedStyle(element);

  return transform === "" || transform === "none"
    ? { m41: 0, m42: 0 }
    : new DOMMatrixReadOnly(transform);
}
