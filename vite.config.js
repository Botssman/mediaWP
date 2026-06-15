import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "path";

export default defineConfig({
  plugins: [react()],
  build: {
    outDir: "build",
    emptyOutDir: false,
    rollupOptions: {
      input: {
        index: resolve(__dirname, "frontend/index.jsx"),
      },
      output: {
        entryFileNames: "index.js",
        assetFileNames: "index.[ext]"
      },
    },
  },
});