import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const GAME_SERVER = process.env.GAME_SERVER ?? "http://127.0.0.1:8787";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Tunnels (e.g. *.trycloudflare.com) send their own Host header.
    allowedHosts: true,
    // One origin for page, API and WebSocket, exactly like production on Cloudflare.
    proxy: {
      "/api": { target: GAME_SERVER, ws: true, changeOrigin: true },
    },
  },
});
