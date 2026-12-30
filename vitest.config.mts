import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL(".", import.meta.url)),
      "server-only": fileURLToPath(new URL("./pruebas/vacio.ts", import.meta.url)),
    },
  },
  test: { include: ["pruebas/unidad/**/*.test.ts"] },
});
