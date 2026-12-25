// Matches --ds-motion-normal and --ds-motion-easing, which time the related CSS transitions.
export const MOTION_DURATION_MS = 180;
const MOTION_EASING = "cubic-bezier(0.2, 0, 0, 1)";

export type MotionStyle = {
  opacity?: string;
  transform?: string;
};

export type AnimateElementOptions = {
  durationMs?: number;
  /** Starts from the element's current appearance when omitted. */
  from?: MotionStyle;
  to: MotionStyle;
};

const runningAnimations = new WeakMap<HTMLElement, Animation>();

/**
 * Moves an element to a style and leaves it there. A newer animation of the same element
 * takes over from its current appearance.
 *
 * @returns whether the element reached the style without being interrupted.
 */
export async function animateElement(
  element: HTMLElement,
  { durationMs = MOTION_DURATION_MS, from, to }: AnimateElementOptions,
): Promise<boolean> {
  const start = from ?? readMotionStyle(element, to);

  runningAnimations.get(element)?.cancel();
  runningAnimations.delete(element);
  Object.assign(element.style, to);

  if (!canAnimate(element)) {
    return true;
  }

  const animation = element.animate([start, to], { duration: durationMs, easing: MOTION_EASING });

  runningAnimations.set(element, animation);

  try {
    await animation.finished;
    return true;
  } catch {
    return false;
  }
}

export function prefersReducedMotion(): boolean {
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}

function canAnimate(element: HTMLElement): boolean {
  return typeof element.animate === "function" && !prefersReducedMotion();
}

function readMotionStyle(element: HTMLElement, target: MotionStyle): MotionStyle {
  const { opacity, transform } = getComputedStyle(element);

  return {
    ...(target.opacity === undefined ? {} : { opacity }),
    ...(target.transform === undefined ? {} : { transform }),
  };
}
