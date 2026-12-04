import type { TFunction } from "i18next";
import type { CustomerTimelineEvent } from "@kgpay/contracts/transport";

type Tone = "confirmed" | "pending" | "unknown" | "failed" | "action";

const toneByEvent: Record<string, Tone> = {
  CUSTOMER_FILE_VALIDATED: "confirmed",
  CUSTOMER_FILE_SUBMITTED: "pending",
  CUSTOMER_FILE_REAPPLIED: "pending",
  COMPLEMENT_REQUESTED: "action",
  CUSTOMER_FILE_REJECTED: "failed",
  CUSTOMER_DOCUMENT_REMOVED: "failed",
};

const toneClasses: Record<Tone, { badge: string; dot: string }> = {
  confirmed: {
    badge: "bg-status-confirmed-bg text-status-confirmed-fg",
    dot: "border-status-confirmed-fg",
  },
  pending: {
    badge: "bg-status-pending-bg text-status-pending-fg",
    dot: "border-status-pending-fg",
  },
  unknown: {
    badge: "bg-status-unknown-bg text-status-unknown-fg",
    dot: "border-status-unknown-fg",
  },
  failed: {
    badge: "bg-status-failed-bg text-status-failed-fg",
    dot: "border-status-failed-fg",
  },
  action: {
    badge: "bg-status-action-bg text-status-action-fg",
    dot: "border-status-action-fg",
  },
};

interface DayGroup {
  key: string;
  date: Date;
  events: CustomerTimelineEvent[];
}

function groupByDay(timeline: CustomerTimelineEvent[]): DayGroup[] {
  const sorted = [...timeline].sort(
    (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt),
  );
  const groups: DayGroup[] = [];
  for (const event of sorted) {
    const date = new Date(event.createdAt);
    const key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
    const last = groups[groups.length - 1];
    if (last?.key === key) last.events.push(event);
    else groups.push({ key, date, events: [event] });
  }
  return groups;
}

export function CustomerFileTimeline({
  timeline,
  language,
  t,
}: {
  timeline: CustomerTimelineEvent[];
  language: string;
  t: TFunction;
}) {
  const dayFormatter = new Intl.DateTimeFormat(language, { day: "2-digit" });
  const monthFormatter = new Intl.DateTimeFormat(language, {
    month: "short",
    year: "numeric",
  });
  const timeFormatter = new Intl.DateTimeFormat(language, {
    hour: "2-digit",
    minute: "2-digit",
  });
  const groups = groupByDay(timeline);

  return (
    <section className="mt-8 flex flex-col gap-4">
      <h3 className="text-lg font-medium">{t("file.history")}</h3>
      {groups.length ? (
        <ol className="m-0 flex list-none flex-col gap-6 p-0">
          {groups.map((group) => (
            <li
              className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-x-4 max-[480px]:grid-cols-[3.5rem_minmax(0,1fr)]"
              key={group.key}
            >
              <div className="flex flex-col items-start pt-1">
                <span className="font-display text-2xl leading-none font-semibold">
                  {dayFormatter.format(group.date)}
                </span>
                <span className="mt-1 font-mono text-label uppercase text-fg-muted">
                  {monthFormatter.format(group.date)}
                </span>
              </div>
              <ol className="m-0 flex list-none flex-col gap-3 border-l border-line-strong p-0 pl-5">
                {group.events.map((event, index) => {
                  const tone = toneByEvent[event.eventType] ?? "unknown";
                  const classes = toneClasses[tone];
                  const label = t(`file.events.${event.eventType}`, {
                    defaultValue: event.eventType,
                  });
                  return (
                    <li
                      className="relative rounded-lg border border-line bg-surface-raised px-4 py-3 shadow-card"
                      key={`${event.eventType}-${event.createdAt}-${index}`}
                    >
                      <span
                        aria-hidden="true"
                        className={`absolute top-4 -left-6.75 size-3 rounded-full border-2 bg-surface ${classes.dot}`}
                      />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center rounded-md px-2 py-0.5 text-sm font-semibold ${classes.badge}`}
                        >
                          {label}
                        </span>
                        <time
                          className="font-mono text-caption text-fg-muted"
                          dateTime={event.createdAt}
                        >
                          {timeFormatter.format(new Date(event.createdAt))}
                        </time>
                      </div>
                      {event.message ? (
                        <p className="pt-1.5 pl-2 text-sm text-fg-muted wrap-anywhere">
                          {event.message}
                        </p>
                      ) : null}
                    </li>
                  );
                })}
              </ol>
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-fg-muted">{t("file.noHistory")}</p>
      )}
    </section>
  );
}
