// The stand page alone, without Laravel: npx vite --config tests/js/stand.config.js
import react from "@vitejs/plugin-react";

export default { plugins: [react()], root: ".", publicDir: "public", server: { port: 5199, strictPort: true, hmr: false }, cacheDir: process.env.TT_VITE_CACHE };
