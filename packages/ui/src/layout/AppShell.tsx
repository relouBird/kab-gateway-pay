/* @kgpay/ui — AppShell.tsx
 * Coquille partagée de l'espace connecté (client + personnel).
 * Les apps ne gardent que : la liste des liens, les permissions, la déconnexion.
 *
 * Dépendances à adapter aux chemins réels du package :
 *   Button, Icon, IconName, Logo, LanguageSwitcher, ConnectedThemeSwitcher
 * react-router doit être déclaré en peerDependency de @kgpay/ui (NavLink, useLocation).
 */
import { useEffect, useId, useState, type ReactNode } from "react";
import { NavLink, useLocation } from "react-router";
import { Button } from "../components/Button";
import { ConnectedThemeSwitcher } from "../components/ConnectedThemeSwitcher";
import { Icon, type IconName } from "../components/Icon";
import { LanguageSwitcher } from "../components/LanguageSwitcher";
import { Logo } from "../components/Logo";

/* ───────── Classes ───────── */

const sidebarLink =
  "flex min-h-control items-center gap-3 rounded-md px-3 text-base font-normal text-sidebar-fg-muted no-underline transition-[background-color,color] duration-fast ease-kg hover:bg-sidebar-hover hover:text-sidebar-fg aria-[current=page]:bg-sidebar-active aria-[current=page]:text-sidebar-fg aria-[current=page]:shadow-[inset_3px_0_0_var(--sidebar-indicator)] [&>svg]:shrink-0";

const sidebarSubLink =
  "flex min-h-target items-center rounded-md px-3 text-caption font-normal text-sidebar-fg-muted no-underline transition-[background-color,color] duration-fast ease-kg hover:bg-sidebar-hover hover:text-sidebar-fg aria-[current=page]:bg-sidebar-active aria-[current=page]:font-medium aria-[current=page]:text-sidebar-fg";

const mobileLink =
  "flex min-h-14 min-w-0 flex-1 basis-0 flex-col items-center justify-center gap-1 rounded-md text-center text-caption leading-[1.2] text-fg-muted no-underline aria-[current=page]:bg-selected aria-[current=page]:font-semibold aria-[current=page]:text-fg";

/* ───────── AppShell ───────── */

export interface AppShellProps {
  skipLink?: ReactNode;
  sidebar: ReactNode;
  header: ReactNode;
  mobileNav: ReactNode;
  children: ReactNode; // <Outlet />
}

export function AppShell({
  skipLink,
  sidebar,
  header,
  mobileNav,
  children,
}: AppShellProps) {
  return (
    <div className="grid min-h-svh grid-cols-[264px_minmax(0,1fr)] bg-page max-[960px]:block">
      {skipLink}
      {sidebar}
      <div className="min-w-0">
        {header}
        <main
          id="main"
          className="mx-auto w-full max-w-7xl px-[clamp(16px,4vw,56px)] pt-2 pb-16 max-[960px]:px-4 max-[960px]:pb-28"
        >
          {children}
        </main>
        {mobileNav}
      </div>
    </div>
  );
}

/* ───────── Sidebar ───────── */

export interface SidebarProps {
  navLabel: string;
  profile: { label: string; description: string };
  children: ReactNode; // SidebarLink / SidebarGroup
}

/* Remplace uniquement SidebarShell dans AppShell.tsx (le reste ne change pas). */
export function SidebarShell({ navLabel, profile, children }: SidebarProps) {
  return (
    <aside
      data-surface="inverse"
      className="sticky top-0 flex h-svh min-h-0 flex-col gap-9 overflow-hidden bg-sidebar px-4 pt-8 pb-5 text-sidebar-fg max-[960px]:hidden [@media(max-height:760px)]:gap-6 [@media(max-height:760px)]:pt-6"
    >
      <Logo tone="dark" className="shrink-0" />

      {/* La navigation prend l'espace restant et défile à l'intérieur : plus rien ne déborde. */}
      <nav
        className="-mx-2 grid min-h-0 flex-1 content-start gap-1 overflow-y-auto overscroll-contain px-2 [scrollbar-color:var(--sidebar-line)_transparent] [scrollbar-width:thin]"
        aria-label={navLabel}
      >
        {children}
      </nav>

      <div className="flex shrink-0 items-center gap-3 border-t border-sidebar-line px-2 pt-4">
        <span
          className="grid size-10 shrink-0 place-items-center rounded-full border border-sidebar-fg-muted font-mono text-[13px] leading-none font-medium text-sidebar-indicator"
          aria-hidden="true"
        >
          KG
        </span>
        <span className="grid min-w-0 gap-1 text-caption text-sidebar-fg">
          <strong className="overflow-hidden font-medium text-ellipsis whitespace-nowrap">
            {profile.label}
          </strong>
          <span className="text-sidebar-fg-muted">{profile.description}</span>
        </span>
      </div>
    </aside>
  );
}

