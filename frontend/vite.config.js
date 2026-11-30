import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { "/api": "http://localhost:5000" },
  },
  test: {
    environment: "node",
    coverage: {
      provider: "v8",
      include: ["src/api.js", "src/watchlist.js"],
      reporter: ["text", "text-summary"],
    },
  },
});
