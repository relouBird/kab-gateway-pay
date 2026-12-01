import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import type {
  CustomerCatalogVersion,
  CustomerCatalogVersionSummary,
} from "@kgpay/contracts/transport";
import { customerCatalogDraftSchema } from "@kgpay/contracts/transport";
import { ErrorNotice } from "../../components/ui/ErrorNotice";
import { LoadingState } from "../../components/ui/LoadingState";
import { PageTitle } from "../../components/ui/PageTitle";
import { StepUpDialog } from "../admin/components/StepUpDialog";
import { authService } from "../../services/authService";
import { correlationId } from "../../services/correlationId";
import {
  customerService,
  hasCustomerPermission,
} from "../../services/customerService";
import { i18nLanguage } from "../../i18n/language";
import { errorText, type StepUpOperation } from "./customerFileUtils";
import { CustomerCatalogDocumentsEditor } from "./components/CustomerCatalogDocumentsEditor";
import { CustomerCatalogFieldsEditor } from "./components/CustomerCatalogFieldsEditor";
import { CustomerCatalogPreview } from "./components/CustomerCatalogPreview";
import { CustomerCatalogRejectionReasonsEditor } from "./components/CustomerCatalogRejectionReasonsEditor";
import "./customerFiles.css";

export function CustomerCatalogPage() {
  const { t } = useTranslation();
  const [versions, setVersions] = useState<CustomerCatalogVersionSummary[]>([]);
  const [catalog, setCatalog] = useState<CustomerCatalogVersion | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reference, setReference] = useState<string | null>(null);
  const [stepUp, setStepUp] = useState<StepUpOperation | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const canRead = hasCustomerPermission("customer.catalog.read");
  const canManage = hasCustomerPermission("customer.catalog.manage");
  const canPublish = hasCustomerPermission("customer.catalog.publish");

  const loadVersions = useCallback(
    async (preferredId?: string) => {
      setLoading(true);
      setError(null);
      try {
        const response = await customerService.listCatalogs();
        setVersions(response);
        const selected =
          response.find((version) => version.id === preferredId) ?? response[0];
        if (selected) {
          const detail = await customerService.getCatalog(selected.id);
          setCatalog(detail);
        } else {
          setCatalog(null);
        }
        setHasUnsavedChanges(false);
      } catch (caught) {
        setError(errorText(caught, t));
        setReference(correlationId(caught));
      } finally {
        setLoading(false);
      }
    },
    [t],
  );

  useEffect(() => {
    if (canRead) void loadVersions();
  }, [canRead, loadVersions]);

  async function createDraft() {
    setPending(true);
    setError(null);
    try {
      const draft = await customerService.createCatalogDraft();
      setCatalog(draft);
      setHasUnsavedChanges(false);
      setVersions(await customerService.listCatalogs());
    } catch (caught) {
      setError(errorText(caught, t));
      setReference(correlationId(caught));
    } finally {
      setPending(false);
    }
  }

  async function saveDraft() {
    if (!catalog || catalog.status !== "DRAFT") return;
    setPending(true);
    setError(null);
    try {
      const draftInput = await customerCatalogDraftSchema.validate({
        formFields: catalog.formFields,
        documentRequirements: catalog.documentRequirements,
        rejectionReasons: catalog.rejectionReasons,
      });
      const updated = await customerService.saveCatalogDraft(
        catalog.id,
        draftInput,
      );
      setCatalog(updated);
      setHasUnsavedChanges(false);
      setNotice(t("customerFiles.catalogSaved"));
      setVersions(await customerService.listCatalogs());
    } catch (caught) {
      setError(errorText(caught, t));
      setReference(correlationId(caught));
    } finally {
      setPending(false);
    }
  }

  async function selectCatalog(versionId: string) {
    setLoading(true);
    setError(null);
    try {
      setCatalog(await customerService.getCatalog(versionId));
      setHasUnsavedChanges(false);
    } catch (caught) {
      setError(errorText(caught, t));
      setReference(correlationId(caught));
    } finally {
      setLoading(false);
    }
  }

  async function beginPublish() {
    if (!catalog || catalog.status !== "DRAFT" || hasUnsavedChanges) return;
    setPending(true);
    setError(null);
    try {
      const result = await authService.stepUp({
        action: "customer-decision",
        locale: i18nLanguage(),
      });
      if ("proof" in result) {
        await customerService.publishCatalog(catalog.id, result.proof);
        setNotice(t("customerFiles.catalogPublished"));
        await loadVersions(catalog.id);
      } else {
        setStepUp({
          challengeId: result.challengeId,
          complete: async (proof) => {
            await customerService.publishCatalog(catalog.id, proof);
          },
        });
      }
    } catch (caught) {
      setError(errorText(caught, t));
      setReference(correlationId(caught));
    } finally {
      setPending(false);
    }
  }

  async function confirmPublish(code: string) {
    if (!stepUp || !catalog) return;
    const catalogId = catalog.id;
    setPending(true);
    setError(null);
    try {
      const result = await authService.stepUp({
        action: "customer-decision",
        challengeId: stepUp.challengeId,
        code,
        locale: i18nLanguage(),
      });
      if (!("proof" in result)) throw new Error("Missing step-up proof.");
      await stepUp.complete(result.proof);
      setStepUp(null);
      setNotice(t("customerFiles.catalogPublished"));
      await loadVersions(catalogId);
    } catch (caught) {
      setError(errorText(caught, t));
      setReference(correlationId(caught));
    } finally {
      setPending(false);
    }
  }

  if (!canRead) {
    return (
      <section className="page customer-ops">
        <PageTitle title={t("customerFiles.catalogs")} />
        <ErrorNotice message={t("customerFiles.errors.forbidden")} />
      </section>
    );
  }

  return (
    <section className="page customer-ops">
      <PageTitle
        title={t("customerFiles.catalogs")}
        subtitle={t("customerFiles.catalogSubtitle")}
      />
      <div className="customer-ops__tabs">
        <Link to="/customers/files">{t("customerFiles.queue")}</Link>
        <Link aria-current="page" to="/customers/catalogs">
          {t("customerFiles.catalogs")}
        </Link>
      </div>
      {hasUnsavedChanges ? (
        <p className="customer-catalog__unsaved" role="status">
          {t("customerFiles.unsavedCatalogChanges")}
        </p>
      ) : null}
      {error ? <ErrorNotice message={error} reference={reference} /> : null}
      {notice ? (
        <p className="customer-ops__notice" role="status">
          {notice}
        </p>
      ) : null}
      {loading ? <LoadingState /> : null}
      {versions.length ? (
        <div className="customer-catalog__toolbar">
          <label className="field">
            <span className="field__label">
              {t("customerFiles.catalogVersion")}
            </span>
            <select
              className="field__input"
              disabled={loading || pending || hasUnsavedChanges}
              value={catalog?.id ?? ""}
              onChange={(event) =>
                void selectCatalog(event.currentTarget.value)
              }
            >
              {versions.map((version) => (
                <option key={version.id} value={version.id}>
                  {t("customerFiles.catalogVersionOption", {
                    version: version.version,
                    status: t(`customerFiles.catalogStatus.${version.status}`),
                  })}
                </option>
              ))}
            </select>
          </label>
          {catalog ? (
            <p className="customer-catalog__version-state" role="status">
              {t(`customerFiles.catalogStatus.${catalog.status}`)}
            </p>
          ) : null}
        </div>
      ) : !loading ? (
        <p>{t("customerFiles.noCatalogVersions")}</p>
      ) : null}
      {catalog ? (
        <>
          <p className="customer-catalog__immutability">
            {t("customerFiles.catalogImmutability")}
          </p>
          <form
            className="customer-catalog__form"
            onSubmit={(event) => {
              event.preventDefault();
              void saveDraft();
            }}
          >
            <div className="customer-catalog__builder">
              <CustomerCatalogFieldsEditor
                fields={catalog.formFields}
                disabled={
                  !canManage || catalog.status !== "DRAFT" || pending || loading
                }
                onChange={(formFields) => {
                  setHasUnsavedChanges(true);
                  setCatalog((current) =>
                    current ? { ...current, formFields } : current,
                  );
                }}
              />
              <CustomerCatalogDocumentsEditor
                requirements={catalog.documentRequirements}
                fields={catalog.formFields}
                disabled={
                  !canManage || catalog.status !== "DRAFT" || pending || loading
                }
                onChange={(documentRequirements) => {
                  setHasUnsavedChanges(true);
                  setCatalog((current) =>
                    current ? { ...current, documentRequirements } : current,
                  );
                }}
              />
              <CustomerCatalogRejectionReasonsEditor
                reasons={catalog.rejectionReasons}
                disabled={
                  !canManage || catalog.status !== "DRAFT" || pending || loading
                }
                onChange={(rejectionReasons) => {
                  setHasUnsavedChanges(true);
                  setCatalog((current) =>
                    current ? { ...current, rejectionReasons } : current,
                  );
                }}
              />
            </div>
            <CustomerCatalogPreview catalog={catalog} />
            <div className="customer-catalog__actions">
              {canManage && catalog.status === "DRAFT" ? (
                <button
                  className="btn btn--secondary"
                  disabled={pending}
                  type="submit"
                >
                  {t("customerFiles.saveCatalog")}
                </button>
              ) : null}
              {canPublish && catalog.status === "DRAFT" ? (
                <button
                  className="btn btn--primary"
                  disabled={pending || hasUnsavedChanges}
                  onClick={() => void beginPublish()}
                  type="button"
                >
                  {t("customerFiles.publishCatalog")}
                </button>
              ) : null}
            </div>
          </form>
        </>
      ) : null}
      {canManage ? (
        <button
          className="btn btn--secondary"
          disabled={pending || hasUnsavedChanges || loading}
          onClick={() => void createDraft()}
          type="button"
        >
          {t("customerFiles.createDraft")}
        </button>
      ) : null}
      {stepUp ? (
        <StepUpDialog
          error={error}
          pending={pending}
          reference={reference}
          onCancel={() => setStepUp(null)}
          onConfirm={(code) => void confirmPublish(code)}
        />
      ) : null}
    </section>
  );
}
