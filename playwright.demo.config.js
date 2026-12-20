import { defineConfig } from "@playwright/test";
import defaults from "./playwright.config.js";

const local = "http://127.0.0.1:4174/nonmoon/";
export default defineConfig({
  ...defaults,
  outputDir: "test-results/demo",
  testDir: "./tests/demo",
  timeout: 60000,
  use: { ...defaults.use, baseURL: process.env.DEMO_URL || local },
  webServer: process.env.DEMO_URL
    ? undefined
    : {
        command: "npm run preview:demo",
        url: local,
        timeout: 25000,
        reuseExistingServer: false,
      },
});
