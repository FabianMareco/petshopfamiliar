import { defineConfig } from "@playwright/test";
import { ENTORNO_LOCAL } from "./scripts/entorno-local.mjs";

const base = process.env.BASE_E2E ?? "http://localhost:3100";
/** Antes: emuladores levantados y `npm run local -- --solo-datos`. Ver README. */
export default defineConfig({
  testDir: "pruebas/e2e",
  timeout: 30_000,
  workers: 2,
  reporter: "list",
  use: { baseURL: base, locale: "es-AR", timezoneId: "America/Argentina/Buenos_Aires", actionTimeout: 8_000, viewport: { width: 380, height: 800 }, trace: "retain-on-failure" },
  webServer: process.env.BASE_E2E ? undefined : { command: "npx next build && npx next start -p 3100", url: base, env: ENTORNO_LOCAL, timeout: 180_000 },
});
