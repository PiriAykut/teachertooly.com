import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { useI18n } from "../i18n";

export default function NotFound() {
  const { t } = useI18n();
  return (
    <section className="surface flex flex-col items-center gap-3 rounded-3xl px-6 py-14 text-center">
      <Helmet>
        <title>{`TeacherTooly - ${t("notFound.metaTitle")}`}</title>
        <meta name="robots" content="noindex" />
      </Helmet>
      <p className="text-7xl font-semibold tabular-nums tracking-tight text-brand-700">404</p>
      <h1 className="text-2xl font-semibold tracking-tight">{t("notFound.title")}</h1>
      <p className="text-lg text-slate-600">{t("notFound.body")}</p>
      <Link className="primary-button mt-3" to="/board">{t("notFound.back")}</Link>
    </section>
  );
}
