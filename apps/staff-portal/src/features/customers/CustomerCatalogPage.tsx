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
import { CustomerCatalogJsonEditor } from "./components/CustomerCatalogJsonEditor";
import "./customerFiles.css";

export function CustomerCatalogPage() {
  const { t } = useTranslation();
  const [versions, setVersions] = useState<CustomerCatalogVersionSummary[]>([]);
  const [catalog, setCatalog] = useState<CustomerCatalogVersion | null>(null);
  const [formFields, setFormFields] = useState("[]");
  const [documentRequirements, setDocumentRequirements] = useState("[]");
  const [rejectionReasons, setRejectionReasons] = useState("[]");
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
          setFormFields(JSON.stringify(detail.formFields, null, 2));
          setDocumentRequirements(
            JSON.stringify(detail.documentRequirements, null, 2),
          );
          setRejectionReasons(JSON.stringify(detail.rejectionReasons, null, 2));
        } else {
          setCatalog(null);
        }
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
      setFormFields(JSON.stringify(draft.formFields, null, 2));
      setDocumentRequirements(
        JSON.stringify(draft.documentRequirements, null, 2),
      );
      setRejectionReasons(JSON.stringify(draft.rejectionReasons, null, 2));
      setVersions(await customerService.listCatalogs());
    } catch (caught) {
      setError(errorText(caught, t));
      setReference(correlationId(caught));
    } finally {
      setPending(false);
    }
  }

  function parseArray(text: string): unknown[] {
    const value: unknown = JSON.parse(text);
    if (!Array.isArray(value))
      throw new Error("Catalog values must be arrays.");
    return value;
  }

  async function saveDraft() {
    if (!catalog || catalog.status !== "DRAFT") return;
    setPending(true);
    setError(null);
    try {
      const draftInput = await customerCatalogDraftSchema.validate({
        formFields: parseArray(formFields),
        documentRequirements: parseArray(documentRequirements),
        rejectionReasons: parseArray(rejectionReasons),
      });
      const updated = await customerService.saveCatalogDraft(
        catalog.id,
        draftInput,
      );
      setCatalog(updated);
      setNotice(t("customerFiles.catalogSaved"));
      await loadVersions(updated.id);
    } catch (caught) {
      setError(errorText(caught, t));
      setReference(correlationId(caught));
    } finally {
      setPending(false);
    }
  }

  async function beginPublish() {
    if (!catalog || catalog.status !== "DRAFT") return;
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
      {error ? <ErrorNotice message={error} reference={reference} /> : null}
      {notice ? (
        <p className="customer-ops__notice" role="status">
          {notice}
        </p>
      ) : null}
      {loading ? <LoadingState /> : null}
      {versions.length ? (
        <label className="field">
          <span className="field__label">
            {t("customerFiles.catalogVersion")}
          </span>
          <select
            className="field__input"
            value={catalog?.id ?? ""}
            onChange={(event) => {
              const selected = versions.find(
                (version) => version.id === event.currentTarget.value,
              );
              if (!selected) return;
              void customerService
                .getCatalog(selected.id)
                .then((detail) => {
                  setCatalog(detail);
                  setFormFields(JSON.stringify(detail.formFields, null, 2));
                  setDocumentRequirements(
                    JSON.stringify(detail.documentRequirements, null, 2),
                  );
                  setRejectionReasons(
                    JSON.stringify(detail.rejectionReasons, null, 2),
                  );
                })
                .catch((caught: unknown) => {
                  setError(errorText(caught, t));
                  setReference(correlationId(caught));
                });
            }}
          >
            {versions.map((version) => (
              <option key={version.id} value={version.id}>
                v{version.version} · {version.status}
              </option>
            ))}
          </select>
        </label>
      ) : !loading ? (
        <p>{t("customerFiles.noCatalogVersions")}</p>
      ) : null}
      {catalog ? (
        <section className="customer-ops__panel">
          <p>{t("customerFiles.catalogImmutability")}</p>
          <CustomerCatalogJsonEditor
            label={t("customerFiles.fields")}
            value={formFields}
            disabled={!canManage || catalog.status !== "DRAFT" || pending}
            onChange={setFormFields}
          />
          <CustomerCatalogJsonEditor
            label={t("customerFiles.documentRequirements")}
            value={documentRequirements}
            disabled={!canManage || catalog.status !== "DRAFT" || pending}
            onChange={setDocumentRequirements}
          />
          <CustomerCatalogJsonEditor
            label={t("customerFiles.rejectionReasons")}
            value={rejectionReasons}
            disabled={!canManage || catalog.status !== "DRAFT" || pending}
            onChange={setRejectionReasons}
          />
          {canManage && catalog.status === "DRAFT" ? (
            <button
              className="btn btn--secondary"
              disabled={pending}
              onClick={() => void saveDraft()}
              type="button"
            >
              {t("customerFiles.saveCatalog")}
            </button>
          ) : null}
          {canPublish && catalog.status === "DRAFT" ? (
            <button
              className="btn btn--primary"
              disabled={pending}
              onClick={() => void beginPublish()}
              type="button"
            >
              {t("customerFiles.publishCatalog")}
            </button>
          ) : null}
        </section>
      ) : null}
      {canManage ? (
        <button
          className="btn btn--secondary"
          disabled={pending}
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
