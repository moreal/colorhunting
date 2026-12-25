import { defineConfig } from "@playwright/test";

const PORT = 6007;

export default defineConfig({
  expect: {
    toHaveScreenshot: {
      maxDiffPixels: 0,
    },
  },
  forbidOnly: Boolean(process.env.CI),
  fullyParallel: true,
  outputDir: "node_modules/.tmp/visual-results",
  projects: [
    { name: "mobile", use: { viewport: { height: 844, width: 390 } } },
    { name: "desktop", use: { viewport: { height: 900, width: 1280 } } },
  ],
  reporter: "list",
  snapshotPathTemplate: "{testDir}/baselines/{projectName}/{testFileName}/{arg}-{platform}{ext}",
  testDir: "visual",
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    browserName: "chromium",
    deviceScaleFactor: 1,
    locale: "ko-KR",
  },
  webServer: {
    command: `yarn vite preview --outDir storybook-static --host 127.0.0.1 --port ${PORT} --strictPort`,
    reuseExistingServer: !process.env.CI,
    url: `http://127.0.0.1:${PORT}/index.json`,
  },
});
