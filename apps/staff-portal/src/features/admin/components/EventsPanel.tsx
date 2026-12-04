import { useTranslation } from "react-i18next";
import { type AdminAccessEvent } from "@kgpay/contracts/transport";
import { formatDate } from "../formatters";
import {
  emptyClass,
  monoClass,
  tableClass,
  tableScrollClass,
  tdClass,
  thClass,
} from "./adminClasses";

export function EventsPanel({ events }: { events: AdminAccessEvent[] }) {
  const { t } = useTranslation();
  return events.length ? (
    <div
      className={tableScrollClass}
      role="region"
      aria-label={t("events")}
      tabIndex={0}
    >
      <table className={tableClass}>
        <thead>
          <tr>
            <th className={thClass}>{t("date")}</th>
            <th className={thClass}>{t("event")}</th>
            <th className={thClass}>{t("result")}</th>
            <th className={thClass}>{t("identity")}</th>
            <th className={thClass}>{t("correlationId")}</th>
          </tr>
        </thead>
        <tbody>
          {events.map((event) => (
            <tr key={event.id}>
              <td className={tdClass}>{formatDate(event.occurredAt)}</td>
              <td className={tdClass}>{event.eventType}</td>
              <td className={tdClass}>{event.result}</td>
              <td className={`${tdClass} ${monoClass}`}>
                {event.identityId ?? "â€”"}
              </td>
              <td className={`${tdClass} ${monoClass}`}>
                {event.correlationId}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <p className={emptyClass}>{t("empty")}</p>
  );
}
