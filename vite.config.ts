import { defineConfig } from "vitest/config";
import solid from "@solidjs/vite-plugin";

export default defineConfig(({ mode }) => ({
  base: mode === "github-pages" ? "/colorhunting/" : "/",
  plugins: [solid()],
  test: {
    css: true,
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}"],
    server: {
      deps: {
        // Yarn's pnpm linker stores packages as `@solidjs-web-…`, which the Solid plugin does
        // not recognize. Left external, Node would load Solid's server build.
        inline: [/\/\.store\/(@solidjs|solid-js)-/],
      },
    },
    setupFiles: "./src/test/setup.ts",
  },
}));
