import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@kgpay/contracts/transport": fileURLToPath(
        new URL("../contracts/src/transport.ts", import.meta.url),
      ),
    },
  },
  test: { environment: "jsdom", globals: true },
});
