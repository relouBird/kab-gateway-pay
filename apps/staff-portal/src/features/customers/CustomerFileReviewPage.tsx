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
import { LoadingState } from "../../components/ui/LoadingState";
import { ConfirmationDialog, Icon, PageTitle, ToastNotice } from "@kgpay/ui";
import { StepUpDialog } from "../admin/components/StepUpDialog";
import { authService } from "../../services/authService";
import { correlationId } from "../../services/correlationId";
import {
  customerService,
  getCurrentStaffIdentityId,
  hasCustomerPermission,
} from "../../services/customerService";
import { i18nLanguage } from "../../i18n/language";
import { StaffDocumentPreview } from "./components/StaffDocumentPreview";
import { buttonClass, fieldClass } from "@kgpay/ui/styles/recipes";
import {
  checkboxClass,
  errorText,
  labelFor,
  monoCodeClass,
  opsAssignmentClass,
  opsAssignmentIconClass,
  opsAssignmentLabelClass,
  opsChoiceLabelClass,
  opsChoiceLegendClass,
  opsChoicesClass,
  opsDocumentClass,
  opsFactClass,
  opsFactLabelClass,
  opsFactValueClass,
  opsFactsClass,
  opsNoteClass,
  opsNoteTextClass,
  opsPageClass,
  opsPanelClass,
  opsProfileClass,
  opsRejectClass,
  opsTabLinkClass,
  opsTabsClass,
  opsTextareaClass,
  opsTimeClass,
  opsTimelineClass,
  opsTimelineItemClass,
  opsTimelineTextClass,
  opsVersionClass,
  statusBadgeClass,
  statusTone,
  type StepUpOperation,
} from "./customerFileUtils";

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
      <section className={opsPageClass}>
        <PageTitle title={t("customerFiles.detailTitle")} />
        <ErrorNotice message={t("customerFiles.errors.forbidden")} />
      </section>
    );
  }
  if (loading && !file) return <LoadingState />;
  if (!file) {
    return (
      <section className={opsPageClass}>
        <PageTitle title={t("customerFiles.detailTitle")} />
        {error ? <ErrorNotice message={error} reference={reference} /> : null}
        <button
          className={buttonClass("secondary")}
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
  const assignedToMe =
    file.assignedTo === staffIdentityId && Boolean(staffIdentityId);

  return (
    <section className={opsPageClass}>
      <PageTitle
        title={t("customerFiles.detailTitle")}
        subtitle={`${file.customer.contact.email} · ${file.id}`}
      />
      <div className={opsTabsClass}>
        <Link className={opsTabLinkClass} to="/customers/files">
          {t("customerFiles.backToQueue")}
        </Link>
        {hasCustomerPermission("customer.catalog.read") ? (
          <Link className={opsTabLinkClass} to="/customers/catalogs">
            {t("customerFiles.catalogs")}
          </Link>
        ) : null}
      </div>
      {error ? <ErrorNotice message={error} reference={reference} /> : null}
      <ToastNotice message={notice} onDismiss={() => setNotice(null)} />
      <section className={opsPanelClass}>
        <div className="flex items-center justify-between gap-3">
          <h2>{t(`customerFiles.status.${file.status}`)}</h2>
          <span className={statusBadgeClass(statusTone(file.status))}>
            {t(`customerFiles.status.${file.status}`)}
          </span>
        </div>
        <div className={opsAssignmentClass(Boolean(assignedToMe))}>
          <div className="flex items-start gap-3">
            <Icon
              className={opsAssignmentIconClass(Boolean(assignedToMe))}
              name={assignedToMe ? "check" : "info"}
            />
            <div className="grid gap-1">
              <span className={opsAssignmentLabelClass}>
                {t("customerFiles.assignmentLabel")}
              </span>
              <strong>
                {file.assignedTo === null
                  ? t("customerFiles.unassigned")
                  : file.assignedTo === staffIdentityId
                    ? t("customerFiles.assignedToYou")
                    : t("customerFiles.assignedToAnother")}
              </strong>
              <p className="m-0 text-fg-muted">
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
              className={buttonClass("secondary")}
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
        <dl className={opsFactsClass}>
          <div className={opsFactClass}>
            <dt className={opsFactLabelClass}>{t("customerFiles.email")}</dt>
            <dd className={opsFactValueClass}>{file.customer.contact.email}</dd>
          </div>
          <div className={opsFactClass}>
            <dt className={opsFactLabelClass}>{t("customerFiles.phone")}</dt>
            <dd className={opsFactValueClass}>
              {file.customer.contact.phone ?? "—"}
            </dd>
          </div>
          <div className={opsFactClass}>
            <dt className={opsFactLabelClass}>
              {t("customerFiles.customerId")}
            </dt>
            <dd className={opsFactValueClass}>
              <code className={monoCodeClass}>{file.customer.customerId}</code>
            </dd>
          </div>
          <div className={opsFactClass}>
            <dt className={opsFactLabelClass}>
              {t("customerFiles.identityId")}
            </dt>
            <dd className={opsFactValueClass}>
              <code className={monoCodeClass}>{file.customer.identityId}</code>
            </dd>
          </div>
          <div className={opsFactClass}>
            <dt className={opsFactLabelClass}>
              {t("customerFiles.catalogVersion")}
            </dt>
            <dd className={opsFactValueClass}>
              {catalog ? `v${catalog.version}` : t("customerFiles.noCatalog")}
            </dd>
          </div>
          <div className={opsFactClass}>
            <dt className={opsFactLabelClass}>
              {t("customerFiles.assignedTo")}
            </dt>
            <dd className={opsFactValueClass}>
              {file.assignedTo === null
                ? t("customerFiles.unassigned")
                : file.assignedTo === staffIdentityId
                  ? t("customerFiles.assignedToYou")
                  : `${t("customerFiles.assignedToAnother")} · ${file.assignedTo}`}
            </dd>
          </div>
        </dl>
        <div className={opsProfileClass}>
          <h3>{t("customerFiles.profile")}</h3>
          {Object.entries(file.profile).length ? (
            <dl className={opsFactsClass}>
              {Object.entries(file.profile).map(([key, value]) => (
                <div className={opsFactClass} key={key}>
                  <dt className={opsFactLabelClass}>
                    {catalog?.formFields.find((field) => field.code === key)
                      ?.label[i18n.language.startsWith("fr") ? "fr" : "en"] ??
                      key}
                  </dt>
                  <dd className={opsFactValueClass}>
                    {Array.isArray(value) ? value.join(", ") : String(value)}
                  </dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="m-0">{t("customerFiles.profileEmpty")}</p>
          )}
        </div>
      </section>

      <section className={opsPanelClass}>
        <h2>{t("customerFiles.documents")}</h2>
        {!canReadDocuments ? (
          <p>{t("customerFiles.noDocumentPermission")}</p>
        ) : null}
        {file.documents.map((document) => {
          const requirement = catalog?.documentRequirements.find(
            (item) => item.code === document.requirementCode,
          );
          return (
            <article className={opsDocumentClass} key={document.id}>
              <h3 className="mb-2.5">
                {requirement
                  ? labelFor(requirement.label, i18n.language)
                  : document.requirementCode}
              </h3>
              {document.versions.map((version) => (
                <div
                  className={opsVersionClass}
                  key={`${document.id}-${version.version}`}
                >
                  <span className="wrap-anywhere">
                    {version.originalName} · v{version.version}
                  </span>
                  {canReadDocuments ? (
                    <button
                      className={buttonClass("secondary")}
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

      <section className={opsPanelClass}>
        <h2>{t("customerFiles.internalNotes")}</h2>
        {file.comments.map((comment) => (
          <article className={opsNoteClass} key={comment.id}>
            <p className={opsNoteTextClass}>{comment.body}</p>
            <small className="text-fg-muted">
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
            <label className={fieldClass.root}>
              <span className={fieldClass.label}>
                {t("customerFiles.noteLabel")}
              </span>
              <textarea
                className={opsTextareaClass}
                maxLength={4000}
                value={note}
                onChange={(event) => setNote(event.currentTarget.value)}
              />
            </label>
            <button
              className={buttonClass("secondary")}
              disabled={pending || !note.trim()}
              type="submit"
            >
              {t("customerFiles.addNote")}
            </button>
          </form>
        ) : null}
      </section>

      {canComplement ? (
        <section className={opsPanelClass}>
          <h2>{t("customerFiles.requestComplement")}</h2>
          <fieldset className={opsChoicesClass}>
            <legend className={opsChoiceLegendClass}>
              {t("customerFiles.itemsToRequest")}
            </legend>
            {requestableFields.map((field: CustomerFormField) => (
              <label className={opsChoiceLabelClass} key={field.code}>
                <input
                  checked={selectedItems.includes(field.code)}
                  className={checkboxClass}
                  onChange={() => toggleComplement(field.code)}
                  type="checkbox"
                />
                {labelFor(field.label, i18n.language)}
              </label>
            ))}
            {requestableDocuments.map((document) => (
              <label className={opsChoiceLabelClass} key={document.code}>
                <input
                  checked={selectedItems.includes(`DOC:${document.code}`)}
                  className={checkboxClass}
                  onChange={() => toggleComplement(`DOC:${document.code}`)}
                  type="checkbox"
                />
                {labelFor(document.label, i18n.language)}
              </label>
            ))}
          </fieldset>
          <label className={fieldClass.root}>
            <span className={fieldClass.label}>
              {t("customerFiles.messageToCustomer")}
            </span>
            <textarea
              className={opsTextareaClass}
              maxLength={4000}
              value={complementMessage}
              onChange={(event) =>
                setComplementMessage(event.currentTarget.value)
              }
            />
          </label>
          <button
            className={buttonClass("secondary")}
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
        <section className={opsPanelClass}>
          <h2>{t("customerFiles.decision")}</h2>
          {canValidate ? (
            <button
              className={buttonClass("primary")}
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
            <div className={opsRejectClass}>
              <label className={fieldClass.root}>
                <span className={fieldClass.label}>
                  {t("customerFiles.rejectionReason")}
                </span>
                <select
                  className={fieldClass.input}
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
              <label className={fieldClass.root}>
                <span className={fieldClass.label}>
                  {t("customerFiles.rejectionDetail")}
                </span>
                <textarea
                  className={opsTextareaClass}
                  maxLength={2000}
                  value={rejectionDetail}
                  onChange={(event) =>
                    setRejectionDetail(event.currentTarget.value)
                  }
                />
              </label>
              <button
                className={buttonClass("danger")}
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
        <section className={opsPanelClass}>
          <h2>{t("customerFiles.lifecycle")}</h2>
          <label className={fieldClass.root}>
            <span className={fieldClass.label}>
              {t("customerFiles.lifecycleReason")}
            </span>
            <textarea
              className={opsTextareaClass}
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
                className={buttonClass(
                  action === "close" ? "danger" : "secondary",
                )}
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

      <section className={opsPanelClass}>
        <h2>{t("customerFiles.history")}</h2>
        <ol className={opsTimelineClass}>
          {file.timeline.map((event, index) => (
            <li
              className={opsTimelineItemClass}
              key={`${event.eventType}-${event.createdAt}-${index}`}
            >
              <strong>
                {t(`customerFiles.events.${event.eventType}`, {
                  defaultValue: event.eventType,
                })}
              </strong>
              <time className={opsTimeClass} dateTime={event.createdAt}>
                {new Intl.DateTimeFormat(i18n.language, {
                  dateStyle: "medium",
                  timeStyle: "short",
                }).format(new Date(event.createdAt))}
              </time>
              {event.message ? (
                <p className={opsTimelineTextClass}>{event.message}</p>
              ) : null}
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
