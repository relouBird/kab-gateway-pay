import type { TFunction } from "i18next";
import type { CustomerTimelineEvent } from "@kgpay/contracts/transport";
import {
  customerFileSubheadingClass,
  customerFileTimeClass,
  customerFileTimelineItemClass,
  customerFileTimelineListClass,
} from "../../styles/classes";

export function CustomerFileTimeline({
  timeline,
  language,
  t,
}: {
  timeline: CustomerTimelineEvent[];
  language: string;
  t: TFunction;
}) {
  const formatter = new Intl.DateTimeFormat(language, {
    dateStyle: "medium",
    timeStyle: "short",
  });

  return (
    <section className="mt-8">
      <h3 className={customerFileSubheadingClass}>{t("file.history")}</h3>
      {timeline.length ? (
        <ol className={customerFileTimelineListClass}>
          {timeline.map((event, index) => (
            <li
              className={customerFileTimelineItemClass}
              key={`${event.eventType}-${event.createdAt}-${index}`}
            >
              <strong>
                {t(`file.events.${event.eventType}`, {
                  defaultValue: event.eventType,
                })}
              </strong>
              <time
                className={customerFileTimeClass}
                dateTime={event.createdAt}
              >
                {formatter.format(new Date(event.createdAt))}
              </time>
              {event.message ? <p>{event.message}</p> : null}
            </li>
          ))}
        </ol>
      ) : (
        <p>{t("file.noHistory")}</p>
      )}
    </section>
  );
}
