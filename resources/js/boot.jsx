// The app itself. Loaded by main.jsx once the visit is ready (see session.js).
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import "./index.css";
import "./theme";
import { Toaster } from "react-hot-toast";
import { HelmetProvider } from "react-helmet-async";
import { I18nProvider } from "./i18n";
import { startTracking } from "./track";
import { startPairing } from "./pair";
import "./modules/live/shared";
import { startVisibility } from "./modules/visibility";

const helmetContext = {};
startTracking();
startPairing();
startVisibility();

ReactDOM.createRoot(document.getElementById("root")).render(
  <>
    <HelmetProvider context={helmetContext}>
      <I18nProvider>
        <Toaster />
        <App />
      </I18nProvider>
    </HelmetProvider>
  </>
);
