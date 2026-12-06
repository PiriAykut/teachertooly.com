import { Link, useLocation } from "react-router-dom";
import { PiArrowLeftBold } from "react-icons/pi";
import Logo from "./Logo";
import { useI18n } from "../i18n";

export default function Header() {
  const { t } = useI18n();
  const { pathname } = useLocation();
  return (
    <header className={`mx-auto flex w-full ${/^\/admin\/?$/.test(pathname) ? "max-w-[100rem]" : "max-w-5xl"} items-center justify-between gap-3 px-4 pt-4 sm:px-6`}>
      <a href="/" className="min-w-0 rounded-xl" aria-label="TeacherTooly">
        <Logo />
      </a>
      <Link to="/board" className="secondary-button header-back shrink-0">
        <PiArrowLeftBold className="rtl-flip" aria-hidden="true" />
        <span>{t("page.back")}<span className="hidden sm:inline">, {t("page.backToBoard")}</span></span>
      </Link>
    </header>
  );
}
