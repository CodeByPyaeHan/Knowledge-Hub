import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";
// https://vite.dev/config/
export default defineConfig({
  base: "./",
  plugins: [
    tailwindcss(),
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.ico", "apple-touch-icon.png"],
      manifest: {
        name: "Knowledge Hub",
        short_name: "KHub",
        description: "Knowledge Hub Educational Games",
        theme_color: "#0f172a", // သင့် app နောက်ခံအရောင်နဲ့ ညှိပါ
        icons: [
          {
            src: "/android-chrome-192x192.png",
            sizes: "192x192",
            type: "image/png",
            purpose: "any maskable", // ဒါလေးပါမှ android မှာ install ရတာ လွယ်ပါတယ်
          },
          {
            src: "/android-chrome-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any maskable",
          },
        ],
      },
      workbox: {
        // အသံနဲ့ ဗီဒီယိုဖိုင်တွေကိုပါ offline ရအောင် cache လုပ်ခိုင်းတာပါ
        globPatterns: ["**/*.{js,css,html,ico,png,jpg,jpeg,webp,svg,mp3,wav,mp4}"],
        // Include larger bundled images (for example milk.jpg at ~2.25 MB).
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
      },
    }),
  ],
  server: {
    allowedHosts: true,
  },
});
