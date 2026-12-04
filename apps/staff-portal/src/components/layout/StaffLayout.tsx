import { useTranslation } from "react-i18next";
import { Outlet, useNavigate } from "react-router";
import {
  AppShell,
  MobileShellNav,
  PageShellHeader,
  SidebarShell,
  SidebarGroup,
  SidebarShellLink,
  type IconName,
  type SidebarGroupProps,
} from "@kgpay/ui";

import { signOut } from "../../services/sessionManager";
import { hasCustomerPermission } from "../../services/customerService";
import { hasPartnerPermission } from "../../services/partnerService";
import { useSessionStore } from "../../stores/sessionStore";
import { SkipLink } from "./AuthLayout";

export function StaffLayout() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const isGlobalAdmin = useSessionStore((state) =>
    state.roles.includes("GLOBAL_SUPER_ADMIN"),
  );

  const links: { to: string; label: string; icon: IconName }[] = [];
  if (isGlobalAdmin) {
    links.push({ to: "/", label: t("staffHome.nav"), icon: "home" });
    links.push({ to: "/admin", label: t("admin"), icon: "shield" });
  }
  if (hasCustomerPermission("customer.file.read")) {
    links.push({
      to: "/customers/files",
      label: t("customerFiles.title"),
      icon: "shield",
    });
  }

  const groups: SidebarGroupProps[] = [];
  if (hasCustomerPermission("customer.catalog.read")) {
    groups.push({
      id: "customers",
      label: t("catalog:nav.customers"),
      icon: "list",
      prefix: "/customers/catalogs",
      items: [
        { to: "/customers/catalogs", label: t("customerFiles.catalogs") },
      ],
    });
  }

  const partnerItems: SidebarGroupProps["items"] = [];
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
    groups.push({
      id: "partners",
      label: t("catalog:nav.partners"),
      icon: "list",
      prefix: "/catalog/partners",
      items: partnerItems,
    });
  }

  const sessions = {
    to: "/my-sessions",
    label: t("sessions"),
    icon: "device" as IconName,
  };

  const mobileItems = [
    ...links,
    ...groups.map((group) => ({
      to: group.items[0]?.to ?? group.prefix,
      label: group.label,
      icon: group.icon,
    })),
    sessions,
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
    <AppShell
      skipLink={<SkipLink />}
      sidebar={
        <SidebarShell
          navLabel={t("common.primaryNavigation")}
          profile={{
            label: t("connected.staffLabel"),
            description: t("connected.accountDescription"),
          }}
        >
          {links.map((link) => (
            <SidebarShellLink key={link.to} {...link} />
          ))}
          {groups.map((group) => (
            <SidebarGroup key={group.id} {...group} />
          ))}
          <SidebarShellLink {...sessions} />
        </SidebarShell>
      }
      header={
        <PageShellHeader
          locale={i18n.language}
          logoutLabel={t("logout")}
          onSignOut={() => void handleSignOut()}
        />
      }
      mobileNav={
        <MobileShellNav
          label={t("common.primaryNavigation")}
          items={mobileItems}
        />
      }
    >
      <Outlet />
    </AppShell>
  );
}
