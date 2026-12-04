import { useTranslation } from "react-i18next";
import { type AdminAccessEvent } from "@kgpay/contracts/transport";
import { adminClasses } from "../adminClasses";
import { formatDate } from "../formatters";

export function EventsPanel({ events }: { events: AdminAccessEvent[] }) {
  const { t } = useTranslation();
  return events.length ? (
    <div
      className={adminClasses.tableScroll}
      role="region"
      aria-label={t("events")}
      tabIndex={0}
    >
      <table className={adminClasses.table}>
        <thead>
          <tr>
            <th className={adminClasses.th}>{t("date")}</th>
            <th className={adminClasses.th}>{t("event")}</th>
            <th className={adminClasses.th}>{t("result")}</th>
            <th className={adminClasses.th}>{t("identity")}</th>
            <th className={adminClasses.th}>{t("correlationId")}</th>
          </tr>
        </thead>
        <tbody>
          {events.map((event) => (
            <tr key={event.id}>
              <td className={adminClasses.td}>
                {formatDate(event.occurredAt)}
              </td>
              <td className={adminClasses.td}>{event.eventType}</td>
              <td className={adminClasses.td}>{event.result}</td>
              <td className={`${adminClasses.td} ${adminClasses.mono}`}>
                {event.identityId ?? "—"}
              </td>
              <td className={`${adminClasses.td} ${adminClasses.mono}`}>
                {event.correlationId}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <p className={adminClasses.empty}>{t("empty")}</p>
  );
}
