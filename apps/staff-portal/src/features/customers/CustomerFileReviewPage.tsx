import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router";
import { useTranslation } from "react-i18next";
import type {
  CustomerCatalogVersion,
  CustomerFormField,
  CustomerRejectionReason,
  StaffCustomerFileResponse,
} from "@kgpay/contracts/transport";
import { ErrorNotice } from "../../components/ui/ErrorNotice";
import { Icon } from "../../components/ui/Icon";
import { LoadingState } from "../../components/ui/LoadingState";
import { PageTitle } from "../../components/ui/PageTitle";
import { ConfirmationDialog } from "../../components/ui/ConfirmationDialog";
import { ToastNotice } from "../../components/ui/ToastNotice";
import { StepUpDialog } from "../admin/components/StepUpDialog";
import { authService } from "../../services/authService";
import { correlationId } from "../../services/correlationId";
import {
  customerService,
  getCurrentStaffIdentityId,
  hasCustomerPermission,
} from "../../services/customerService";
import { i18nLanguage } from "../../i18n/language";
import {
  errorText,
  labelFor,
  statusTone,
  type StepUpOperation,
} from "./customerFileUtils";
import { StaffDocumentPreview } from "./components/StaffDocumentPreview";
import "./customerFiles.css";

interface ActionConfirmation {
  title: string;
  description: string;
  confirmLabel: string;
  destructive?: boolean;
}

