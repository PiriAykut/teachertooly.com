import PropTypes from "prop-types";
import { useI18n } from "../i18n";

// Where the mobile app will live. Both stores say "coming soon" for now: when a store goes
// live, put its address in `url` and the badge becomes a link.
export const stores = [
  { id: "play", name: "Google Play", logo: "/stores/google-play.svg", url: null /* https://play.google.com/store/apps/details?id=com.noktaparantez.teachertooly */ },
  { id: "apple", name: "App Store", logo: "/stores/app-store.svg", url: null },
];

export default function StoreBadges({ className = "" }) {
  const { t } = useI18n();
  return (
    <div className={`store-badges ${className}`.trim()}>
      {stores.map(({ id, name, logo, url }) => {
        const body = (
          <>
            <img src={logo} alt="" />
            <span><small>{url ? "" : t("land.store.soon")}</small><b>{name}</b></span>
          </>
        );
        return url
          ? <a key={id} className="store-badge" href={url} target="_blank" rel="noopener">{body}</a>
          : <span key={id} className="store-badge" data-soon="" role="img" aria-label={`${name}: ${t("land.store.soon")}`}>{body}</span>;
      })}
    </div>
  );
}
StoreBadges.propTypes = { className: PropTypes.string };
