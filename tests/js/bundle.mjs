import { build } from "esbuild";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

// The app's own source (JSX, import.meta.env) made loadable by Node: bundles `code`, whose
// imports are relative to resources/js, and gives back what it exports.
export async function load(code) {
  const outfile = join(mkdtempSync(join(process.env.TT_TMP ?? tmpdir(), "tt-")), "bundle.mjs");
  await build({
    stdin: { contents: code, resolveDir: join(process.cwd(), "resources/js"), loader: "jsx" },
    outfile, bundle: true, format: "esm", platform: "node", jsx: "automatic", logLevel: "error",
    banner: { js: 'import { createRequire } from "node:module"; const require = createRequire(import.meta.url);' },
    define: { "import.meta.env": JSON.stringify({ PROD: false, DEV: false, VITE_API_URL: "http://localhost" }) },
    loader: { ".css": "empty", ".png": "dataurl", ".svg": "dataurl" },
  });
  return import(pathToFileURL(outfile));
}
