import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import tailwindcss from "@tailwindcss/vite";

// Determine base URL based on the environment
// Use '/saappi/' if building in GitHub Actions (for GH Pages)
// Use '/' for other environments (like Vercel, local dev)
const viteBase = process.env.GITHUB_ACTIONS === "true" ? "/saappi/" : "/";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [tailwindcss(), react()],
  base: viteBase,
  build: {
    target: "es2020",
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (
            id.includes("node_modules/react/") ||
            id.includes("node_modules/react-dom/") ||
            id.includes("node_modules/scheduler/")
          ) {
            return "vendor-react";
          }
          if (id.includes("node_modules/@tanstack/react-query/")) {
            return "vendor-query";
          }
        },
      },
    },
  },
});
