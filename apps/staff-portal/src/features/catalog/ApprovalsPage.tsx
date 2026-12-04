import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import { CATALOG_PUBLICATION_ACTION } from "@kgpay/contracts/transport";
import type { PublicationRequestSummary } from "@kgpay/contracts/transport";
import {
  Button,
  ConfirmationDialog,
  PageTitle,
  StatusBadge,
  ToastNotice,
} from "@kgpay/ui";
import { ErrorNotice } from "../../components/ui/ErrorNotice";
import { correlationId } from "../../services/correlationId";
import { getCurrentStaffIdentityId } from "../../services/customerService";
import { partnerService } from "../../services/partnerService";
import {
  catalogErrorKey,
  formatDate,
  factsClass,
  itemMainClass,
  listClass,
  pageClass,
  summaryTriggerClass,
} from "./catalogUtils";
import { EmptyState, QueryBoundary } from "./components/QueryBoundary";
import { catalogKeys, usePublicationRequests } from "./queries";
import { useStepUp } from "./useStepUp";

export function ApprovalsPage() {
  const { t, i18n } = useTranslation("catalog");
  const queryClient = useQueryClient();
  const requests = usePublicationRequests();
  const me = getCurrentStaffIdentityId();
  const [pending, setPending] = useState<PublicationRequestSummary | null>(
    null,
  );
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<{
    key: string;
    ref: string | null;
  } | null>(null);

  const stepUp = useStepUp(CATALOG_PUBLICATION_ACTION, (caught) => {
    setError({ key: catalogErrorKey(caught), ref: correlationId(caught) });
    // Demande périmée ou expirée : la liste doit être rechargée.
    void queryClient.invalidateQueries({ queryKey: catalogKeys.requests });
  });

  async function approve(request: PublicationRequestSummary) {
    setError(null);
    await stepUp.start(async (proof) => {
      await partnerService.approvePublication(request.id, {
        stepUpProof: proof,
      });
      setNotice(t("approvals.done"));
      await queryClient.invalidateQueries({ queryKey: catalogKeys.all });
    });
    setPending(null);
  }

  return (
    <section className={pageClass}>
      <PageTitle
        title={t("approvals.title")}
        subtitle={t("approvals.subtitle")}
      />
      {error ? (
        <ErrorNotice message={t(error.key)} reference={error.ref} />
      ) : null}
      <ToastNotice message={notice} onDismiss={() => setNotice(null)} />
      <QueryBoundary query={requests}>
        {requests.data && requests.data.length === 0 ? (
          <EmptyState message={t("approvals.empty")} />
        ) : (
          <ul className={listClass}>
            {requests.data?.map((request) => {
              const own = me !== null && request.requestedBy === me;
              const notes = Object.entries(request.qualificationAttestation);
              return (
                <li
                  className="flex flex-wrap items-start justify-between gap-4 rounded-md border border-line bg-surface p-4"
                  key={request.id}
                >
                  <div className={itemMainClass}>
                    <strong>
                      {t("approvals.revision", { revision: request.revision })}
                    </strong>
                    <span>
                      {t("approvals.requestedAt", {
                        date: formatDate(request.requestedAt, i18n.language),
                      })}{" "}
                      ·{" "}
                      {t("approvals.expiresAt", {
                        date: formatDate(request.expiresAt, i18n.language),
                      })}
                    </span>
                    <details>
                      <summary className={summaryTriggerClass}>
                        {t("approvals.attestation", { count: notes.length })}
                      </summary>
                      <dl className={factsClass}>
                        {notes.map(([code, note]) => (
                          <div key={code}>
                            <dt className="text-sm text-fg-muted">
                              <code>{code}</code>
                            </dt>
                            <dd className="m-0 [overflow-wrap:anywhere]">
                              {note}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    </details>
                  </div>
                  {own ? (
                    <StatusBadge tone="pending" label={t("approvals.own")} />
                  ) : (
                    <Button
                      variant="primary"
                      disabled={stepUp.busy}
                      onClick={() => setPending(request)}
                    >
                      {t("approvals.approve")}
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </QueryBoundary>
      {pending ? (
        <ConfirmationDialog
          title={t("approvals.confirmTitle")}
          description={t("approvals.confirmDescription")}
          confirmLabel={t("approvals.confirm")}
          pending={stepUp.busy}
          onCancel={() => setPending(null)}
          onConfirm={() => void approve(pending)}
        />
      ) : null}
      {stepUp.dialog}
    </section>
  );
}
