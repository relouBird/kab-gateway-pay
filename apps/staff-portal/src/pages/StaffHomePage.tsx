import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import {
  ConvergenceLines,
  Icon,
  PageTitle,
  StatusBadge,
  type IconName,
} from "@kgpay/ui";
import {
  balanceCardClass,
  featureTileClass,
  heroClass,
  heroLinkClass,
  stackClass,
} from "@kgpay/ui/styles/recipes";
import { hasCustomerPermission } from "../services/customerService";
import { hasPartnerPermission } from "../services/partnerService";
import { useSessionStore } from "../stores/sessionStore";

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

interface StaffTile {
  to: string;
  icon: IconName;
  title: string;
  description: string;
}

function FeatureTile({ tile }: { tile: StaffTile }) {
  return (
    <Link
      className={featureTileClass.root}
      to={tile.to}
      style={{ borderRadius: 13 }}
    >
      <span className={featureTileClass.head}>
        <span className={featureTileClass.icon}>
          <Icon name={tile.icon} size={24} />
        </span>
        <ArrowIcon className={featureTileClass.arrow} />
      </span>
      <span className={featureTileClass.title}>{tile.title}</span>
      <span className={featureTileClass.text}>{tile.description}</span>
    </Link>
  );
}

/**
 * Page d'accueil du personnel : même langage visuel que l'espace client
 * (carte héro verte, marque convergente, tuiles d'accès). Les raccourcis sont
 * conditionnés par les rôles/permissions réels ; le backend reste l'autorité.
 */
export function StaffHomePage() {
  const { t } = useTranslation();
  const roles = useSessionStore((state) => state.roles);
  const isGlobalAdmin = roles.includes("GLOBAL_SUPER_ADMIN");

  const tiles: StaffTile[] = [];
  if (isGlobalAdmin) {
    tiles.push({
      to: "/admin",
      icon: "shield",
      title: t("staffHome.tiles.admin.title"),
      description: t("staffHome.tiles.admin.description"),
    });
  }
  if (hasCustomerPermission("customer.file.read")) {
    tiles.push({
      to: "/customers/files",
      icon: "user",
      title: t("staffHome.tiles.customerFiles.title"),
      description: t("staffHome.tiles.customerFiles.description"),
    });
  }
  if (hasCustomerPermission("customer.catalog.read")) {
    tiles.push({
      to: "/customers/catalogs",
      icon: "list",
      title: t("staffHome.tiles.customerCatalogs.title"),
      description: t("staffHome.tiles.customerCatalogs.description"),
    });
  }
  if (hasPartnerPermission("partner.catalog.read")) {
    tiles.push({
      to: "/catalog/partners/active",
      icon: "key",
      title: t("staffHome.tiles.partnerCatalog.title"),
      description: t("staffHome.tiles.partnerCatalog.description"),
    });
  }
  tiles.push({
    to: "/my-sessions",
    icon: "device",
    title: t("staffHome.tiles.sessions.title"),
    description: t("staffHome.tiles.sessions.description"),
  });

  const primary = tiles[0];

  return (
    <div className={stackClass.lg}>
      <PageTitle
        title={t("staffHome.title")}
        subtitle={t("staffHome.subtitle")}
      />

      <section
        data-surface="inverse"
        className={balanceCardClass.root}
        aria-labelledby="staff-space-title"
      >
        <ConvergenceLines />
        <div className={heroClass.content}>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <h2 id="staff-space-title" className={heroClass.title}>
              {t("staffHome.identity.title")}
            </h2>
            <StatusBadge
              tone="confirmed"
              label={t("staffHome.identity.active")}
            />
          </div>
          <p className={heroClass.text}>
            {t("staffHome.identity.description")}
          </p>
          {primary ? (
            <div className={heroClass.footer}>
              <p className={heroClass.text}>{t("staffHome.primaryHint")}</p>
              <Link to={primary.to} className={heroLinkClass.root}>
                {primary.title}
                <ArrowIcon className={heroLinkClass.arrow} />
              </Link>
            </div>
          ) : null}
        </div>
      </section>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-4">
        {tiles.map((tile) => (
          <FeatureTile key={tile.to} tile={tile} />
        ))}
      </div>
    </div>
  );
}
