import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { Icon, Notice, PageTitle, StatusBadge } from "@kgpay/ui";
import {
  cardClass,
  cardSectionClass,
  stackClass,
  tileClass,
} from "@kgpay/ui/styles/recipes";

export function HomePage() {
  const { t } = useTranslation();
  return (
    <div className={stackClass.lg}>
      <PageTitle title={t("home.title")} subtitle={t("home.subtitle")} />
      <section
        className={`${cardClass} ${cardSectionClass}`}
        aria-labelledby="identity-title"
      >
        <h2 id="identity-title">{t("home.identity.title")}</h2>
        <StatusBadge tone="confirmed" label={t("home.identity.active")} />
        <p className="text-fg-muted">{t("home.identity.description")}</p>
        <Notice tone="info">
          {t("home.customerFile")} <Link to="/file">{t("nav.file")}</Link>
        </Notice>
      </section>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-4">
        <Link className={tileClass} to="/account">
          <Icon name="key" size={24} />
          <span className="font-display text-lg font-medium">
            {t("home.tiles.account.title")}
          </span>
          <span className="text-fg-muted">
            {t("home.tiles.account.description")}
          </span>
        </Link>
        <Link className={tileClass} to="/sessions">
          <Icon name="device" size={24} />
          <span className="font-display text-lg font-medium">
            {t("home.tiles.sessions.title")}
          </span>
          <span className="text-fg-muted">
            {t("home.tiles.sessions.description")}
          </span>
        </Link>
      </div>
    </div>
  );
}
