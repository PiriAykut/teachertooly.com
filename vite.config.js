import fs from "node:fs";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

// Laravel's @vite (resources/views/app.blade.php) reads public/hot while the dev server runs,
// and public/build/manifest.json after a build.
// A port of its own: 5173 and up are what other Vite projects take by themselves.
const PORT = 5184;
const DEV = `http://127.0.0.1:${PORT}`;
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
  server: { host: "127.0.0.1", port: PORT, strictPort: true, origin: DEV,
    // What a build, Laravel or the phone app writes is not the site's source: following those
    // tens of thousands of files held up every tool that was opened.
    watch: { ignored: ["**/.mobile/**", "**/vendor/**", "**/storage/**", "**/public/**", "**/docs/**", "**/database/**"] },
    // Made ready at the start, not when a tool is first opened.
    warmup: { clientFiles: ["resources/js/boot.jsx", "resources/js/modules/*/*.jsx"] },
  },
  // Found one by one while tools are opened, each of these would reload the whole page.
  optimizeDeps: {
    include: ["react", "react/jsx-dev-runtime", "react-dom/client", "prop-types", "react-router-dom", "react-helmet-async", "react-hot-toast", "react-icons/pi", "react-icons/fa", "react-icons/fc", "dexie", "fflate", "html-to-image", "qrcode", "pdfjs-dist/legacy/build/pdf.min.mjs", "three",
      ...["controls/OrbitControls", "environments/RoomEnvironment", "geometries/RoundedBoxGeometry", "libs/meshopt_decoder.module", "loaders/GLTFLoader", "utils/BufferGeometryUtils"].map((file) => `three/examples/jsm/${file}.js`)],
  },
  build: {
    outDir: "public/build",
    emptyOutDir: true,
    manifest: "manifest.json",
    rollupOptions: {
      input: ["resources/js/main.jsx", "resources/js/admin.jsx", "resources/js/index.css"],
      // Many web servers do not know .mjs and send it as a plain download, which the browser
      // refuses to run (the PDF worker): such files are written as .js.
      output: { manualChunks: (id) => (/node_modules[\\/]three[\\/]/.test(id) ? "three" : undefined), assetFileNames: ({ name, names }) => ((names?.[0] ?? name)?.endsWith(".mjs") ? "assets/[name]-[hash].js" : "assets/[name]-[hash][extname]") },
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
        // The 3D kit is large and only some tools need it: kept once used (below), not fetched ahead.
        globIgnores: ["build/assets/*3d-*.js", "build/assets/three-*.js", "build/assets/{ar,bn,de,es,fr,hi,id,it,ja,nl,pt,ru,ur}-????????.js"],
        dontCacheBustURLsMatching: /build\/assets\//,
        // The app's page is made by Laravel; this copy is what opens without a connection. Kept under
        // an address nobody visits: a kept "/board" would be shown instead of the site's own, old as it is.
        additionalManifestEntries: [{ url: "/board?offline", revision: String(Date.now()) }],
        navigateFallback: null,
        skipWaiting: true,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        runtimeCaching: [{
          // The texts of one language (resources/js/words): only the one in use is kept.
          urlPattern: ({ url }) => /^\/build\/assets\/[a-z]{2}-[\w-]{8}\.js$/.test(url.pathname),
          handler: "CacheFirst",
          options: { cacheName: "words", expiration: { maxEntries: 6 } },
        }, {
          // 3D models and the code that shows them.
          urlPattern: ({ url }) => /^\/models\/|^\/build\/assets\/(three|\w*3d)-/.test(url.pathname),
          handler: "StaleWhileRevalidate",
          options: { cacheName: "models", expiration: { maxEntries: 60 } },
        }, {
          // The ready puzzle pictures: kept once seen, so they open without a connection.
          urlPattern: ({ url }) => url.pathname.startsWith("/puzzles/"),
          handler: "CacheFirst",
          options: { cacheName: "puzzles", expiration: { maxEntries: 120 } },
        }, {
          urlPattern: ({ request, url }) => request.mode === "navigate" && !/^\/$|^\/(api|up|tools|about|admin)(\/|$)|\.\w+$/.test(url.pathname),
          handler: "NetworkOnly",
          options: { precacheFallback: { fallbackURL: "/board?offline" } },
        }],
      },
    }),
  ],
}));