export interface SidebarLinkProps {
  to: string;
  label: string;
  icon: IconName;
  end?: boolean;
}

export function SidebarShellLink({ to, label, icon, end }: SidebarLinkProps) {
  return (
    <NavLink to={to} end={end} className={sidebarLink}>
      <Icon name={icon} />
      <span>{label}</span>
    </NavLink>
  );
}

/* Groupe déroulant. Même forme de props que l'ancien NavGroup.
 * Un seul sous-item → simple lien (la logique n'est plus dans les layouts). */
export interface SidebarGroupProps {
  id: string;
  label: string;
  icon: IconName;
  prefix: string;
  items: { to: string; label: string }[];
}

export function SidebarGroup({
  id,
  label,
  icon,
  prefix,
  items,
}: SidebarGroupProps) {
  const { pathname } = useLocation();
  const isActive = pathname.startsWith(prefix);
  const [open, setOpen] = useState(isActive);
  const panelId = `${useId()}-${id}`;

  // Ouvre le groupe quand on arrive sur une de ses routes (lien direct, retour arrière…)
  useEffect(() => {
    if (isActive) setOpen(true);
  }, [isActive]);

  if (items.length === 1 && items[0]) {
    return <SidebarShellLink to={items[0].to} label={label} icon={icon} />;
  }

  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
        className={`${sidebarLink} w-full cursor-pointer border-0 bg-transparent text-left ${
          isActive && !open
            ? "bg-sidebar-active text-sidebar-fg shadow-[inset_3px_0_0_var(--sidebar-indicator)]"
            : ""
        }`}
      >
        <Icon name={icon} />
        <span className="flex-1">{label}</span>
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className={`transition-transform duration-fast ease-kg ${open ? "rotate-180" : ""}`}
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
      <div
        id={panelId}
        inert={!open}
        className={`grid transition-[grid-template-rows] duration-base ease-kg ${
          open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
        }`}
      >
        <ul className="m-0 ml-[22px] min-h-0 list-none overflow-hidden border-l border-sidebar-line p-0 pl-3">
          {items.map((item) => (
            <li key={item.to} className="py-px first:pt-1 last:pb-1">
              <NavLink to={item.to} className={sidebarSubLink}>
                {item.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/* ───────── En-tête ───────── */

export interface PageHeaderProps {
  locale: string;
  greeting?: string;
  logoutLabel: string;
  onSignOut: () => void;
}

export function PageShellHeader({
  locale,
  greeting,
  logoutLabel,
  onSignOut,
}: PageHeaderProps) {
  const date = new Intl.DateTimeFormat(locale, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

  return (
    <header className="mx-auto flex min-h-15 w-full max-w-7xl items-center justify-between gap-6 px-[clamp(16px,4vw,56px)] pt-6 pb-5 max-[960px]:min-h-auto max-[960px]:flex-col max-[960px]:items-start max-[960px]:gap-5 max-[960px]:px-4 max-[960px]:pt-6 max-[960px]:pb-4">
      <div className="min-w-0">
        <p className="m-0 font-mono text-caption leading-normal font-medium tracking-[0.04em] text-fg-muted uppercase">
          {date}
        </p>

        {greeting && (
          <p className="mt-2 mb-0 font-display text-[clamp(30px,3.2vw,40px)] leading-[1.1] font-light tracking-[-0.035em] text-fg max-[960px]:text-[32px]">
            {greeting}
          </p>
        )}
      </div>
      <div className="flex shrink-0 items-center justify-end gap-2 max-[960px]:w-full max-[960px]:flex-wrap max-[960px]:justify-start">
        <LanguageSwitcher />
        <ConnectedThemeSwitcher />
        <Button
          variant="ghost"
          className="min-h-12 px-3 text-fg"
          icon={<Icon name="logout" />}
          onClick={onSignOut}
        >
          {logoutLabel}
        </Button>
      </div>
    </header>
  );
}

/* ───────── Barre mobile ───────── */

export interface MobileNavProps {
  label: string;
  items: { to: string; label: string; icon: IconName; end?: boolean }[];
}

export function MobileShellNav({ label, items }: MobileNavProps) {
  return (
    <nav
      className="hidden max-[960px]:fixed max-[960px]:inset-x-0 max-[960px]:bottom-0 max-[960px]:z-5 max-[960px]:flex max-[960px]:justify-around max-[960px]:gap-1 max-[960px]:border-t max-[960px]:border-line max-[960px]:bg-surface max-[960px]:px-3 max-[960px]:pt-2 max-[960px]:pb-[calc(8px+env(safe-area-inset-bottom,0px))]"
      aria-label={label}
    >
      {items.map(({ to, label: itemLabel, icon, end }) => (
        <NavLink key={to} to={to} end={end} className={mobileLink}>
          <Icon name={icon} />
          <span>{itemLabel}</span>
        </NavLink>
      ))}
    </nav>
  );
}
