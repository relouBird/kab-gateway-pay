import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { CATALOG_SUSPENSION_ACTION } from "@kgpay/contracts/transport";
import { buttonClass } from "@kgpay/ui/styles/recipes";
import { PageTitle, ToastNotice } from "@kgpay/ui";
import { ErrorNotice } from "../../components/ui/ErrorNotice";
import { correlationId } from "../../services/correlationId";
import {
  hasPartnerPermission,
  partnerService,
} from "../../services/partnerService";
import {
  catalogErrorKey,
  formatDate,
  pageClass,
  rowsFromPartners,
  stateClass,
  summaryClass,
} from "./catalogUtils";
import {
  CatalogBrowser,
  type SuspendTarget,
} from "./components/CatalogBrowser";
import { SuspendDialog } from "./components/CatalogDialogs";
import { EmptyState, QueryBoundary } from "./components/QueryBoundary";
import { catalogKeys, useActiveCatalog, useCatalogMatrix } from "./queries";
import { useStepUp } from "./useStepUp";

export function ActiveCatalogPage() {
  const { t, i18n } = useTranslation("catalog");
  const queryClient = useQueryClient();
  const active = useActiveCatalog();
  const matrix = useCatalogMatrix();
  const canSuspend = hasPartnerPermission("partner.method.suspend");
  const [target, setTarget] = useState<SuspendTarget | null>(null);
  const [reason, setReason] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<{
    key: string;
    ref: string | null;
  } | null>(null);

  const stepUp = useStepUp(CATALOG_SUSPENSION_ACTION, (caught) =>
    setError({ key: catalogErrorKey(caught), ref: correlationId(caught) }),
  );

  async function suspend(current: SuspendTarget, motif: string) {
    setError(null);
    await stepUp.start(async (proof) => {
      const request = { reason: motif, stepUpProof: proof };
      if (current.kind === "partner") {
        await partnerService.suspendPartner(current.code, request);
      } else {
        await partnerService.suspendMethod(current.code, request);
      }
      setNotice(t("suspend.done"));
      await queryClient.invalidateQueries({ queryKey: catalogKeys.all });
    });
    setTarget(null);
    setReason(null);
  }

  const data = active.data;
  return (
    <section className={pageClass}>
      <PageTitle title={t("active.title")} subtitle={t("active.subtitle")} />
      {error ? (
        <ErrorNotice message={t(error.key)} reference={error.ref} />
      ) : null}
      <ToastNotice message={notice} onDismiss={() => setNotice(null)} />
      <QueryBoundary query={active}>
        {data && data.status === "UNINITIALIZED" ? (
          <div className={stateClass}>
            <EmptyState message={t("active.uninitialized")} />
            <Link
              className={buttonClass("primary")}
              to="/catalog/partners/drafts"
            >
              {t("active.goToDrafts")}
            </Link>
          </div>
        ) : data ? (
          <>
            <p className={summaryClass}>
              {t("active.summary", {
                version: data.catalogVersion,
                date: formatDate(data.publishedAt ?? null, i18n.language),
              })}
            </p>
            <p className={summaryClass}>
              {t("active.openCountries", {
                list: data.countries.join(", ") || "—",
              })}{" "}
              {t("active.openCurrencies", {
                list: data.currencies.join(", ") || "—",
              })}
            </p>
            <QueryBoundary query={matrix}>
              <CatalogBrowser
                rows={rowsFromPartners(data.partners)}
                matrixRows={matrix.data?.items ?? []}
                partners={data.partners}
                onSuspend={canSuspend ? setTarget : undefined}
              />
            </QueryBoundary>
          </>
        ) : null}
      </QueryBoundary>
      {target && reason === null ? (
        <SuspendDialog
          title={t(
            target.kind === "partner"
              ? "suspend.partnerTitle"
              : "suspend.methodTitle",
            { name: target.name },
          )}
          description={t("suspend.description")}
          pending={stepUp.busy}
          onCancel={() => setTarget(null)}
          onSubmit={(motif) => {
            setReason(motif);
            void suspend(target, motif);
          }}
        />
      ) : null}
      {stepUp.dialog}
    </section>
  );
}
