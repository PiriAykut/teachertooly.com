// The whole app without Laravel, for tests/js/shell.e2e.mjs: npx vite --config tests/js/app.config.js
// With TT_API=http://127.0.0.1:8377 what is not a page goes to a running server (one on test_ tables).
import react from "@vitejs/plugin-react";

const html = `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"></head><body><div id="root"></div><script type="module" src="/resources/js/main.jsx"></script></body></html>`;
const pages = {
  name: "pages",
  configureServer(server) {
    server.middlewares.use(async (request, response, next) => {
      if (!/^\/(board|lab|studio|join|pair|login|admin)(\/|\?|$)/.test(request.url)) return next();
      response.setHeader("content-type", "text/html");
      response.end(await server.transformIndexHtml(request.url, html));
    });
  },
};
const api = process.env.TT_API;
export default {
  plugins: [pages, react()], root: ".", publicDir: "public", cacheDir: process.env.TT_VITE_CACHE,
  server: { port: 5198, strictPort: true, hmr: false, proxy: api ? { "/api": { target: api, changeOrigin: true } } : undefined },
};
