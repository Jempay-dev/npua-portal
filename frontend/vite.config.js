// Vite: runs the site while you work (npm run dev) and builds it for the server (npm run build).

import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: { port: 5173, open: true },
  // In the browser's Inspect panel, show which CSS file and line a style comes from.
  css: { devSourcemap: true },
});
