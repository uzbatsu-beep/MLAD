import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

// No public directory: prevents bypass of dev-server fs deny via public assets.
export default defineConfig({
  plugins: [react()],
  publicDir: false,
  clearScreen: false,
  server: {
    host: "localhost",
    allowedHosts: [],
    port: 5173,
    strictPort: true,
    fs: {
      strict: "extended",
      allow: [fileURLToPath(new URL(".", import.meta.url))],
      deny: ["**/.env", "**/.env.*", "**/*.{crt,pem}", "**/.git/**",
        "**/src-tauri/**", "**/*.[lL][sS][tT]", "**/*.[dD][aA][tT]",
        "**/*.mlad.json", "**/*.mladproj.json"],
    },
    watch: { ignored: ["**/src-tauri/**"] },
  },
  preview: { host: "localhost", strictPort: true },
  build: {
    target: process.env.TAURI_ENV_PLATFORM === "windows" ? "chrome105" : "safari13",
    minify: process.env.TAURI_ENV_DEBUG ? false : "oxc",
    sourcemap: !!process.env.TAURI_ENV_DEBUG,
  },
});
