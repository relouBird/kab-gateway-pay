import { useTranslation } from "react-i18next";
import { NavLink, Outlet, useNavigate } from "react-router";
import { signOut } from "../../services/sessionManager";
import {
  Button,
  ConnectedThemeSwitcher,
  Icon,
  LanguageSwitcher,
  Logo,
  type IconName,
} from "@kgpay/ui";
import { SkipLink } from "./AuthLayout";

const sidebarLinkClass =
  "flex min-h-13 items-center gap-3 rounded-md px-3 text-base font-normal text-kg-sand-50/[0.82] no-underline transition-[background-color,color] duration-fast ease-kg hover:bg-kg-sand-50/10 hover:text-kg-sand-50 aria-[current=page]:bg-kg-sand-50/[0.12] aria-[current=page]:text-kg-sand-50 aria-[current=page]:shadow-[inset_3px_0_0_var(--kg-sand-yellow)] [&>svg]:shrink-0";

const mobileLinkClass =
  "flex min-h-14 min-w-0 flex-1 basis-0 flex-col items-center justify-center gap-1 rounded-md text-center text-sm leading-[1.2] text-fg-muted no-underline aria-[current=page]:bg-kg-ochre/[0.12] aria-[current=page]:font-semibold aria-[current=page]:text-kg-green-900 dark:aria-[current=page]:text-kg-sand-yellow";

/** Gabarit de l'espace connecté. */
export function AppLayout() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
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
    end?: boolean;
  }[] = [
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
    <div className="grid min-h-svh grid-cols-[264px_minmax(0,1fr)] gap-0 bg-page max-[960px]:block max-[960px]:min-h-svh max-[960px]:pb-0">
      <SkipLink />
      <aside className="sticky top-0 flex h-svh flex-col gap-9 bg-kg-green-900 px-4 pt-8 pb-5 text-kg-sand-50 max-[960px]:hidden dark:bg-surface">
        <Logo tone="dark" />
        <nav className="grid gap-1" aria-label={t("nav.label")}>
          {navigationItems.map(({ to, label, icon, end }) => (
            <NavLink key={to} to={to} end={end} className={sidebarLinkClass}>
              <Icon name={icon} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto flex items-center gap-3 border-t border-kg-sand-50/20 px-2 pt-4">
          <span
            className="grid size-10 shrink-0 place-items-center rounded-full border border-kg-sand-50/35 font-mono text-[13px] leading-none font-medium text-kg-sand-yellow"
            aria-hidden="true"
          >
            KG
          </span>
          <span className="grid min-w-0 gap-1 text-sm text-kg-sand-50">
            <strong className="overflow-hidden text-sm font-medium text-ellipsis whitespace-nowrap">
              {t("connected.customerLabel")}
            </strong>
            <span className="text-kg-sand-50/72">
              {t("connected.accountDescription")}
            </span>
          </span>
        </div>
      </aside>
      <div className="min-w-0">
        <header className="mx-auto flex min-h-30 w-full max-w-7xl items-center justify-between gap-6 border-0 bg-transparent px-[clamp(16px,4vw,56px)] pt-6 pb-5 max-[960px]:min-h-auto max-[960px]:flex-col max-[960px]:items-start max-[960px]:gap-5 max-[960px]:px-4 max-[960px]:pt-6 max-[960px]:pb-4">
          <div className="min-w-0">
            <p className="m-0 font-mono text-sm leading-normal font-medium tracking-[0.04em] text-fg-muted uppercase">
              {date}
            </p>
            <p className="mt-2 font-display text-[clamp(30px,3.2vw,40px)] leading-[1.1] font-light tracking-[-0.035em] max-[960px]:text-[32px]">
              {t("connected.greeting")}
            </p>
          </div>
          <div className="flex flex-none items-center justify-end gap-2 max-[960px]:w-full max-[960px]:flex-wrap max-[960px]:justify-start">
            <LanguageSwitcher />
            <ConnectedThemeSwitcher />
            <Button
              variant="ghost"
              icon={<Icon name="logout" />}
              onClick={() => void handleSignOut()}
              className="min-h-12 px-3 text-fg"
            >
              {t("nav.logout")}
            </Button>
          </div>
        </header>
        <main
          id="main"
          className="mx-auto w-full max-w-7xl px-[clamp(16px,4vw,56px)] pt-2 pb-16 max-[960px]:px-4 max-[960px]:pb-28"
        >
          <Outlet />
        </main>
        <nav
          className="hidden max-[960px]:fixed max-[960px]:inset-x-0 max-[960px]:bottom-0 max-[960px]:z-5 max-[960px]:flex max-[960px]:justify-around max-[960px]:gap-1 max-[960px]:border-t max-[960px]:border-line max-[960px]:bg-surface max-[960px]:px-3 max-[960px]:pt-2 max-[960px]:pb-[calc(8px+env(safe-area-inset-bottom,0px))]"
          aria-label={t("nav.label")}
        >
          {navigationItems.map(({ to, label, icon, end }) => (
            <NavLink key={to} to={to} end={end} className={mobileLinkClass}>
              <Icon name={icon} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  );
}
