import { Link, Outlet, useLocation } from "react-router-dom";
import Header from "../components/Header";
import { useI18n } from "../i18n";

export default function PageLayout() {
  const { t } = useI18n();
  const { pathname } = useLocation();
  // The account's pages (signing in included) have no links in the footer, only the copyright.
  const plain = /^\/(profile(\/analytics)?|class(\/.*)?|pair|login|register|forgot-password|reset-password)\/?$/.test(pathname);
  // The landing page (/about) runs edge to edge and brings its own bar and footer.
  const landing = /^\/about\/?$/.test(pathname);
  return (
    <div className="page-shell">
      <Header />
      {landing ? (
        <main className="flex-1"><Outlet /></main>
      ) : (
        <main className={`mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-12`}>
          <Outlet />
        </main>
      )}
      {!landing && (
        <footer className="px-4 pb-6 text-sm font-medium text-slate-500">
          {!plain && (
            <nav className="mb-4 flex items-center justify-center gap-6">
              <Link to="/licenses" className="underline-offset-2 hover:text-brand-700 hover:underline">{t("licenses.title")}</Link>
              <a href="/api-docs" className="underline-offset-2 hover:text-brand-700 hover:underline">REST API</a>
              <Link to="/privacy" className="underline-offset-2 hover:text-brand-700 hover:underline">{t("privacy.link")}</Link>
            </nav>
          )}
          <p className="mx-auto max-w-5xl border-t border-slate-200 pt-4 text-center font-normal" dir="ltr">&copy; 2026 Nokta Parantez</p>
        </footer>
      )}
    </div>
  );
}