export function CustomerFileReviewPage() {
  const { fileId = "" } = useParams();
  const { t, i18n } = useTranslation();
  const [file, setFile] = useState<StaffCustomerFileResponse | null>(null);
  const [catalog, setCatalog] = useState<CustomerCatalogVersion | null>(null);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reference, setReference] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [complementMessage, setComplementMessage] = useState("");
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [reasonCode, setReasonCode] = useState("");
  const [rejectionDetail, setRejectionDetail] = useState("");
  const [lifecycleReason, setLifecycleReason] = useState("");
  const [stepUp, setStepUp] = useState<StepUpOperation | null>(null);
  const [assignmentDialog, setAssignmentDialog] = useState(false);
  const [assignmentMode, setAssignmentMode] = useState<"assign" | "continue">(
    "continue",
  );
  const [assignmentActionLabel, setAssignmentActionLabel] = useState<
    string | null
  >(null);
  const [actionConfirmation, setActionConfirmation] =
    useState<ActionConfirmation | null>(null);
  const pendingAssignedAction = useRef<(() => Promise<unknown>) | null>(null);
  const [preview, setPreview] = useState<{
    documentId: string;
    version: number;
    filename: string;
    mimeType: string;
  } | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const canRead = hasCustomerPermission("customer.file.read");
  const staffIdentityId = getCurrentStaffIdentityId();

  const load = useCallback(async () => {
    if (!fileId) return;
    setLoading(true);
    setError(null);
    try {
      const response = await customerService.getFile(fileId);
      setFile(response);
      setSelectedItems([]);
      setCatalog(
        response.catalogVersionId
          ? await customerService.getCatalog(response.catalogVersionId)
          : null,
      );
    } catch (caught) {
      setError(errorText(caught, t));
      setReference(correlationId(caught));
    } finally {
      setLoading(false);
    }
  }, [fileId, staffIdentityId, t]);

  useEffect(() => {
    if (canRead) void load();
  }, [canRead, load]);

  useEffect(() => {
    if (!preview || !file) return;
    const controller = new AbortController();
    let active = true;
    let objectUrl: string | null = null;
    void customerService
      .readDocument(
        file.id,
        preview.documentId,
        preview.version,
        controller.signal,
      )
      .then(({ data }) => {
        if (active) {
          objectUrl = URL.createObjectURL(data);
          setPreviewUrl(objectUrl);
        }
      })
      .catch((caught: unknown) => {
        if (active) {
          setError(errorText(caught, t));
          setReference(correlationId(caught));
        }
      });
    return () => {
      active = false;
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [file, preview, t]);

  async function refreshAfter(action: () => Promise<unknown>) {
    setPending(true);
    setError(null);
    setNotice(null);
    try {
      await action();
      setNotice(t("customerFiles.success"));
      await load();
    } catch (caught) {
      setError(errorText(caught, t));
      setReference(correlationId(caught));
    } finally {
      setPending(false);
    }
  }

  function runWithAssignment(
    action: () => Promise<unknown>,
    actionLabel: string,
    confirmation?: ActionConfirmation,
  ) {
    if (staffIdentityId && file?.assignedTo === staffIdentityId) {
      if (confirmation) {
        pendingAssignedAction.current = action;
        setActionConfirmation(confirmation);
      } else {
        void action();
      }
      return;
    }
    pendingAssignedAction.current = action;
    setAssignmentMode("continue");
    setAssignmentActionLabel(actionLabel);
    setAssignmentDialog(true);
  }

  function requestAssignment() {
    pendingAssignedAction.current = async () => {
      setNotice(t("customerFiles.assignedToYou"));
      await load();
    };
    setAssignmentMode("assign");
    setAssignmentActionLabel(null);
    setAssignmentDialog(true);
  }

  async function confirmAction() {
    const action = pendingAssignedAction.current;
    pendingAssignedAction.current = null;
    setActionConfirmation(null);
    if (action) await action();
  }

  async function confirmAssignmentAndContinue() {
    if (!file || !staffIdentityId || !pendingAssignedAction.current) {
      setAssignmentDialog(false);
      setAssignmentActionLabel(null);
      setError(t("customerFiles.errors.generic"));
      setReference(null);
      return;
    }

    const action = pendingAssignedAction.current;
    pendingAssignedAction.current = null;
    setPending(true);
    setError(null);
    setReference(null);
    try {
      const latest = await customerService.getFile(file.id);
      if (
        latest.assignedTo !== file.assignedTo &&
        latest.assignedTo !== staffIdentityId
      ) {
        setFile(latest);
        setAssignmentDialog(false);
        setAssignmentActionLabel(null);
        setError(t("customerFiles.assignmentChanged"));
        return;
      }

      let assignedTo = latest.assignedTo;
      if (assignedTo !== staffIdentityId) {
        const result = await customerService.assignToSelf(file.id);
        assignedTo = result.assignedTo;
      }
      if (assignedTo !== staffIdentityId) {
        setAssignmentDialog(false);
        setAssignmentActionLabel(null);
        setError(t("customerFiles.assignmentChanged"));
        return;
      }

      setAssignmentDialog(false);
      setAssignmentActionLabel(null);
      setFile((current) =>
        current ? { ...current, assignedTo: staffIdentityId } : current,
      );
      await action();
    } catch (caught) {
      setAssignmentDialog(false);
      setAssignmentActionLabel(null);
      setError(errorText(caught, t));
      setReference(correlationId(caught));
    } finally {
      setPending(false);
    }
  }

  async function beginStepUp(complete: (proof: string) => Promise<void>) {
    setPending(true);
    setError(null);
    try {
      const response = await authService.stepUp({
        action: "customer-decision",
        locale: i18nLanguage(),
      });
      if ("proof" in response) {
        await complete(response.proof);
        setNotice(t("customerFiles.success"));
        await load();
      } else {
        setStepUp({ challengeId: response.challengeId, complete });
      }
    } catch (caught) {
      setError(errorText(caught, t));
      setReference(correlationId(caught));
    } finally {
      setPending(false);
    }
  }

  async function confirmStepUp(code: string) {
    if (!stepUp) return;
    setPending(true);
    setError(null);
    try {
      const response = await authService.stepUp({
        action: "customer-decision",
        challengeId: stepUp.challengeId,
        code,
        locale: i18nLanguage(),
      });
      if (!("proof" in response)) throw new Error("Missing step-up proof.");
      await stepUp.complete(response.proof);
      setStepUp(null);
      setNotice(t("customerFiles.success"));
      await load();
    } catch (caught) {
      setError(errorText(caught, t));
      setReference(correlationId(caught));
    } finally {
      setPending(false);
    }
  }

  function toggleComplement(code: string) {
    setSelectedItems((current) =>
      current.includes(code)
        ? current.filter((item) => item !== code)
        : [...current, code],
    );
  }

  if (!canRead) {
    return (
      <section className="page customer-ops">
        <PageTitle title={t("customerFiles.detailTitle")} />
        <ErrorNotice message={t("customerFiles.errors.forbidden")} />
      </section>
    );
  }
  if (loading && !file) return <LoadingState />;
  if (!file) {
    return (
      <section className="page customer-ops">
        <PageTitle title={t("customerFiles.detailTitle")} />
        {error ? <ErrorNotice message={error} reference={reference} /> : null}
        <button
          className="btn btn--secondary"
          onClick={() => void load()}
          type="button"
        >
          {t("common.retry")}
        </button>
      </section>
    );
  }

  const canComment = hasCustomerPermission("customer.file.comment");
  const canComplement =
    hasCustomerPermission("customer.file.request-complement") &&
    file.status === "A_VERIFIER";
  const canValidate =
    hasCustomerPermission("customer.file.validate") &&
    file.status === "A_VERIFIER";
  const canReject =
    hasCustomerPermission("customer.file.reject") &&
    file.status === "A_VERIFIER";
  const canReadDocuments = hasCustomerPermission("customer.document.read");
  const canAssign =
    hasCustomerPermission("customer.file.assign") &&
    ["A_VERIFIER", "INCOMPLET"].includes(file.status);
  const canSuspend =
    hasCustomerPermission("customer.account.suspend") &&
    file.status === "VALIDE";
  const canReactivate =
    hasCustomerPermission("customer.account.reactivate") &&
    file.status === "SUSPENDU";
  const canClose =
    hasCustomerPermission("customer.account.close") &&
    ["VALIDE", "SUSPENDU"].includes(file.status);
  const requestableFields =
    catalog?.formFields.filter(
      (field) => !field.archived && field.type !== "FILE",
    ) ?? [];
  const requestableDocuments = catalog?.documentRequirements ?? [];

  return (
    <section className="page customer-ops">
      <PageTitle
        title={t("customerFiles.detailTitle")}
        subtitle={`${file.customer.contact.email} · ${file.id}`}
      />
      <div className="customer-ops__tabs">
        <Link to="/customers/files">{t("customerFiles.backToQueue")}</Link>
        {hasCustomerPermission("customer.catalog.read") ? (
          <Link to="/customers/catalogs">{t("customerFiles.catalogs")}</Link>
        ) : null}
      </div>
      {error ? <ErrorNotice message={error} reference={reference} /> : null}
      <ToastNotice message={notice} onDismiss={() => setNotice(null)} />
      <section className="customer-ops__panel">
        <div className="customer-ops__file-heading">
          <h2>{t(`customerFiles.status.${file.status}`)}</h2>
          <span
            className={`customer-ops__badge customer-ops__badge--${statusTone(file.status)}`}
          >
            {t(`customerFiles.status.${file.status}`)}
          </span>
        </div>
        <div
          className={`customer-file-assignment${file.assignedTo === staffIdentityId && staffIdentityId ? " customer-file-assignment--mine" : ""}`}
        >
          <div className="customer-file-assignment__message">
            <Icon
              className="customer-file-assignment__icon"
              name={
                file.assignedTo === staffIdentityId && staffIdentityId
                  ? "check"
                  : "info"
              }
            />
            <div className="customer-file-assignment__copy">
              <span className="customer-file-assignment__label">
                {t("customerFiles.assignmentLabel")}
              </span>
              <strong>
                {file.assignedTo === null
                  ? t("customerFiles.unassigned")
                  : file.assignedTo === staffIdentityId
                    ? t("customerFiles.assignedToYou")
                    : t("customerFiles.assignedToAnother")}
              </strong>
              <p>
                {file.assignedTo === null
                  ? t("customerFiles.assignmentFreeDescription")
                  : file.assignedTo === staffIdentityId
                    ? t("customerFiles.assignmentMineDescription")
                    : `${t("customerFiles.assignmentOtherDescription")} · ${file.assignedTo}`}
              </p>
            </div>
          </div>
          {canAssign &&
          staffIdentityId !== null &&
          file.assignedTo !== staffIdentityId ? (
            <button
              className="btn btn--secondary"
              disabled={pending}
              onClick={requestAssignment}
              type="button"
            >
              {file.assignedTo === null
                ? t("customerFiles.assignToMe")
                : t("customerFiles.takeOver")}
            </button>
          ) : null}
        </div>
        <dl className="customer-ops__facts">
          <div>
            <dt>{t("customerFiles.email")}</dt>
            <dd>{file.customer.contact.email}</dd>
          </div>
          <div>
            <dt>{t("customerFiles.phone")}</dt>
            <dd>{file.customer.contact.phone ?? "—"}</dd>
          </div>
          <div>
            <dt>{t("customerFiles.customerId")}</dt>
            <dd>
              <code>{file.customer.customerId}</code>
            </dd>
          </div>
          <div>
            <dt>{t("customerFiles.identityId")}</dt>
            <dd>
              <code>{file.customer.identityId}</code>
            </dd>
          </div>
          <div>
            <dt>{t("customerFiles.catalogVersion")}</dt>
            <dd>
              {catalog ? `v${catalog.version}` : t("customerFiles.noCatalog")}
            </dd>
          </div>
          <div>
            <dt>{t("customerFiles.assignedTo")}</dt>
            <dd>
              {file.assignedTo === null
                ? t("customerFiles.unassigned")
                : file.assignedTo === staffIdentityId
                  ? t("customerFiles.assignedToYou")
                  : `${t("customerFiles.assignedToAnother")} · ${file.assignedTo}`}
            </dd>
          </div>
        </dl>
        <div className="customer-ops__profile">
          <h3>{t("customerFiles.profile")}</h3>
          {Object.entries(file.profile).length ? (
            <dl className="customer-ops__facts">
              {Object.entries(file.profile).map(([key, value]) => (
                <div key={key}>
                  <dt>
                    {catalog?.formFields.find((field) => field.code === key)
                      ?.label[i18n.language.startsWith("fr") ? "fr" : "en"] ??
                      key}
                  </dt>
                  <dd>
                    {Array.isArray(value) ? value.join(", ") : String(value)}
                  </dd>
                </div>
              ))}
            </dl>
          ) : (
            <p>{t("customerFiles.profileEmpty")}</p>
          )}
        </div>
      </section>

      <section className="customer-ops__panel">
        <h2>{t("customerFiles.documents")}</h2>
        {!canReadDocuments ? (
          <p>{t("customerFiles.noDocumentPermission")}</p>
        ) : null}
        {file.documents.map((document) => {
          const requirement = catalog?.documentRequirements.find(
            (item) => item.code === document.requirementCode,
          );
          return (
            <article className="customer-ops__document" key={document.id}>
              <h3>
                {requirement
                  ? labelFor(requirement.label, i18n.language)
                  : document.requirementCode}
              </h3>
              {document.versions.map((version) => (
                <div
                  className="customer-ops__version"
                  key={`${document.id}-${version.version}`}
                >
                  <span>
                    {version.originalName} · v{version.version}
                  </span>
                  {canReadDocuments ? (
                    <button
                      className="btn btn--secondary"
                      onClick={() =>
                        setPreview({
                          documentId: document.id,
                          version: version.version,
                          filename: version.originalName,
                          mimeType: version.mimeType,
                        })
                      }
                      type="button"
                    >
                      {t("customerFiles.preview")}
                    </button>
                  ) : null}
                </div>
              ))}
            </article>
          );
        })}
      </section>

      <section className="customer-ops__panel">
        <h2>{t("customerFiles.internalNotes")}</h2>
        {file.comments.map((comment) => (
          <article className="customer-ops__note" key={comment.id}>
            <p>{comment.body}</p>
            <small>
              {new Intl.DateTimeFormat(i18n.language, {
                dateStyle: "medium",
                timeStyle: "short",
              }).format(new Date(comment.createdAt))}
            </small>
          </article>
        ))}
        {canComment ? (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (!note.trim()) return;
              runWithAssignment(
                () =>
                  refreshAfter(async () => {
                    await customerService.addComment(file.id, note.trim());
                    setNote("");
                  }),
                t("customerFiles.addNote"),
              );
            }}
          >
            <label className="field">
              <span className="field__label">
                {t("customerFiles.noteLabel")}
              </span>
              <textarea
                className="field__input customer-ops__textarea"
                maxLength={4000}
                value={note}
                onChange={(event) => setNote(event.currentTarget.value)}
              />
            </label>
            <button
              className="btn btn--secondary"
              disabled={pending || !note.trim()}
              type="submit"
            >
              {t("customerFiles.addNote")}
            </button>
          </form>
        ) : null}
      </section>

      {canComplement ? (
        <section className="customer-ops__panel">
          <h2>{t("customerFiles.requestComplement")}</h2>
          <fieldset className="customer-ops__choices">
            <legend>{t("customerFiles.itemsToRequest")}</legend>
            {requestableFields.map((field: CustomerFormField) => (
              <label key={field.code}>
                <input
                  checked={selectedItems.includes(field.code)}
                  onChange={() => toggleComplement(field.code)}
                  type="checkbox"
                />
                {labelFor(field.label, i18n.language)}
              </label>
            ))}
            {requestableDocuments.map((document) => (
              <label key={document.code}>
                <input
                  checked={selectedItems.includes(`DOC:${document.code}`)}
                  onChange={() => toggleComplement(`DOC:${document.code}`)}
                  type="checkbox"
                />
                {labelFor(document.label, i18n.language)}
              </label>
            ))}
          </fieldset>
          <label className="field">
            <span className="field__label">
              {t("customerFiles.messageToCustomer")}
            </span>
            <textarea
              className="field__input customer-ops__textarea"
              maxLength={4000}
              value={complementMessage}
              onChange={(event) =>
                setComplementMessage(event.currentTarget.value)
              }
            />
          </label>
          <button
            className="btn btn--secondary"
            disabled={
              pending || !selectedItems.length || !complementMessage.trim()
            }
            onClick={() =>
              runWithAssignment(
                () =>
                  refreshAfter(async () => {
                    await customerService.requestComplement(
                      file.id,
                      selectedItems,
                      complementMessage.trim(),
                    );
                    setComplementMessage("");
                    setSelectedItems([]);
                  }),
                t("customerFiles.sendComplement"),
                {
                  title: t("customerFiles.confirmComplementTitle"),
                  description: t("customerFiles.confirmComplementDescription"),
                  confirmLabel: t("customerFiles.sendComplement"),
                },
              )
            }
            type="button"
          >
            {t("customerFiles.sendComplement")}
          </button>
        </section>
      ) : null}

      {canValidate || canReject ? (
        <section className="customer-ops__panel">
          <h2>{t("customerFiles.decision")}</h2>
          {canValidate ? (
            <button
              className="btn btn--primary"
              disabled={pending}
              onClick={() =>
                runWithAssignment(
                  () =>
                    beginStepUp(async (proof) => {
                      await customerService.validateFile(file.id, proof);
                    }),
                  t("customerFiles.validate"),
                  {
                    title: t("customerFiles.confirmValidateTitle"),
                    description: t("customerFiles.confirmValidateDescription"),
                    confirmLabel: t("customerFiles.validate"),
                  },
                )
              }
              type="button"
            >
              {t("customerFiles.validate")}
            </button>
          ) : null}
          {canReject ? (
            <div className="customer-ops__reject">
              <label className="field">
                <span className="field__label">
                  {t("customerFiles.rejectionReason")}
                </span>
                <select
                  className="field__input"
                  value={reasonCode}
                  onChange={(event) => setReasonCode(event.currentTarget.value)}
                >
                  <option value="">{t("customerFiles.chooseReason")}</option>
                  {(catalog?.rejectionReasons ?? []).map(
                    (reason: CustomerRejectionReason) => (
                      <option key={reason.code} value={reason.code}>
                        {labelFor(reason.label, i18n.language)}
                      </option>
                    ),
                  )}
                </select>
              </label>
              <label className="field">
                <span className="field__label">
                  {t("customerFiles.rejectionDetail")}
                </span>
                <textarea
                  className="field__input customer-ops__textarea"
                  maxLength={2000}
                  value={rejectionDetail}
                  onChange={(event) =>
                    setRejectionDetail(event.currentTarget.value)
                  }
                />
              </label>
              <button
                className="btn btn--danger"
                disabled={
                  pending ||
                  !reasonCode ||
                  (catalog?.rejectionReasons.find(
                    (reason) => reason.code === reasonCode,
                  )?.detailRequired === true &&
                    !rejectionDetail.trim())
                }
                onClick={() =>
                  runWithAssignment(
                    () =>
                      beginStepUp(async (proof) => {
                        await customerService.rejectFile(
                          file.id,
                          proof,
                          reasonCode,
                          rejectionDetail.trim() || undefined,
                        );
                      }),
                    t("customerFiles.reject"),
                    {
                      title: t("customerFiles.confirmRejectTitle"),
                      description: t("customerFiles.confirmRejectDescription"),
                      confirmLabel: t("customerFiles.reject"),
                      destructive: true,
                    },
                  )
                }
                type="button"
              >
                {t("customerFiles.reject")}
              </button>
            </div>
          ) : null}
        </section>
      ) : null}

      {canSuspend || canReactivate || canClose ? (
        <section className="customer-ops__panel">
          <h2>{t("customerFiles.lifecycle")}</h2>
          <label className="field">
            <span className="field__label">
              {t("customerFiles.lifecycleReason")}
            </span>
            <textarea
              className="field__input customer-ops__textarea"
              maxLength={1000}
              value={lifecycleReason}
              onChange={(event) =>
                setLifecycleReason(event.currentTarget.value)
              }
            />
          </label>
          {(
            [
              ["suspend", canSuspend],
              ["reactivate", canReactivate],
              ["close", canClose],
            ] as const
          ).map(([action, allowed]) =>
            allowed ? (
              <button
                className={
                  action === "close" ? "btn btn--danger" : "btn btn--secondary"
                }
                disabled={pending}
                key={action}
                onClick={() =>
                  runWithAssignment(
                    () =>
                      beginStepUp(async (proof) => {
                        await customerService.changeLifecycle(
                          file.customer.customerId,
                          action,
                          proof,
                          lifecycleReason.trim() || undefined,
                        );
                      }),
                    t(`customerFiles.lifecycleAction.${action}`),
                    {
                      title: t("customerFiles.confirmActionTitle"),
                      description: t(`customerFiles.confirm.${action}`),
                      confirmLabel: t(
                        `customerFiles.lifecycleAction.${action}`,
                      ),
                      destructive: action === "close",
                    },
                  )
                }
                type="button"
              >
                {t(`customerFiles.lifecycleAction.${action}`)}
              </button>
            ) : null,
          )}
        </section>
      ) : null}

      <section className="customer-ops__panel">
        <h2>{t("customerFiles.history")}</h2>
        <ol className="customer-ops__timeline">
          {file.timeline.map((event, index) => (
            <li key={`${event.eventType}-${event.createdAt}-${index}`}>
              <strong>
                {t(`customerFiles.events.${event.eventType}`, {
                  defaultValue: event.eventType,
                })}
              </strong>
              <time dateTime={event.createdAt}>
                {new Intl.DateTimeFormat(i18n.language, {
                  dateStyle: "medium",
                  timeStyle: "short",
                }).format(new Date(event.createdAt))}
              </time>
              {event.message ? <p>{event.message}</p> : null}
            </li>
          ))}
        </ol>
      </section>
      {stepUp ? (
        <StepUpDialog
          error={error}
          pending={pending}
          reference={reference}
          onCancel={() => setStepUp(null)}
          onConfirm={(code) => void confirmStepUp(code)}
        />
      ) : null}
      {actionConfirmation ? (
        <ConfirmationDialog
          title={actionConfirmation.title}
          description={actionConfirmation.description}
          confirmLabel={actionConfirmation.confirmLabel}
          destructive={actionConfirmation.destructive}
          pending={pending}
          onCancel={() => {
            pendingAssignedAction.current = null;
            setActionConfirmation(null);
          }}
          onConfirm={() => void confirmAction()}
        />
      ) : null}
      {assignmentDialog ? (
        <ConfirmationDialog
          title={t(
            assignmentMode === "assign"
              ? "customerFiles.confirmAssignmentTitle"
              : "customerFiles.assignmentRequired",
          )}
          description={
            t(
              file.assignedTo === null
                ? "customerFiles.assignmentFreeDescription"
                : "customerFiles.assignmentOtherDescription",
            ) +
            (assignmentActionLabel
              ? ` ${t("customerFiles.assignmentContinueAction", {
                  action: assignmentActionLabel,
                })}`
              : "")
          }
          confirmLabel={t(
            assignmentMode === "assign"
              ? file.assignedTo === null
                ? "customerFiles.assignToMe"
                : "customerFiles.takeOver"
              : "customerFiles.confirmAssignment",
          )}
          pending={pending}
          onCancel={() => {
            pendingAssignedAction.current = null;
            setAssignmentDialog(false);
          }}
          onConfirm={() => void confirmAssignmentAndContinue()}
        />
      ) : null}
      {preview ? (
        <StaffDocumentPreview
          filename={preview.filename}
          mimeType={preview.mimeType}
          objectUrl={previewUrl}
          onClose={() => {
            setPreviewUrl(null);
            setPreview(null);
          }}
          t={t}
        />
      ) : null}
    </section>
  );
}
