import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { CreateCatalogDraftRequest } from "@kgpay/contracts/transport";
import { PARTNER_CATALOG_TEMPLATES } from "@kgpay/contracts/transport";
import { Button, PageTitle } from "@kgpay/ui";
import { ErrorNotice } from "../../components/ui/ErrorNotice";
import { correlationId } from "../../services/correlationId";
import {
  hasPartnerPermission,
  partnerService,
} from "../../services/partnerService";
import { catalogErrorKey, formatDate } from "./catalogUtils";
import { EmptyState, QueryBoundary } from "./components/QueryBoundary";
import { catalogKeys, useDrafts, useVersions } from "./queries";

type Source = "empty" | "copy" | "template";

export function DraftsPage() {
  const { t, i18n } = useTranslation("catalog");
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const drafts = useDrafts();
  const versions = useVersions();
  const canManage =
    hasPartnerPermission("partner.partner.manage") &&
    hasPartnerPermission("partner.method.manage");
  const [source, setSource] = useState<Source>("empty");
  const [sourceVersion, setSourceVersion] = useState("");
  const [error, setError] = useState<{
    key: string;
    ref: string | null;
  } | null>(null);
  const published = versions.data?.pages.flatMap((page) => page.items) ?? [];
  const template = PARTNER_CATALOG_TEMPLATES[0];

  const create = useMutation({
    mutationFn: (request: CreateCatalogDraftRequest) =>
      partnerService.createDraft(request),
    onSuccess: async (draft) => {
      await queryClient.invalidateQueries({ queryKey: catalogKeys.drafts });
      void navigate(`/catalog/partners/drafts/${draft.id}`);
    },
    onError: (caught) =>
      setError({ key: catalogErrorKey(caught), ref: correlationId(caught) }),
  });

  function submit() {
    setError(null);
    if (source === "copy") {
      const chosen = Number(sourceVersion || published[0]?.catalogVersion);
      if (!Number.isSafeInteger(chosen)) return;
      create.mutate({ sourceVersion: chosen });
    } else if (source === "template") create.mutate({ template });
    else create.mutate({});
  }

  return (
    <section className="page catalog-page">
      <PageTitle title={t("drafts.title")} subtitle={t("drafts.subtitle")} />
      {error ? (
        <ErrorNotice message={t(error.key)} reference={error.ref} />
      ) : null}

      {canManage ? (
        <form
          className="card catalog-create"
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <fieldset>
            <legend>{t("drafts.createTitle")}</legend>
            <label className="catalog-radio">
              <input
                type="radio"
                name="source"
                checked={source === "empty"}
                onChange={() => setSource("empty")}
              />
              <span>{t("drafts.sourceEmpty")}</span>
            </label>
            <label className="catalog-radio">
              <input
                type="radio"
                name="source"
                checked={source === "copy"}
                disabled={published.length === 0}
                onChange={() => setSource("copy")}
              />
              <span>{t("drafts.sourceCopy")}</span>
            </label>
            {source === "copy" ? (
              <div className="field">
                <label className="field__label" htmlFor="draft-source-version">
                  {t("drafts.sourceVersion")}
                </label>
                <select
                  id="draft-source-version"
                  className="field__input"
                  value={
                    sourceVersion || String(published[0]?.catalogVersion ?? "")
                  }
                  onChange={(event) => setSourceVersion(event.target.value)}
                >
                  {published.map((item) => (
                    <option
                      key={item.catalogVersion}
                      value={item.catalogVersion}
                    >
                      {t("versions.label", { version: item.catalogVersion })}
                      {item.isActive ? ` (${t("versions.active")})` : ""}
                    </option>
                  ))}
                </select>
                <p className="field__hint">{t("drafts.copyHint")}</p>
              </div>
            ) : null}
            <label className="catalog-radio">
              <input
                type="radio"
                name="source"
                checked={source === "template"}
                onChange={() => setSource("template")}
              />
              <span>{t("drafts.sourceTemplate")}</span>
            </label>
          </fieldset>
          <Button variant="primary" type="submit" loading={create.isPending}>
            {t("drafts.create")}
          </Button>
        </form>
      ) : null}

      <QueryBoundary query={drafts}>
        {drafts.data && drafts.data.length === 0 ? (
          <EmptyState message={t("drafts.empty")} />
        ) : (
          <ul className="catalog-list">
            {drafts.data?.map((draft) => (
              <li className="catalog-item" key={draft.id}>
                <div className="catalog-item__main">
                  <strong>
                    {draft.sourceVersion !== null
                      ? t("drafts.fromVersion", {
                          version: draft.sourceVersion,
                        })
                      : t("drafts.fromScratch")}
                  </strong>
                  <span>
                    {t("drafts.updatedAt", {
                      date: formatDate(draft.updatedAt, i18n.language),
                      revision: draft.revision,
                    })}
                  </span>
                </div>
                <Link
                  className="btn btn--secondary"
                  to={`/catalog/partners/drafts/${draft.id}`}
                >
                  {t("drafts.open")}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </QueryBoundary>
    </section>
  );
}
