import { useTranslation } from "react-i18next";
import { NavLink, Outlet, useNavigate } from "react-router";
import { signOut } from "../../services/sessionManager";
import { hasCustomerPermission } from "../../services/customerService";
import { hasPartnerPermission } from "../../services/partnerService";
import { NavGroup, type NavGroupProps } from "./NavGroup";
import { useSessionStore } from "../../stores/sessionStore";
import {
  Button,
  ConnectedThemeSwitcher,
  Icon,
  LanguageSwitcher,
  Logo,
  type IconName,
} from "@kgpay/ui";
import { SkipLink } from "./AuthLayout";
import "@kgpay/ui/styles/connected-layout.css";

export function StaffLayout() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const isGlobalAdmin = useSessionStore((state) =>
    state.roles.includes("GLOBAL_SUPER_ADMIN"),
  );
  const date = new Intl.DateTimeFormat(i18n.language, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());
  const navigationItems: {
    to: string;
    label: string;
    icon: IconName;
  }[] = [];
  const catalogGroups: NavGroupProps[] = [];
  if (isGlobalAdmin) {
    navigationItems.push({ to: "/admin", label: t("admin"), icon: "shield" });
  }
  if (hasCustomerPermission("customer.file.read")) {
    navigationItems.push({
      to: "/customers/files",
      label: t("customerFiles.title"),
      icon: "shield",
    });
  }
  if (hasCustomerPermission("customer.catalog.read")) {
    catalogGroups.push({
      id: "customers",
      label: t("catalog:nav.customers"),
      icon: "list",
      prefix: "/customers/catalogs",
      items: [
        { to: "/customers/catalogs", label: t("customerFiles.catalogs") },
      ],
    });
  }
  const partnerItems: NavGroupProps["items"] = [];
  if (hasPartnerPermission("partner.catalog.read")) {
    partnerItems.push(
      { to: "/catalog/partners/active", label: t("catalog:nav.active") },
      { to: "/catalog/partners/versions", label: t("catalog:nav.versions") },
      { to: "/catalog/partners/drafts", label: t("catalog:nav.drafts") },
    );
  }
  if (hasPartnerPermission("partner.catalog.approve-publication")) {
    partnerItems.push({
      to: "/catalog/partners/approvals",
      label: t("catalog:nav.approvals"),
    });
  }
  if (hasPartnerPermission("partner.catalog.read")) {
    partnerItems.push(
      { to: "/catalog/partners/history", label: t("catalog:nav.history") },
      { to: "/catalog/partners/media", label: t("catalog:nav.media") },
    );
  }
  if (partnerItems.length) {
    catalogGroups.push({
      id: "partners",
      label: t("catalog:nav.partners"),
      icon: "list",
      prefix: "/catalog/partners",
      items: partnerItems,
    });
  }
  const sessionsItem = {
    to: "/my-sessions",
    label: t("sessions"),
    icon: "device" as IconName,
  };
  const mobileItems = [
    ...navigationItems,
    ...catalogGroups.map((group) => ({
      to: group.items[0]?.to ?? group.prefix,
      label: group.label,
      icon: group.icon,
    })),
    sessionsItem,
  ];

  async function handleSignOut() {
    try {
      await signOut();
    } catch {
      useSessionStore.getState().clearSession();
    }
    void navigate("/login", { replace: true });
  }

  return (
    <div className="app-shell app-shell--connected">
      <SkipLink />
      <aside className="app-shell__sidebar">
        <Logo tone="dark" className="app-shell__logo" />
        <nav
          className="app-shell__nav"
          aria-label={t("common.primaryNavigation")}
        >
          {navigationItems.map(({ to, label, icon }) => (
            <NavLink key={to} to={to}>
              <Icon name={icon} />
              <span>{label}</span>
            </NavLink>
          ))}
          {catalogGroups.map((group) =>
            group.items.length === 1 && group.items[0] ? (
              <NavLink key={group.id} to={group.items[0].to}>
                <Icon name={group.icon} />
                <span>{group.label}</span>
              </NavLink>
            ) : (
              <NavGroup key={group.id} {...group} />
            ),
          )}
          <NavLink to={sessionsItem.to}>
            <Icon name={sessionsItem.icon} />
            <span>{sessionsItem.label}</span>
          </NavLink>
        </nav>
        <div className="app-shell__profile">
          <span className="app-shell__profile-mark" aria-hidden="true">
            KG
          </span>
          <span className="app-shell__profile-copy">
            <strong>{t("connected.staffLabel")}</strong>
            <span>{t("connected.accountDescription")}</span>
          </span>
        </div>
      </aside>
      <div className="app-shell__content">
        <header className="app-shell__header">
          <div className="app-shell__intro">
            <p className="app-shell__date">{date}</p>
            <p className="app-shell__greeting">{t("connected.greeting")}</p>
          </div>
          <div className="app-shell__tools">
            <LanguageSwitcher />
            <ConnectedThemeSwitcher />
            <Button
              variant="ghost"
              icon={<Icon name="logout" />}
              onClick={() => void handleSignOut()}
            >
              {t("logout")}
            </Button>
          </div>
        </header>
        <main id="main" className="app-shell__main">
          <Outlet />
        </main>
        <nav
          className="app-shell__mobile-nav"
          aria-label={t("common.primaryNavigation")}
        >
          {mobileItems.map(({ to, label, icon }) => (
            <NavLink key={to} to={to}>
              <Icon name={icon} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  );
}
