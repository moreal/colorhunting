import { createEffect, createMemo, createSignal, untrack, type Accessor } from "solid-js";

export type PresenceOptions<T> = {
  /** Plays when a value appears. `isReturning` is true when its exit was interrupted. */
  enter: (isReturning: boolean) => void;
  /**
   * Plays before a value is replaced and resolves to false when it was interrupted.
   * Returns undefined when there is nothing on screen to animate.
   */
  exit: () => Promise<boolean> | undefined;
  /** Values with the same key replace each other in place, without motion. */
  getKey: (value: T) => unknown;
  /** Shows the first value without motion. */
  skipInitialEnter?: boolean;
};

/** Follows a value, but keeps showing the previous one until its exit motion has finished. */
export function createPresence<T>(source: Accessor<T>, options: PresenceOptions<T>): Accessor<T> {
  let latestValue = untrack(source);
  let shownKey = options.getKey(latestValue);
  let isExiting = false;
  const [shown, setShown] = createSignal<{ value: T }>(
    { value: latestValue },
    { equals: hasSameValue },
  );
  const enteredKey = createMemo(() => options.getKey(shown().value));

  function showLatestValue() {
    isExiting = false;
    shownKey = options.getKey(latestValue);
    setShown({ value: latestValue });
  }

  createEffect(source, (nextValue) => {
    latestValue = nextValue;

    if (options.getKey(nextValue) === shownKey) {
      if (isExiting) {
        options.enter(true);
      }

      showLatestValue();
      return;
    }

    if (isExiting) {
      return;
    }

    const exitMotion = options.exit();

    if (exitMotion === undefined) {
      showLatestValue();
      return;
    }

    isExiting = true;
    void exitMotion.then((hasFinished) => {
      if (hasFinished) {
        showLatestValue();
      }
    });
  });

  createEffect(
    enteredKey,
    () => {
      options.enter(false);
    },
    { defer: options.skipInitialEnter },
  );

  return () => shown().value;
}

function hasSameValue<T>(previous: { value: T }, next: { value: T }): boolean {
  return previous.value === next.value;
}
