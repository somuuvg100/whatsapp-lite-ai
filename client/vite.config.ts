import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  /** Must match the API port (see server PORT / VITE_API_URL). */
  const proxyTarget = env.VITE_DEV_PROXY_TARGET || "http://127.0.0.1:4001";

  return {
    resolve: {
      alias: { "@": path.resolve(__dirname, "src") },
    },
    plugins: [react()],
    server: {
      host: true,
      port: 5173,
      strictPort: false,
      proxy: {
        "/api": { target: proxyTarget, changeOrigin: true },
        "/socket.io": { target: proxyTarget, ws: true },
      },
    },
  };
});
