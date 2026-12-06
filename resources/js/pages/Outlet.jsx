import { Link, Outlet, useLocation } from "react-router-dom";
import Header from "../components/Header";
import { useI18n } from "../i18n";

export default function PageLayout() {
  const { t } = useI18n();
  const { pathname } = useLocation();
  // The account's pages (signing in included) have no footer.
  const plain = /^\/(profile|class|admin|pair|login|register|forgot-password|reset-password)\/?$/.test(pathname);
  // The admin table needs the room: full width on all but very large screens.
  const wide = /^\/admin\/?$/.test(pathname);
  // The landing page (/about) runs edge to edge and brings its own bar and footer.
  const landing = /^\/about\/?$/.test(pathname);
  return (
    <div className="page-shell">
      <Header />
      {landing ? (
        <main className="flex-1"><Outlet /></main>
      ) : (
        <main className={`mx-auto w-full ${wide ? "max-w-[100rem]" : "max-w-5xl"} flex-1 px-4 py-8 sm:px-6 sm:py-12`}>
          <Outlet />
        </main>
      )}
      {!plain && !landing && (
        <footer className="flex items-center justify-center gap-6 px-4 pb-8 text-sm font-medium text-slate-500">
          <Link to="/licenses" className="underline-offset-2 hover:text-brand-700 hover:underline">{t("licenses.title")}</Link>
          <Link to="/privacy" className="underline-offset-2 hover:text-brand-700 hover:underline">{t("privacy.link")}</Link>
        </footer>
      )}
    </div>
  );
}
