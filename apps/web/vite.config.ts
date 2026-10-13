import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const GAME_SERVER = process.env.GAME_SERVER ?? "http://localhost:2567";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Tunnels (e.g. *.trycloudflare.com) send their own Host header.
    allowedHosts: true,
    // One origin for page, matchmaking and WebSocket: works on LAN, through a tunnel and behind HTTPS.
    proxy: {
      "/api": {
        target: GAME_SERVER,
        ws: true,
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ""),
      },
    },
  },
});
