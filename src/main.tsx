import "@fontsource-variable/fraunces/full.css";
import "@fontsource-variable/hanken-grotesk";
import "./styles.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { initStore } from "./lib/store";

initStore();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", async () => {
    try {
      const reg = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;
      // Make sure fonts & lazy assets already loaded are available offline too.
      const urls = performance
        .getEntriesByType("resource")
        .map((e) => new URL(e.name))
        .filter((u) => u.origin === location.origin && u.pathname.startsWith("/assets/"))
        .map((u) => u.pathname);
      (reg.active ?? navigator.serviceWorker.controller)?.postMessage({ type: "cache-urls", urls });
    } catch (e) {
      console.warn("SW registration failed", e);
    }
  });
}
