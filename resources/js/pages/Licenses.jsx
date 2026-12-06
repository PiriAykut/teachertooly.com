import PropTypes from "prop-types";
import { Helmet } from "react-helmet-async";
import { PiArrowSquareOutBold, PiCaretDownBold, PiCodeDuotone, PiHeartDuotone, PiImagesDuotone, PiTextAaDuotone } from "react-icons/pi";
import { useI18n } from "../i18n";
import licenses from "../licenses.data";

// The open-source work the site is built on, with each licence's notice, as the licences
// ask. The list of libraries comes from the built site itself (see licenses.data.js).

// Typefaces served by Google Fonts under the SIL Open Font License 1.1.
const fonts = [
  ["Lexend", "The Lexend Project Authors"],
  ["Andika", "SIL International"],
  ["Fredoka", "The Fredoka Project Authors"],
  ["Caveat", "The Caveat Project Authors"],
  ["Merriweather", "The Merriweather Project Authors"],
  ["Readex Pro", "The Readex Pro Project Authors"],
  ["Onest", "The Onest Project Authors"],
  ["Noto Sans Devanagari, Bengali, Arabic, JP", "The Noto Project Authors"],
];

function Entry({ item }) {
  const { t } = useI18n();
  return (
    <li className="lic-entry">
      <div className="lic-entry-top">
        <span className="lic-name">
          {item.name} {item.version && <span className="lic-version">{item.version}</span>}
        </span>
        <span className="lic-badge">{item.license}</span>
      </div>
      {item.copyright.map((line) => <p key={line} className="lic-copy">{line}</p>)}
      <div className="lic-links">
        {item.url && (
          <a className="lic-link" href={item.url} target="_blank" rel="noreferrer">
            {item.url.replace(/^https:\/\/(www\.)?/, "")}
            <PiArrowSquareOutBold aria-hidden="true" />
          </a>
        )}
        {item.standard && (
          <a className="lic-link" href={item.standard} target="_blank" rel="noreferrer">
            {item.license}
            <PiArrowSquareOutBold aria-hidden="true" />
          </a>
        )}
      </div>
      {(item.text || item.notice) && (
        <details className="lic-details">
          <summary>
            {t("licenses.showText")}
            <PiCaretDownBold aria-hidden="true" />
          </summary>
          <pre className="lic-text" dir="ltr">{[item.text, item.notice].filter(Boolean).join("\n\n")}</pre>
        </details>
      )}
    </li>
  );
}

// One group of entries: its name and count on the side, the entries beside it.
function Group({ id, title, count, Icon, hue, children }) {
  return (
    <section aria-labelledby={id} className="ab-group lic-group" style={{ "--hue": hue }}>
      <div className="ab-group-head">
        <span className="ab-group-badge" aria-hidden="true"><Icon /></span>
        <h2 id={id} className="ab-group-title">{title}</h2>
        <span className="ab-group-count">{count}</span>
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

Group.propTypes = {
  id: PropTypes.string.isRequired,
  title: PropTypes.string.isRequired,
  count: PropTypes.number.isRequired,
  Icon: PropTypes.elementType.isRequired,
  hue: PropTypes.number.isRequired,
  children: PropTypes.node.isRequired,
};

Entry.propTypes = { item: PropTypes.object.isRequired };

export default function Licenses() {
  const { t } = useI18n();
  const libraries = licenses.filter((item) => !item.asset);
  const assets = licenses.filter((item) => item.asset);

  return (
    <article className="flex flex-col gap-5">
      <Helmet>
        <title>{`${t("licenses.title")} | TeacherTooly`}</title>
        <link rel="canonical" href="https://teachertooly.com/licenses" />
      </Helmet>
      <header className="lic-hero">
        <span className="lic-hero-icon" aria-hidden="true"><PiHeartDuotone /></span>
        <h1 className="lic-hero-title">{t("licenses.title")}</h1>
        <p className="lic-hero-lead">{t("licenses.lead")}</p>
        <ul className="lic-hero-stats">
          <li><a href="#licenses-assets"><b>{assets.length}</b> {t("licenses.assets")}</a></li>
          <li><a href="#licenses-libraries"><b>{libraries.length}</b> {t("licenses.libraries")}</a></li>
          <li><a href="#licenses-fonts"><b>{fonts.length}</b> {t("licenses.fonts")}</a></li>
        </ul>
      </header>

      <Group id="licenses-assets" title={t("licenses.assets")} count={assets.length} Icon={PiImagesDuotone} hue={345}>
        <ul className="lic-list">{assets.map((item) => <Entry key={item.name} item={item} />)}</ul>
      </Group>

      <Group id="licenses-libraries" title={t("licenses.libraries")} count={libraries.length} Icon={PiCodeDuotone} hue={217}>
        <ul className="lic-list">{libraries.map((item) => <Entry key={item.name} item={item} />)}</ul>
      </Group>

      <Group id="licenses-fonts" title={t("licenses.fonts")} count={fonts.length} Icon={PiTextAaDuotone} hue={265}>
        <p className="lic-note">
          {t("licenses.fontsNote")}{" "}
          <a className="lic-link inline-flex" href="https://openfontlicense.org" target="_blank" rel="noreferrer">
            SIL Open Font License 1.1 <PiArrowSquareOutBold aria-hidden="true" />
          </a>
        </p>
        <ul className="lic-fonts">
          {fonts.map(([name, owner]) => (
            <li key={name}>
              <span className="lic-font-mark" aria-hidden="true">Aa</span>
              <span className="min-w-0">
                <span className="lic-name">{name}</span>
                <span className="lic-copy block">Copyright {owner}</span>
              </span>
            </li>
          ))}
        </ul>
      </Group>
    </article>
  );
}
