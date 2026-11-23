import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const root = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  root: path.join(root, "web"),
  resolve: {
    alias: {
      "@engine": path.join(root, "src")
    }
  },
  server: {
    host: true,
    port: 9030,
    strictPort: true
  }
});