import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import type { SessionSummary } from "@kgpay/contracts/transport";
import { Button, Icon, Notice, PageTitle, StatusBadge } from "@kgpay/ui";
import {
  actionsClass,
  splashClass,
  stackClass,
} from "@kgpay/ui/styles/recipes";
import { useSubmit } from "../composables/useSubmit";
import { authService } from "../services/authService";
import { errorMessageKey, toApiError } from "@kgpay/common";
import { useSessionStore } from "../stores/sessionStore";
import { compactButtonClass } from "../components/account/accountClasses";

const sessionCardClass =
  "flex min-w-0 flex-col gap-4 rounded-lg border border-line bg-surface p-5 shadow-card max-[480px]:p-4";

const sessionCurrentCardClass = "border-accent/60 bg-selected";

const sessionDeviceClass =
  "flex min-w-0 items-center gap-2.5 text-sm font-semibold [overflow-wrap:anywhere] [&>svg]:shrink-0 [&>svg]:text-fg-muted";

const sessionFooterClass =
  "mt-auto flex flex-wrap items-center justify-end gap-2 border-t border-line pt-3";

const sessionHeadClass = "flex flex-wrap items-start justify-between gap-2";

const sessionListClass = "m-0 grid list-none gap-4 p-0 lg:grid-cols-2";

const sessionMetaClass =
  "m-0 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-line pt-3 max-[480px]:grid-cols-1";

const sessionMetaTermClass = "font-mono text-label uppercase text-fg-muted";

const sessionMetaValueClass = "m-0 text-sm";

const spinnerLargeClass =
  "inline-block size-8 animate-spin rounded-full border-[2.5px] border-current border-r-transparent [animation-duration:0.8s]";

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
                  className={`${sessionCardClass} ${isCurrent ? sessionCurrentCardClass : ""}`}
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
                      <dt className={sessionMetaTermClass}>
                        {t("sessions.ip")}
                      </dt>
                      <dd className={`${sessionMetaValueClass} font-mono`}>
                        {session.ipAddress ?? "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className={sessionMetaTermClass}>
                        {t("sessions.createdAt")}
                      </dt>
                      <dd className={sessionMetaValueClass}>
                        {format(session.createdAt)}
                      </dd>
                    </div>
                    <div>
                      <dt className={sessionMetaTermClass}>
                        {t("sessions.lastActivity")}
                      </dt>
                      <dd className={sessionMetaValueClass}>
                        {format(session.lastActivityAt)}
                      </dd>
                    </div>
                    <div>
                      <dt className={sessionMetaTermClass}>
                        {t("sessions.expiresAt")}
                      </dt>
                      <dd className={sessionMetaValueClass}>
                        {format(session.absoluteExpiresAt)}
                      </dd>
                    </div>
                  </dl>
                  {confirming === session.id ? (
                    <div
                      className={sessionFooterClass}
                      role="group"
                      aria-label={t("sessions.confirmTitle")}
                    >
                      <Button
                        className={compactButtonClass}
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
                        className={compactButtonClass}
                        variant="ghost"
                        onClick={() => setConfirming(null)}
                      >
                        {t("common.cancel")}
                      </Button>
                    </div>
                  ) : (
                    <div className={sessionFooterClass}>
                      <Button
                        className={compactButtonClass}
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
            className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-lg border border-line bg-surface p-5 shadow-card max-[480px]:p-4"
            aria-labelledby="logout-all-title"
          >
            <div className="flex min-w-0 flex-col gap-1">
              <h2 id="logout-all-title" className="text-lg leading-snug">
                {t("sessions.logoutAll.title")}
              </h2>
              <p className="text-sm text-fg-muted">
                {t("sessions.logoutAll.description")}
              </p>
            </div>
            {confirming === "all" ? (
              <div className={actionsClass}>
                <Button
                  className={compactButtonClass}
                  variant="danger"
                  loading={action.pending}
                  loadingLabel={t("common.sending")}
                  onClick={() => void revokeAll()}
                >
                  {t("sessions.logoutAll.confirm")}
                </Button>
                <Button
                  className={compactButtonClass}
                  variant="ghost"
                  onClick={() => setConfirming(null)}
                >
                  {t("common.cancel")}
                </Button>
              </div>
            ) : (
              <div className={actionsClass}>
                <Button
                  className={compactButtonClass}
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
