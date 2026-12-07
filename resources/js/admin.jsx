// The admin panel's entry (resources/views/admin.blade.php). It shares the styles and a few
// small components with the app, but not its account, board, tracking or pairing.
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { HelmetProvider } from "react-helmet-async";
import { I18nProvider } from "./i18n";
import Admin from "./pages/Admin";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <HelmetProvider>
    <I18nProvider>
      <Toaster />
      <BrowserRouter>
        <Admin />
      </BrowserRouter>
    </I18nProvider>
  </HelmetProvider>
);
