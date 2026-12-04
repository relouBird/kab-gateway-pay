import { useTranslation } from "react-i18next";
import { type AdminAccessReviewEntry } from "@kgpay/contracts/transport";
import { statusLabel, statusClass, formatDate } from "../formatters";
import {
  emptyClass,
  statusPillClass,
  tableClass,
  tableScrollClass,
  tdClass,
  thClass,
} from "./adminClasses";

export function ReviewPanel({
  entries,
}: {
  entries: AdminAccessReviewEntry[];
}) {
  const { t } = useTranslation();
  return entries.length ? (
    <div
      className={tableScrollClass}
      role="region"
      aria-label={t("review")}
      tabIndex={0}
    >
      <table className={tableClass}>
        <thead>
          <tr>
            <th className={thClass}>{t("email")}</th>
            <th className={thClass}>{t("status")}</th>
            <th className={thClass}>{t("rolesAssigned")}</th>
            <th className={thClass}>{t("lastLogin")}</th>
            <th className={thClass}>{t("createdAt")}</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((entry) => (
            <tr key={entry.id}>
              <td className={tdClass}>{entry.email}</td>
              <td className={tdClass}>
                <span
                  className={`${statusPillClass} ${statusClass(entry.status)}`}
                >
                  {statusLabel(entry.status)}
                </span>
              </td>
              <td className={tdClass}>{entry.roles.join(", ")}</td>
              <td className={tdClass}>{formatDate(entry.lastLoginAt)}</td>
              <td className={tdClass}>{formatDate(entry.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <p className={emptyClass}>{t("empty")}</p>
  );
}
