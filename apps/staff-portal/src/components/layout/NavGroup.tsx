import { useState } from "react";
import { NavLink, useLocation } from "react-router";
import { Icon, type IconName } from "@kgpay/ui";
import "./navGroup.css";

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
    <div className="nav-group" data-active={inside || undefined}>
      <button
        type="button"
        className="nav-group__toggle"
        aria-expanded={expanded}
        aria-controls={panelId}
        onClick={() => setToggled(!expanded)}
      >
        <Icon name={icon} />
        <span>{label}</span>
        <span className="nav-group__chevron" aria-hidden="true" />
      </button>
      <div id={panelId} className="nav-group__panel" hidden={!expanded}>
        {items.map((item) => (
          <NavLink key={item.to} to={item.to}>
            <span>{item.label}</span>
          </NavLink>
        ))}
      </div>
    </div>
  );
}
