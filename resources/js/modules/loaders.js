import { lazy } from "react";
import { fetchPart } from "./fetchPart";
import { moduleTools } from "./registry";
import { wordsReady } from "../words";

// Each tool of the modules is a file of its own, fetched when it is first opened:
// "fractions" of lab is ./lab/Fractions.jsx. The file's name is the id with a capital.
const files = import.meta.glob(["./board/*.jsx", "./lab/*.jsx", "./studio/*.jsx", "./live/*.jsx"]);
const fileOf = (id) => Object.keys(files).find((path) => path.split("/").pop().toLowerCase() === `${id}.jsx`);

export const lazyTools = moduleTools.filter((tool) => tool.ready && fileOf(tool.id)).map((tool) => ({ ...tool, Tool: lazy(() => Promise.all([fetchPart(files[fileOf(tool.id)]), wordsReady()]).then(([found]) => found)) }));
