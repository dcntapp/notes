import { readFileSync } from "node:fs";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const { version } = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8"));

export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(version) },
  // Served from the root. Set BASE_PATH to host the site under a subpath.
  base: process.env.BASE_PATH || "/",
  plugins: [react(), tailwindcss()],
});
