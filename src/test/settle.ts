import { flush } from "solid-js";

/** Runs a step outside of a simulated event, such as advancing timers, and applies its updates. */
export function settle(step: () => void) {
  step();
  flush();
}

/** Lets pending promises resolve and applies their updates. */
export async function settlePromises() {
  for (let turn = 0; turn < 10; turn += 1) {
    await Promise.resolve();
  }

  flush();
}
