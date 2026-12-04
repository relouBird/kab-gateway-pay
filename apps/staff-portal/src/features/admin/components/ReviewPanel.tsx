import { useTranslation } from "react-i18next";
import { type AdminAccessReviewEntry } from "@kgpay/contracts/transport";
import { adminClasses } from "../adminClasses";
import { statusLabel, statusClass, formatDate } from "../formatters";

export function ReviewPanel({
  entries,
}: {
  entries: AdminAccessReviewEntry[];
}) {
  const { t } = useTranslation();
  return entries.length ? (
    <div
      className={adminClasses.tableScroll}
      role="region"
      aria-label={t("review")}
      tabIndex={0}
    >
      <table className={adminClasses.table}>
        <thead>
          <tr>
            <th className={adminClasses.th}>{t("email")}</th>
            <th className={adminClasses.th}>{t("status")}</th>
            <th className={adminClasses.th}>{t("rolesAssigned")}</th>
            <th className={adminClasses.th}>{t("lastLogin")}</th>
            <th className={adminClasses.th}>{t("createdAt")}</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((entry) => (
            <tr key={entry.id}>
              <td className={adminClasses.td}>{entry.email}</td>
              <td className={adminClasses.td}>
                <span
                  className={`${adminClasses.status} ${statusClass(entry.status)}`}
                >
                  {statusLabel(entry.status)}
                </span>
              </td>
              <td className={adminClasses.td}>{entry.roles.join(", ")}</td>
              <td className={adminClasses.td}>
                {formatDate(entry.lastLoginAt)}
              </td>
              <td className={adminClasses.td}>{formatDate(entry.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <p className={adminClasses.empty}>{t("empty")}</p>
  );
}
