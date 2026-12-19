import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
  },
  server: { host: "::", port: 8080, strictPort: true },
  build: {
    rollupOptions: {
      output: {
        manualChunks: (id) => {
          // ── vendor-react ──────────────────────────────────────────────────
          // react and react-dom together form the largest single shared
          // dependency (~130 KB min). Isolating them gives every other chunk
          // a stable, long-cached foundation.
          if (id.includes("node_modules/react/") ||
              id.includes("node_modules/react-dom/") ||
              id.includes("node_modules/scheduler/")) {
            return "vendor-react";
          }

          // ── vendor-motion ─────────────────────────────────────────────────
          // framer-motion + motion-dom together weigh ~90 KB and are imported
          // by Home plus every animated page. Splitting them out keeps the
          // initial app chunk focused on app code.
          if (id.includes("node_modules/framer-motion/") ||
              id.includes("node_modules/motion-dom/") ||
              id.includes("node_modules/motion-utils/") ||
              id.includes("node_modules/@emotion/is-prop-valid/")) {
            return "vendor-motion";
          }

          // ── vendor-router ─────────────────────────────────────────────────
          // react-router-dom is imported by App.jsx and every page. Separating
          // it avoids re-bundling ~25 KB into every auto-split chunk.
          if (id.includes("node_modules/react-router") ||
              id.includes("node_modules/@remix-run/")) {
            return "vendor-router";
          }

          // ── vendor-icons ──────────────────────────────────────────────────
          // Without this, Rollup splits every individually-imported lucide
          // icon into its own 0.1–0.3 KB micro-chunk (13 chunks observed in
          // Build 1). Consolidating them into one chunk reduces request count
          // with no code-size increase.
          if (id.includes("node_modules/lucide-react/")) {
            return "vendor-icons";
          }
        },
      },
    },
  },
});
