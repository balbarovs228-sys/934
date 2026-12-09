import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // GitHub Pages: https://balbarovs228-sys.github.io/934/
  base: "/934/",
  server: {
    host: "0.0.0.0",
    port: 5173,
    allowedHosts: true,
  },
});
