import fs from "node:fs";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

// Laravel's @vite (resources/views/app.blade.php) reads public/hot while the dev server runs,
// and public/build/manifest.json after a build.
const DEV = "http://127.0.0.1:5174";
const hotFile = () => ({
  name: "laravel-hot-file",
  apply: "serve",
  configureServer(server) {
    const remove = () => fs.rmSync("public/hot", { force: true });
    server.httpServer?.once("listening", () => fs.writeFileSync("public/hot", DEV));
    process.on("exit", remove);
    for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => process.exit());
  },
});

export default defineConfig(({ command }) => ({
  base: command === "build" ? "/build/" : "/",
  // public/ belongs to Laravel: nothing is copied from it.
  publicDir: false,
  server: { host: "127.0.0.1", port: 5174, strictPort: true, origin: DEV },
  build: {
    outDir: "public/build",
    emptyOutDir: true,
    manifest: "manifest.json",
    rollupOptions: {
      input: ["resources/js/main.jsx", "resources/js/admin.jsx", "resources/js/index.css"],
      // Many web servers do not know .mjs and send it as a plain download, which the browser
      // refuses to run (the PDF worker): such files are written as .js.
      output: { assetFileNames: ({ name, names }) => ((names?.[0] ?? name)?.endsWith(".mjs") ? "assets/[name]-[hash].js" : "assets/[name]-[hash][extname]") },
    },
  },
  plugins: [
    react(),
    hotFile(),
    VitePWA({
      // The worker sits at the site's root, so it covers every page.
      outDir: "public",
      injectRegister: false,
      manifest: false,
      workbox: {
        globPatterns: ["build/assets/**/*.{js,css}", "favicon.ico", "icon.svg", "apple-touch-icon.png", "pwa-*.png"],
        dontCacheBustURLsMatching: /build\/assets\//,
        // The app's page is made by Laravel; this copy is what opens without a connection.
        additionalManifestEntries: [{ url: "/board", revision: String(Date.now()) }],
        navigateFallback: null,
        skipWaiting: true,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        runtimeCaching: [{
          // The ready puzzle pictures: kept once seen, so they open without a connection.
          urlPattern: ({ url }) => url.pathname.startsWith("/puzzles/"),
          handler: "CacheFirst",
          options: { cacheName: "puzzles", expiration: { maxEntries: 120 } },
        }, {
          urlPattern: ({ request, url }) => request.mode === "navigate" && !/^\/$|^\/(api|up|tools|about|admin)(\/|$)|\.\w+$/.test(url.pathname),
          handler: "NetworkOnly",
          options: { precacheFallback: { fallbackURL: "/board" } },
        }],
      },
    }),
  ],
}));
