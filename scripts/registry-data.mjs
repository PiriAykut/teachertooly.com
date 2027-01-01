// Writes resources/seo/modules.json: the modules and the ids of their tools, from the app's own
// list (resources/js/modules/registry.js), for the server to check names against.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";

const out = path.resolve("node_modules/.cache/registry.mjs");
await build({ entryPoints: ["resources/js/modules/registry.js"], bundle: true, platform: "node", format: "esm", packages: "external", outfile: out, logLevel: "error" });
const { MODULES, allToolIds, moduleOf } = await import(`${pathToFileURL(out).href}?${Date.now()}`);
fs.mkdirSync("resources/seo", { recursive: true });
fs.writeFileSync("resources/seo/modules.json", `${JSON.stringify({ modules: MODULES, tools: Object.fromEntries(allToolIds.map((id) => [id, moduleOf(id)])) }, null, 1)}\n`);
