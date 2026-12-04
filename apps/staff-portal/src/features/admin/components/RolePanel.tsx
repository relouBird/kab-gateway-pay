import { useTranslation } from "react-i18next";
import { type AdminRole } from "@kgpay/contracts/transport";
import {
  monoClass,
  mutedClass,
  tileCardClass,
  tilesClass,
} from "./adminClasses";

const tileListClass = "pl-5";

export function RolePanel({ roles }: { roles: AdminRole[] }) {
  const { t } = useTranslation();
  return (
    <div className={tilesClass}>
      {roles.map((role) => (
        <article className={tileCardClass} key={role.code}>
          <div>
            <p>{role.builtIn ? "BUILT-IN" : "CUSTOM"}</p>
            <h2>{role.name}</h2>
            <p className={monoClass}>{role.code}</p>
          </div>
          <div>
            <h3>{t("permissions")}</h3>
            {role.permissions.length ? (
              <ul className={tileListClass}>
                {role.permissions.map((permission) => (
                  <li className={monoClass} key={permission}>
                    {permission}
                  </li>
                ))}
              </ul>
            ) : (
              <p className={mutedClass}>{t("noPermissions")}</p>
            )}
          </div>
        </article>
      ))}
    </div>
  );
}
