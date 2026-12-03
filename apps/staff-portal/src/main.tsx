import "@fontsource-variable/inter";
import "@fontsource-variable/inter-tight";
import "@fontsource/ibm-plex-mono/400.css";
import "./i18n";
import "@kgpay/ui/styles/tokens.css";
import "@kgpay/ui/styles/base.css";
import "@kgpay/ui/styles/components.css";
import "./styles/admin.css";
import "./features/catalog/catalog.css";
import "./tailwind.css";
import { createRoot } from "react-dom/client";
import { QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "@kgpay/ui";
import { App } from "./App";
import { queryClient } from "./services/queryClient";

createRoot(document.getElementById("root")!).render(
  <ThemeProvider>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </ThemeProvider>,
);

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    void navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}service-worker.js`)
      .catch((error: unknown) => {
        console.error(
          "Staff portal service worker registration failed.",
          error,
        );
      });
  });
}
