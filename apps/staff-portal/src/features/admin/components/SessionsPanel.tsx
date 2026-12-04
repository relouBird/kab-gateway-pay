import { useTranslation } from "react-i18next";
import { type SessionSummary } from "@kgpay/contracts/transport";
import { stackClass } from "@kgpay/ui/styles/recipes";
import { formatDate } from "../formatters";
import {
  actionsClass,
  buttonBaseClass,
  emptyClass,
  modalHeadingClass,
  secondaryButtonClass,
  statusPillClass,
  tileCardClass,
  tilesClass,
} from "./adminClasses";

const dangerButtonClass = `${buttonBaseClass} min-h-12 rounded-lg bg-transparent px-4 py-2 text-status-failed-fg [font-size:inherit] border-status-failed-fg`;

const sessionMetaClass =
  "m-0 grid grid-cols-[minmax(110px,1fr)_minmax(0,2fr)] gap-x-4 gap-y-2";

const sessionMetaTermClass = "text-fg-muted";

const sessionMetaValueClass = "m-0";

export function SessionsPanel({
  sessions,
  currentSessionId,
  pending,
  onRevoke,
  onLogoutAll,
}: {
  sessions: SessionSummary[];
  currentSessionId: string | null;
  pending: boolean;
  onRevoke: (id: string) => void;
  onLogoutAll: () => void;
}) {
  const { t } = useTranslation();
  return (
    <section className={stackClass.md}>
      <div className={actionsClass}>
        <button
          className={dangerButtonClass}
          disabled={pending}
          onClick={onLogoutAll}
          type="button"
        >
          {t("logoutAll")}
        </button>
      </div>
      {sessions.length ? (
        <div className={tilesClass}>
          {sessions.map((session) => {
            const current = session.id === currentSessionId;
            return (
              <article className={tileCardClass} key={session.id}>
                <div className={modalHeadingClass}>
                  <h2>{current ? t("currentSession") : t("sessions")}</h2>
                  <span
                    className={`${statusPillClass} bg-status-confirmed-bg text-status-confirmed-fg`}
                  >
                    {t("activeSession")}
                  </span>
                </div>
                <dl className={sessionMetaClass}>
                  <dt className={sessionMetaTermClass}>
                    {t("sessionCreated")}
                  </dt>
                  <dd className={sessionMetaValueClass}>
                    {formatDate(session.createdAt)}
                  </dd>
                  <dt className={sessionMetaTermClass}>
                    {t("sessionActivity")}
                  </dt>
                  <dd className={sessionMetaValueClass}>
                    {formatDate(session.lastActivityAt)}
                  </dd>
                  <dt className={sessionMetaTermClass}>{t("sessionExpiry")}</dt>
                  <dd className={sessionMetaValueClass}>
                    {formatDate(session.absoluteExpiresAt)}
                  </dd>
                  <dt className={sessionMetaTermClass}>{t("sessionDevice")}</dt>
                  <dd className={sessionMetaValueClass}>
                    {session.userAgent ?? "â€”"}
                  </dd>
                  <dt className={sessionMetaTermClass}>{t("sessionIp")}</dt>
                  <dd className={sessionMetaValueClass}>
                    {session.ipAddress ?? "â€”"}
                  </dd>
                </dl>
                {!current ? (
                  <button
                    className={secondaryButtonClass}
                    disabled={pending}
                    onClick={() => onRevoke(session.id)}
                    type="button"
                  >
                    {t("revokeSession")}
                  </button>
                ) : null}
              </article>
            );
          })}
        </div>
      ) : (
        <p className={emptyClass}>{t("empty")}</p>
      )}
    </section>
  );
}
