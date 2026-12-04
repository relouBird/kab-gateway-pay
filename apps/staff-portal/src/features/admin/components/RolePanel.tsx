import { useTranslation } from "react-i18next";
import { type AdminRole } from "@kgpay/contracts/transport";
import { adminClasses } from "../adminClasses";

export function RolePanel({ roles }: { roles: AdminRole[] }) {
  const { t } = useTranslation();
  return (
    <div className={adminClasses.tiles}>
      {roles.map((role) => (
        <article className={adminClasses.tileCard} key={role.code}>
          <div>
            <p>{role.builtIn ? "BUILT-IN" : "CUSTOM"}</p>
            <h2>{role.name}</h2>
            <p className={adminClasses.mono}>{role.code}</p>
          </div>
          <div>
            <h3>{t("permissions")}</h3>
            {role.permissions.length ? (
              <ul className={adminClasses.tileList}>
                {role.permissions.map((permission) => (
                  <li className={adminClasses.mono} key={permission}>
                    {permission}
                  </li>
                ))}
              </ul>
            ) : (
              <p className={adminClasses.muted}>{t("noPermissions")}</p>
            )}
          </div>
        </article>
      ))}
    </div>
  );
}
