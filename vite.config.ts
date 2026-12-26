import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";
export default defineConfig({
  base: "/",
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      manifest: {
        name: "Hamster Defense",
        short_name: "Hamster Defense",
        lang: "es",
        start_url: "/",
        scope: "/",
        display: "standalone",
        theme_color: "#8dbb38",
        background_color: "#93cd47",
        icons: [192, 512].map((w) => ({
          src: "/icon" + w + ".png",
          type: "image/png",
          sizes: w + "x" + w,
        })),
      },
      workbox: { globPatterns: ["**/*.{js,css,html,webp,woff2,png}"] },
    }),
  ],
});
