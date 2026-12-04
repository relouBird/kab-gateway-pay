import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  CATALOG_PUBLICATION_ACTION,
  publicationRequestSchema,
} from "@kgpay/contracts/transport";
import type { CatalogDraftDetail } from "@kgpay/contracts/transport";
import {
  actionsClass,
  fieldClass,
  noticeClass,
  stackClass,
} from "@kgpay/ui/styles/recipes";
import { Button, PageTitle, ToastNotice } from "@kgpay/ui";
import { ErrorNotice } from "../../components/ui/ErrorNotice";
import { correlationId } from "../../services/correlationId";
import {
  hasPartnerPermission,
  partnerService,
} from "../../services/partnerService";
import {
  activeMethodCodes,
  emptyPartner,
  toForm,
  toInput,
  validateInput,
} from "./draftModel";
import type { DraftForm } from "./draftModel";
import {
  catalogErrorKey,
  httpStatus,
  pageClass,
  tabClass,
  tabsClass,
} from "./catalogUtils";
import {
  Section,
  SelectInput,
  TextArea,
  TextInput,
  CheckboxInput,
  inlineClass,
} from "./components/EditorFields";
import { TypedConfirmDialog } from "./components/CatalogDialogs";
import { PartnerEditor } from "./components/PartnerEditor";
import { QueryBoundary } from "./components/QueryBoundary";
import { catalogKeys, useDraft, useMedia } from "./queries";
import { useStepUp } from "./useStepUp";

type Tab = "scope" | "partners";

export function DraftEditorPage() {
  const { t } = useTranslation("catalog");
  const { id = "" } = useParams();
  const draft = useDraft(id);
  const [reload, setReload] = useState(0);
  return (
    <section className={pageClass}>
      <PageTitle title={t("editor.title")} subtitle={t("editor.subtitle")} />
      <p>
        <Link to="/catalog/partners/drafts">{t("editor.back")}</Link>
      </p>
      <QueryBoundary query={draft}>
        {draft.data ? (
          <Editor
            key={`${draft.data.id}-${reload}`}
            draft={draft.data}
            onReload={async () => {
              await draft.refetch();
              setReload((value) => value + 1);
            }}
          />
        ) : null}
      </QueryBoundary>
    </section>
  );
}

