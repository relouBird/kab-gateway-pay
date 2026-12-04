import { useTranslation } from "react-i18next";
import { Outlet, useNavigate } from "react-router";
import {
  AppShell,
  MobileShellNav,
  PageShellHeader,
  SidebarShell,
  SidebarShellLink,
  type IconName,
} from "@kgpay/ui";
import { signOut } from "../../services/sessionManager";
import { SkipLink } from "./AuthLayout";

/** Gabarit de l'espace client connecté. */
export function AppLayout() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();

  const items: { to: string; label: string; icon: IconName; end?: boolean }[] =
    [
      { to: "/", label: t("nav.home"), icon: "home", end: true },
      { to: "/file", label: t("nav.file"), icon: "shield" },
      { to: "/account", label: t("nav.account"), icon: "key" },
      { to: "/sessions", label: t("nav.sessions"), icon: "device" },
    ];

  async function handleSignOut() {
    await signOut();
    void navigate("/login", { replace: true });
  }

  return (
    <AppShell
      skipLink={<SkipLink />}
      sidebar={
        <SidebarShell
          navLabel={t("nav.label")}
          profile={{
            label: t("connected.customerLabel"),
            description: t("connected.accountDescription"),
          }}
        >
          {items.map((item) => (
            <SidebarShellLink key={item.to} {...item} />
          ))}
        </SidebarShell>
      }
      header={
        <PageShellHeader
          locale={i18n.language}
          logoutLabel={t("nav.logout")}
          onSignOut={() => void handleSignOut()}
        />
      }
      mobileNav={<MobileShellNav label={t("nav.label")} items={items} />}
    >
      <Outlet />
    </AppShell>
  );
}
