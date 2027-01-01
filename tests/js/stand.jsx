/* eslint-disable react/prop-types */
// One tool alone on a page, for looking at it while it is made (tests/js/shot.mjs).
//   /tests/js/stand.html?tool=fractions&lang=tr&width=680
import "../../resources/js/index.css";
import "../../resources/js/modules/modules.css";
import { Suspense } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { Toaster } from "react-hot-toast";

const ask = new URLSearchParams(location.search);
localStorage.setItem("ftt-language", ask.get("lang") ?? "tr");
const { I18nProvider } = await import("../../resources/js/i18n.jsx");
await import("../../resources/js/theme.js");
const { lazyTools } = await import("../../resources/js/modules/loaders.js");
const found = lazyTools.find((tool) => tool.id === ask.get("tool"));
const width = Number(ask.get("width")) || found?.width || 400;
createRoot(document.getElementById("root")).render(
  <MemoryRouter><I18nProvider><Toaster />
    <section className="classroom-panel" data-idle="false" style={{ position: "relative", width, maxHeight: "none", margin: 16 }}>
      <div className="classroom-panel-content" style={{ maxHeight: "none" }}>
        <Suspense fallback="…">{found ? <found.Tool /> : <p>no tool</p>}</Suspense>
      </div>
    </section>
  </I18nProvider></MemoryRouter>,
);
