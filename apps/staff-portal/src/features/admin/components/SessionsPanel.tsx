import { useTranslation } from "react-i18next";
import { type SessionSummary } from "@kgpay/contracts/transport";
import { stackClass } from "@kgpay/ui/styles/recipes";
import { adminClasses } from "../adminClasses";
import { formatDate } from "../formatters";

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
      <div className={adminClasses.actions}>
        <button
          className={adminClasses.dangerButton}
          disabled={pending}
          onClick={onLogoutAll}
          type="button"
        >
          {t("logoutAll")}
        </button>
      </div>
      {sessions.length ? (
        <div className={adminClasses.tiles}>
          {sessions.map((session) => {
            const current = session.id === currentSessionId;
            return (
              <article className={adminClasses.tileCard} key={session.id}>
                <div className={adminClasses.modalHeading}>
                  <h2>{current ? t("currentSession") : t("sessions")}</h2>
                  <span
                    className={`${adminClasses.status} bg-status-confirmed-bg text-status-confirmed-fg`}
                  >
                    {t("activeSession")}
                  </span>
                </div>
                <dl className={adminClasses.sessionMeta}>
                  <dt className={adminClasses.sessionMetaTerm}>
                    {t("sessionCreated")}
                  </dt>
                  <dd className={adminClasses.sessionMetaValue}>
                    {formatDate(session.createdAt)}
                  </dd>
                  <dt className={adminClasses.sessionMetaTerm}>
                    {t("sessionActivity")}
                  </dt>
                  <dd className={adminClasses.sessionMetaValue}>
                    {formatDate(session.lastActivityAt)}
                  </dd>
                  <dt className={adminClasses.sessionMetaTerm}>
                    {t("sessionExpiry")}
                  </dt>
                  <dd className={adminClasses.sessionMetaValue}>
                    {formatDate(session.absoluteExpiresAt)}
                  </dd>
                  <dt className={adminClasses.sessionMetaTerm}>
                    {t("sessionDevice")}
                  </dt>
                  <dd className={adminClasses.sessionMetaValue}>
                    {session.userAgent ?? "—"}
                  </dd>
                  <dt className={adminClasses.sessionMetaTerm}>
                    {t("sessionIp")}
                  </dt>
                  <dd className={adminClasses.sessionMetaValue}>
                    {session.ipAddress ?? "—"}
                  </dd>
                </dl>
                {!current ? (
                  <button
                    className={adminClasses.secondaryButton}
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
        <p className={adminClasses.empty}>{t("empty")}</p>
      )}
    </section>
  );
}