function Editor({
  draft,
  onReload,
}: {
  draft: CatalogDraftDetail;
  onReload: () => Promise<void>;
}) {
  const { t } = useTranslation("catalog");
  const queryClient = useQueryClient();
  const canEdit =
    hasPartnerPermission("partner.partner.manage") &&
    hasPartnerPermission("partner.method.manage");
  const canRequest = hasPartnerPermission(
    "partner.catalog.request-publication",
  );
  const media = useMedia(hasPartnerPermission("partner.catalog.read"));
  const [form, setForm] = useState<DraftForm>(() => toForm(draft));
  const [revision, setRevision] = useState(draft.revision);
  const [dirty, setDirty] = useState(false);
  const [tab, setTab] = useState<Tab>("scope");
  const [selected, setSelected] = useState(0);
  const [invalid, setInvalid] = useState<string[]>([]);
  const [conflict, setConflict] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<{
    key: string;
    ref: string | null;
  } | null>(null);
  const [attestation, setAttestation] = useState<Record<string, string>>({});
  const [attestationError, setAttestationError] = useState(false);
  const [deactivate, setDeactivate] = useState<{
    code: string;
    apply: () => void;
  } | null>(null);

  function edit(next: DraftForm) {
    setForm(next);
    setDirty(true);
    setNotice(null);
  }

  function fail(caught: unknown) {
    if (httpStatus(caught) === 409) setConflict(true);
    else setError({ key: catalogErrorKey(caught), ref: correlationId(caught) });
  }

  const save = useMutation({
    mutationFn: async () => {
      const converted = toInput(form, revision);
      if (!converted.ok) {
        setInvalid(converted.paths);
        return null;
      }
      const paths = await validateInput(converted.input);
      setInvalid(paths);
      if (paths.length > 0) return null;
      return partnerService.saveDraft(draft.id, converted.input);
    },
    onSuccess: async (saved) => {
      if (!saved) return;
      setRevision(saved.revision);
      setDirty(false);
      setNotice(t("editor.saved"));
      await queryClient.invalidateQueries({ queryKey: catalogKeys.drafts });
    },
    onError: fail,
  });

  const stepUp = useStepUp(CATALOG_PUBLICATION_ACTION, fail);
  const activeCodes = activeMethodCodes(form);

  async function requestPublication() {
    setError(null);
    const notes = Object.fromEntries(
      activeCodes.map((code) => [code, (attestation[code] ?? "").trim()]),
    );
    try {
      await publicationRequestSchema.validateAt("qualificationAttestation", {
        revision,
        stepUpProof: "x",
        qualificationAttestation: notes,
      });
    } catch {
      setAttestationError(true);
      return;
    }
    setAttestationError(false);
    await stepUp.start(async (proof) => {
      await partnerService.requestPublication(draft.id, {
        revision,
        stepUpProof: proof,
        qualificationAttestation: notes,
      });
      setNotice(t("editor.requested"));
      await queryClient.invalidateQueries({ queryKey: catalogKeys.requests });
    });
  }

  const partner = form.partners[selected];

  return (
    <>
      {conflict ? (
        <div className={noticeClass("warning")} role="alert">
          <p>{t("errors.conflict")}</p>
          <Button onClick={() => void onReload()}>{t("editor.reload")}</Button>
        </div>
      ) : null}
      {error ? (
        <ErrorNotice message={t(error.key)} reference={error.ref} />
      ) : null}
      {invalid.length > 0 ? (
        <div className={noticeClass("error")} role="alert">
          <p>{t("editor.invalid", { count: invalid.length })}</p>
          <ul>
            {invalid.slice(0, 10).map((path) => (
              <li key={path}>
                <code>{path}</code>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <ToastNotice message={notice} onDismiss={() => setNotice(null)} />

      <div
        className={tabsClass}
        role="tablist"
        aria-label={t("editor.sections")}
      >
        {(["scope", "partners"] as const).map((value) => (
          <button
            key={value}
            type="button"
            role="tab"
            id={`editor-tab-${value}`}
            aria-selected={tab === value}
            aria-controls={`editor-panel-${value}`}
            className={tabClass}
            onClick={() => setTab(value)}
          >
            {t(`editor.tab.${value}`)}
          </button>
        ))}
      </div>

      {tab === "scope" ? (
        <div
          role="tabpanel"
          id="editor-panel-scope"
          aria-labelledby="editor-tab-scope"
          className={stackClass.md}
        >
          <ScopeList
            title={t("editor.countries")}
            items={form.countries}
            maxLength={2}
            onChange={(countries) => edit({ ...form, countries })}
          />
          <ScopeList
            title={t("editor.currencies")}
            items={form.currencies}
            maxLength={3}
            onChange={(currencies) => edit({ ...form, currencies })}
          />
        </div>
      ) : (
        <div
          role="tabpanel"
          id="editor-panel-partners"
          aria-labelledby="editor-tab-partners"
          className={stackClass.md}
        >
          <div className={inlineClass}>
            {form.partners.length > 0 ? (
              <SelectInput
                label={t("editor.partner")}
                value={String(selected)}
                options={form.partners.map((item, index) => ({
                  value: String(index),
                  label: item.code || t("editor.newPartner"),
                }))}
                onChange={(value) => setSelected(Number(value))}
              />
            ) : (
              <p>{t("editor.noPartner")}</p>
            )}
            <Button
              variant="secondary"
              onClick={() => {
                edit({ ...form, partners: [...form.partners, emptyPartner()] });
                setSelected(form.partners.length);
              }}
            >
              {t("editor.addPartner")}
            </Button>
          </div>
          {partner ? (
            <PartnerEditor
              partner={partner}
              media={media.data ?? []}
              onConfirmDeactivate={(apply) =>
                setDeactivate({ code: partner.code, apply })
              }
              onChange={(next) =>
                edit({
                  ...form,
                  partners: form.partners.map((item, index) =>
                    index === selected ? next : item,
                  ),
                })
              }
              onRemove={() => {
                edit({
                  ...form,
                  partners: form.partners.filter(
                    (_, index) => index !== selected,
                  ),
                });
                setSelected(0);
              }}
            />
          ) : null}
        </div>
      )}

      {canEdit ? (
        <div
          className={`${actionsClass} sticky bottom-0 items-center bg-page py-2`}
        >
          <Button
            variant="primary"
            loading={save.isPending}
            disabled={!dirty}
            onClick={() => {
              setConflict(false);
              setError(null);
              save.mutate();
            }}
          >
            {t("editor.save")}
          </Button>
          {dirty ? <span>{t("editor.unsaved")}</span> : null}
        </div>
      ) : null}

      {canRequest ? (
        <Section title={t("editor.publish")}>
          <p>{t("editor.publishHint")}</p>
          {dirty ? (
            <p className={noticeClass("warning")}>{t("editor.saveFirst")}</p>
          ) : null}
          {activeCodes.length === 0 ? (
            <p>{t("editor.noActive")}</p>
          ) : (
            activeCodes.map((code) => (
              <TextArea
                key={code}
                label={t("editor.attestation", { code })}
                hint={t("editor.attestationHint")}
                value={attestation[code] ?? ""}
                maxLength={2000}
                onChange={(note) =>
                  setAttestation((previous) => ({ ...previous, [code]: note }))
                }
              />
            ))
          )}
          {attestationError ? (
            <p className={fieldClass.error} role="alert">
              {t("editor.attestationInvalid")}
            </p>
          ) : null}
          <Button
            variant="primary"
            loading={stepUp.busy}
            disabled={dirty || activeCodes.length === 0}
            onClick={() => void requestPublication()}
          >
            {t("editor.requestPublication")}
          </Button>
        </Section>
      ) : null}

      {deactivate ? (
        <TypedConfirmDialog
          title={t("editor.deactivateTitle")}
          description={t("editor.deactivateDescription")}
          expected={deactivate.code || "DESACTIVEE"}
          confirmLabel={t("editor.deactivateConfirm")}
          onCancel={() => setDeactivate(null)}
          onConfirm={() => {
            deactivate.apply();
            setDeactivate(null);
          }}
        />
      ) : null}
      {stepUp.dialog}
    </>
  );
}

function ScopeList({
  title,
  items,
  maxLength,
  onChange,
}: {
  title: string;
  items: { code: string; isOpen: boolean }[];
  maxLength: number;
  onChange: (items: { code: string; isOpen: boolean }[]) => void;
}) {
  const { t } = useTranslation("catalog");
  return (
    <Section
      title={title}
      actions={
        <Button
          variant="secondary"
          onClick={() => onChange([...items, { code: "", isOpen: true }])}
        >
          {t("editor.add")}
        </Button>
      }
    >
      {items.map((item, index) => (
        <div className={inlineClass} key={index}>
          <TextInput
            label={t("editor.code")}
            value={item.code}
            maxLength={maxLength}
            onChange={(code) =>
              onChange(
                items.map((entry, i) =>
                  i === index ? { ...entry, code: code.toUpperCase() } : entry,
                ),
              )
            }
          />
          <CheckboxInput
            label={t("editor.open")}
            checked={item.isOpen}
            onChange={(isOpen) =>
              onChange(
                items.map((entry, i) =>
                  i === index ? { ...entry, isOpen } : entry,
                ),
              )
            }
          />
          <Button
            variant="secondary"
            onClick={() => onChange(items.filter((_, i) => i !== index))}
          >
            {t("editor.remove")}
          </Button>
        </div>
      ))}
    </Section>
  );
}
