import { useState } from "react";
import { NavLink, useLocation } from "react-router";
import { Icon, type IconName } from "@kgpay/ui";

const navLinkClass =
  "flex items-center gap-3 rounded-md px-3 font-normal text-sidebar-fg-muted no-underline transition-[background-color,color] duration-fast ease-kg hover:bg-sidebar-hover hover:text-sidebar-fg aria-[current=page]:bg-sidebar-active aria-[current=page]:text-sidebar-fg aria-[current=page]:shadow-[inset_3px_0_0_var(--sidebar-indicator)] [&>svg]:shrink-0";

export interface NavLinkItem {
  to: string;
  label: string;
}

export interface NavGroupProps {
  id: string;
  label: string;
  icon: IconName;
  /** Préfixe de route : le bloc reste ouvert tant que l'on est dessous. */
  prefix: string;
  items: NavLinkItem[];
}

/** Bloc repliable (disclosure) de la navigation ; le lien actif garde `aria-current`. */
export function NavGroup({ id, label, icon, prefix, items }: NavGroupProps) {
  const { pathname } = useLocation();
  const inside = pathname.startsWith(prefix);
  const [toggled, setToggled] = useState<boolean | null>(null);
  const expanded = toggled ?? inside;
  const panelId = `nav-group-${id}`;

  return (
    <div className="group/nav" data-active={inside || undefined}>
      <button
        type="button"
        className="group/toggle flex w-full min-h-13 cursor-pointer items-center gap-3 rounded-md border-0 bg-transparent px-3 font-sans text-base text-left text-kg-sand-50/82 hover:bg-kg-sand-50/10 hover:text-kg-sand-50 group-data-[active]/nav:bg-kg-sand-50/10 group-data-[active]/nav:text-kg-sand-50 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-kg-sand-yellow"
        aria-expanded={expanded}
        aria-controls={panelId}
        onClick={() => setToggled(!expanded)}
      >
        <Icon name={icon} />
        <span className="flex-1">{label}</span>
        <span
          className="block size-2 rotate-45 border-r-2 border-b-2 border-current transition-[rotate] duration-fast ease-kg group-aria-[expanded=true]/toggle:-rotate-135 motion-reduce:transition-none"
          aria-hidden="true"
        />
      </button>
      <div
        id={panelId}
        className="mt-0.5 mb-1.5 ml-5 grid gap-0.5 border-l border-kg-sand-50/20 pl-2.5 [&[hidden]]:hidden"
        hidden={!expanded}
      >
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={`${navLinkClass} min-h-11 text-[15px]`}
          >
            <span>{item.label}</span>
          </NavLink>
        ))}
      </div>
    </div>
  );
}
