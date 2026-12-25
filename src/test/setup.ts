import "@testing-library/jest-dom/vitest";
import { configure } from "@solidjs/testing-library";
import { flush } from "solid-js";

// Solid batches updates in a microtask. Flushing after each simulated event lets tests
// assert on the result right away, as a user would see it.
configure({
  eventWrapper: (dispatchEvent) => {
    const result = dispatchEvent();

    flush();
    return result;
  },
});
