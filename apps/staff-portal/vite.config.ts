import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vitest/config";

const contractsTransport = fileURLToPath(
  new URL("../../packages/contracts/src/transport.ts", import.meta.url),
);

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { "@kgpay/contracts/transport": contractsTransport },
  },
  server: { port: 5174, strictPort: true },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    css: false,
    env: {
      VITE_AUTH_API_URL: "http://localhost:3000",
      VITE_CUSTOMER_API_URL: "http://localhost:3001",
      VITE_PARTNER_API_URL: "http://localhost:3002",
    },
  },
});
