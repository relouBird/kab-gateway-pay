import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { Icon, PageTitle, StatusBadge, type IconName } from "@kgpay/ui";
import {
  balanceCardClass,
  featureTileClass,
  heroClass,
  stackClass,
  heroLinkClass,
} from "@kgpay/ui/styles/recipes";
import { ConvergenceLines } from "@kgpay/ui";

function ArrowIcon({ className }: { className: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

function FeatureTile({
  to,
  icon,
  title,
  description,
}: {
  to: string;
  icon: IconName;
  title: string;
  description: string;
}) {
  return (
    <Link
      className={featureTileClass.root}
      to={to}
      style={{ borderRadius: 13 }}
    >
      <span className={featureTileClass.head}>
        <span className={featureTileClass.icon}>
          <Icon name={icon} size={24} />
        </span>
        <ArrowIcon className={featureTileClass.arrow} />
      </span>
      <span className={featureTileClass.title}>{title}</span>
      <span className={featureTileClass.text}>{description}</span>
    </Link>
  );
}

export function HomePage() {
  const { t } = useTranslation();
  return (
    <div className={stackClass.lg}>
      <PageTitle title={t("home.title")} subtitle={t("home.subtitle")} />

      {/* Carte héro : même langage visuel que la sidebar (vert, toujours clair sur vert) */}
      <section
        data-surface="inverse"
        className={balanceCardClass.root}
        aria-labelledby="identity-title"
      >
        <ConvergenceLines />
        <div className={heroClass.content}>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <h2 id="identity-title" className={heroClass.title}>
              {t("home.identity.title")}
            </h2>
            <StatusBadge tone="confirmed" label={t("home.identity.active")} />
          </div>
          <p className={heroClass.text}>{t("home.identity.description")}</p>
          <div className={heroClass.footer}>
            <p className={heroClass.text}>{t("home.customerFile")}</p>
            <Link to="/file" className={heroLinkClass.root}>
              {t("nav.file")}
              <ArrowIcon className={heroLinkClass.arrow} />
            </Link>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-4">
        <FeatureTile
          to="/account"
          icon="key"
          title={t("home.tiles.account.title")}
          description={t("home.tiles.account.description")}
        />
        <FeatureTile
          to="/sessions"
          icon="device"
          title={t("home.tiles.sessions.title")}
          description={t("home.tiles.sessions.description")}
        />
      </div>
    </div>
  );
}
