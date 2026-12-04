import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import type { SessionSummary } from "@kgpay/contracts/transport";
import { Button, Icon, Notice, PageTitle, StatusBadge } from "@kgpay/ui";
import {
  actionsClass,
  cardClass,
  cardSectionClass,
  splashClass,
  stackClass,
} from "@kgpay/ui/styles/recipes";
import { useSubmit } from "../composables/useSubmit";
import { authService } from "../services/authService";
import { errorMessageKey, toApiError } from "@kgpay/common";
import { useSessionStore } from "../stores/sessionStore";
import {
  sessionDeviceClass,
  sessionHeadClass,
  sessionListClass,
  sessionMetaClass,
  spinnerLargeClass,
} from "../styles/classes";

type LoadState =
  | { status: "loading" }
  | { status: "error"; key: string; correlationId: string | null }
  | { status: "ready"; sessions: SessionSummary[] };

export function SessionsPage() {
  const { t, i18n } = useTranslation();
  const currentSessionId = useSessionStore((state) => state.sessionId);
  const clearSession = useSessionStore((state) => state.clearSession);
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [confirming, setConfirming] = useState<string | null>(null);
  const action = useSubmit();

  const load = useCallback(async (isActive: () => boolean = () => true) => {
    setState({ status: "loading" });
    try {
      const sessions = await authService.listSessions();
      if (isActive()) setState({ status: "ready", sessions });
    } catch (error) {
      const apiError = toApiError(error);
      if (isActive()) {
        setState({
          status: "error",
          key: errorMessageKey(apiError),
          correlationId: apiError.correlationId,
        });
      }
    }
  }, []);

  useEffect(() => {
    let active = true;
    void load(() => active);
    return () => {
      active = false;
    };
  }, [load]);

  const formatter = new Intl.DateTimeFormat(i18n.language, {
    dateStyle: "medium",
    timeStyle: "short",
  });
  const format = (value: string) => formatter.format(new Date(value));

  async function revoke(session: SessionSummary) {
    const ok = await action.run(async () => {
      await authService.revokeSession(session.id);
      return true;
    });
    setConfirming(null);
    if (!ok) return;
    if (session.id === currentSessionId) {
      clearSession();
      return;
    }
    await load();
  }

  async function revokeAll() {
    const ok = await action.run(async () => {
      await authService.logoutAll();
      return true;
    });
    setConfirming(null);
    if (ok) clearSession();
  }

  return (
    <div className={stackClass.lg}>
      <PageTitle
        title={t("sessions.title")}
        subtitle={t("sessions.subtitle")}
      />

      {action.error ? (
        <Notice tone="error" correlationId={action.error.correlationId}>
          {t(action.error.key)}
        </Notice>
      ) : null}

      {state.status === "loading" ? (
        <div className={splashClass} role="status">
          <span className={spinnerLargeClass} aria-hidden="true" />
          <p>{t("common.loading")}</p>
        </div>
      ) : null}

      {state.status === "error" ? (
        <div className={stackClass.md}>
          <Notice tone="error" correlationId={state.correlationId}>
            {t(state.key)}
          </Notice>
          <div className={actionsClass}>
            <Button
              className="text-base font-black font-sans"
              onClick={() => void load()}
            >
              {t("common.retry")}
            </Button>
          </div>
        </div>
      ) : null}

      {state.status === "ready" ? (
        <>
          <ul className={sessionListClass}>
            {state.sessions.map((session) => {
              const isCurrent = session.id === currentSessionId;
              return (
                <li
                  key={session.id}
                  className={`${cardClass} ${cardSectionClass}`}
                >
                  <div className={sessionHeadClass}>
                    <p className={sessionDeviceClass}>
                      <Icon name="device" />
                      <span>
                        {session.userAgent ?? t("sessions.unknownDevice")}
                      </span>
                    </p>
                    {isCurrent ? (
                      <StatusBadge
                        tone="confirmed"
                        label={t("sessions.current")}
                      />
                    ) : null}
                  </div>
                  <dl className={sessionMetaClass}>
                    <div>
                      <dt className="text-sm text-fg-muted">
                        {t("sessions.ip")}
                      </dt>
                      <dd className="m-0 font-mono text-[0.875em]">
                        {session.ipAddress ?? "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-sm text-fg-muted">
                        {t("sessions.createdAt")}
                      </dt>
                      <dd className="m-0">{format(session.createdAt)}</dd>
                    </div>
                    <div>
                      <dt className="text-sm text-fg-muted">
                        {t("sessions.lastActivity")}
                      </dt>
                      <dd className="m-0">{format(session.lastActivityAt)}</dd>
                    </div>
                    <div>
                      <dt className="text-sm text-fg-muted">
                        {t("sessions.expiresAt")}
                      </dt>
                      <dd className="m-0">
                        {format(session.absoluteExpiresAt)}
                      </dd>
                    </div>
                  </dl>
                  {confirming === session.id ? (
                    <div
                      className={actionsClass}
                      role="group"
                      aria-label={t("sessions.confirmTitle")}
                    >
                      <Button
                        variant="danger"
                        loading={action.pending}
                        loadingLabel={t("common.sending")}
                        onClick={() => void revoke(session)}
                      >
                        {isCurrent
                          ? t("sessions.confirmCurrent")
                          : t("sessions.confirmRevoke")}
                      </Button>
                      <Button
                        variant="ghost"
                        onClick={() => setConfirming(null)}
                      >
                        {t("common.cancel")}
                      </Button>
                    </div>
                  ) : (
                    <div className={actionsClass}>
                      <Button
                        variant="secondary"
                        onClick={() => setConfirming(session.id)}
                      >
                        {isCurrent
                          ? t("sessions.signOutCurrent")
                          : t("sessions.revoke")}
                      </Button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>

          <section
            className={`${cardClass} ${cardSectionClass}`}
            aria-labelledby="logout-all-title"
          >
            <h2 id="logout-all-title">{t("sessions.logoutAll.title")}</h2>
            <p className="text-fg-muted">
              {t("sessions.logoutAll.description")}
            </p>
            {confirming === "all" ? (
              <div className={actionsClass}>
                <Button
                  variant="danger"
                  loading={action.pending}
                  loadingLabel={t("common.sending")}
                  onClick={() => void revokeAll()}
                >
                  {t("sessions.logoutAll.confirm")}
                </Button>
                <Button variant="ghost" onClick={() => setConfirming(null)}>
                  {t("common.cancel")}
                </Button>
              </div>
            ) : (
              <div className={actionsClass}>
                <Button
                  variant="secondary"
                  onClick={() => setConfirming("all")}
                >
                  {t("sessions.logoutAll.submit")}
                </Button>
              </div>
            )}
          </section>
        </>
      ) : null}
    </div>
  );
}
