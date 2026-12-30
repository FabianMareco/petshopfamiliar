import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL(".", import.meta.url)),
      "server-only": fileURLToPath(new URL("./pruebas/vacio.ts", import.meta.url)),
    },
  },
  test: {
    include: ["pruebas/unidad/**/*.test.ts"],
    // El emulador de Firestore hace esperar varios segundos a las transacciones que chocan.
    testTimeout: process.env.FIRESTORE_EMULATOR_HOST ? 30_000 : 5_000,
  },
});
