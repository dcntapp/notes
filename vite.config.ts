import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  // Served from the root. Set BASE_PATH to host the site under a subpath.
  base: process.env.BASE_PATH || "/",
  plugins: [react(), tailwindcss()],
});
