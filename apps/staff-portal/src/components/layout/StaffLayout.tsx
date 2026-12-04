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
import { mobileNavLinkClass, navLinkClass } from "./navClasses";

const sidebarLinkClass = `${navLinkClass} min-h-13 text-base`;
const profileCopyClass = "grid min-w-0 gap-1 text-[14px] text-kg-sand-50";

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
    <div className="grid min-h-svh grid-cols-[264px_minmax(0,1fr)] bg-page max-[961px]:block">
      <SkipLink />
      <aside className="sticky top-0 flex h-svh flex-col gap-9 bg-kg-green-900 px-4 pt-8 pb-5 text-kg-sand-50 dark:bg-surface max-[961px]:hidden">
        <Logo tone="dark" />
        <nav className="grid gap-1" aria-label={t("common.primaryNavigation")}>
          {navigationItems.map(({ to, label, icon }) => (
            <NavLink key={to} to={to} className={sidebarLinkClass}>
              <Icon name={icon} />
              <span>{label}</span>
            </NavLink>
          ))}
          {catalogGroups.map((group) =>
            group.items.length === 1 && group.items[0] ? (
              <NavLink
                key={group.id}
                to={group.items[0].to}
                className={sidebarLinkClass}
              >
                <Icon name={group.icon} />
                <span>{group.label}</span>
              </NavLink>
            ) : (
              <NavGroup key={group.id} {...group} />
            ),
          )}
          <NavLink to={sessionsItem.to} className={sidebarLinkClass}>
            <Icon name={sessionsItem.icon} />
            <span>{sessionsItem.label}</span>
          </NavLink>
        </nav>
        <div className="mt-auto flex items-center gap-3 border-t border-kg-sand-50/20 px-2 pt-4 pb-0">
          <span
            className="grid size-10 shrink-0 place-items-center rounded-full border border-kg-sand-50/35 font-mono text-[13px] leading-none font-medium text-kg-sand-yellow"
            aria-hidden="true"
          >
            KG
          </span>
          <span className={profileCopyClass}>
            <strong className="overflow-hidden text-[14px] font-medium text-ellipsis whitespace-nowrap">
              {t("connected.staffLabel")}
            </strong>
            <span className="text-kg-sand-50/72">
              {t("connected.accountDescription")}
            </span>
          </span>
        </div>
      </aside>
      <div className="min-w-0">
        <header className="mx-auto flex w-full max-w-[1280px] min-h-30 items-center justify-between gap-6 px-[clamp(16px,4vw,56px)] pt-6 pb-5 max-[961px]:min-h-[auto] max-[961px]:flex-col max-[961px]:items-start max-[961px]:gap-5 max-[961px]:px-4 max-[961px]:pt-6 max-[961px]:pb-4">
          <div className="min-w-0">
            <p className="m-0 font-mono text-[14px] leading-[1.5] font-medium tracking-[0.04em] text-fg-muted uppercase">
              {date}
            </p>
            <p className="mt-2 mb-0 font-display text-[clamp(30px,3.2vw,40px)] leading-[1.1] font-light tracking-[-0.035em] max-[961px]:text-[32px]">
              {t("connected.greeting")}
            </p>
          </div>
          <div className="flex shrink-0 items-center justify-end gap-2 max-[961px]:w-full max-[961px]:flex-wrap max-[961px]:justify-start">
            <LanguageSwitcher />
            <ConnectedThemeSwitcher />
            <Button
              variant="ghost"
              className="min-h-12 px-3 text-fg"
              icon={<Icon name="logout" />}
              onClick={() => void handleSignOut()}
            >
              {t("logout")}
            </Button>
          </div>
        </header>
        <main
          id="main"
          className="mx-auto w-full max-w-[1280px] px-[clamp(16px,4vw,56px)] pt-2 pb-16 max-[961px]:px-4 max-[961px]:pb-28"
        >
          <Outlet />
        </main>
        <nav
          className="hidden max-[961px]:fixed max-[961px]:inset-x-0 max-[961px]:bottom-0 max-[961px]:z-5 max-[961px]:flex max-[961px]:justify-around max-[961px]:gap-1 max-[961px]:border-t max-[961px]:border-line max-[961px]:bg-surface max-[961px]:px-3 max-[961px]:pt-2 max-[961px]:pb-[calc(8px+env(safe-area-inset-bottom,0px))]"
          aria-label={t("common.primaryNavigation")}
        >
          {mobileItems.map(({ to, label, icon }) => (
            <NavLink key={to} to={to} className={mobileNavLinkClass}>
              <Icon name={icon} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  );
}
