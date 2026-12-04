import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate, useParams } from "react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button, PageTitle, StatusBadge } from "@kgpay/ui";
import { buttonClass } from "@kgpay/ui/styles/recipes";
import { ErrorNotice } from "../../components/ui/ErrorNotice";
import { correlationId } from "../../services/correlationId";
import {
  hasPartnerPermission,
  partnerService,
} from "../../services/partnerService";
import {
  catalogErrorKey,
  formatDate,
  itemClass,
  itemMainClass,
  listClass,
  pageClass,
  rowsFromPartners,
  summaryClass,
} from "./catalogUtils";
import { CatalogBrowser } from "./components/CatalogBrowser";
import { EmptyState, QueryBoundary } from "./components/QueryBoundary";
import { catalogKeys, useVersion, useVersions } from "./queries";

export function VersionsPage() {
  const { t, i18n } = useTranslation("catalog");
  const versions = useVersions();
  const items = versions.data?.pages.flatMap((page) => page.items) ?? [];
  return (
    <section className={pageClass}>
      <PageTitle
        title={t("versions.title")}
        subtitle={t("versions.subtitle")}
      />
      <QueryBoundary query={versions}>
        {items.length === 0 ? (
          <EmptyState message={t("versions.empty")} />
        ) : (
          <ul className={listClass}>
            {items.map((item) => (
              <li className={itemClass} key={item.catalogVersion}>
                <div className={itemMainClass}>
                  <strong>
                    {t("versions.label", { version: item.catalogVersion })}
                  </strong>
                  <span>
                    {t("versions.publishedAt", {
                      date: formatDate(item.publishedAt, i18n.language),
                    })}
                    {item.sourceVersion !== null
                      ? ` · ${t("versions.source", { version: item.sourceVersion })}`
                      : ""}
                  </span>
                </div>
                {item.isActive ? (
                  <StatusBadge tone="confirmed" label={t("versions.active")} />
                ) : (
                  <StatusBadge tone="unknown" label={t("versions.archived")} />
                )}
                <Link
                  className={buttonClass("secondary")}
                  to={`/catalog/partners/versions/${item.catalogVersion}`}
                >
                  {t("versions.open")}
                </Link>
              </li>
            ))}
          </ul>
        )}
        {versions.hasNextPage ? (
          <Button
            loading={versions.isFetchingNextPage}
            onClick={() => void versions.fetchNextPage()}
          >
            {t("actions.loadMore")}
          </Button>
        ) : null}
      </QueryBoundary>
    </section>
  );
}

export function VersionDetailPage() {
  const { t, i18n } = useTranslation("catalog");
  const params = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const number = Number(params.version);
  const valid = Number.isSafeInteger(number) && number > 0;
  const version = useVersion(valid ? number : null);
  const canManage =
    hasPartnerPermission("partner.partner.manage") &&
    hasPartnerPermission("partner.method.manage");
  const [error, setError] = useState<{
    key: string;
    ref: string | null;
  } | null>(null);

  const copy = useMutation({
    mutationFn: () => partnerService.createDraft({ sourceVersion: number }),
    onSuccess: async (draft) => {
      await queryClient.invalidateQueries({ queryKey: catalogKeys.drafts });
      void navigate(`/catalog/partners/drafts/${draft.id}`);
    },
    onError: (caught) =>
      setError({ key: catalogErrorKey(caught), ref: correlationId(caught) }),
  });

  const data = version.data;
  if (!valid) {
    return (
      <section className={pageClass}>
        <ErrorNotice message={t("errors.notFound")} />
        <Link to="/catalog/partners/versions">{t("versions.back")}</Link>
      </section>
    );
  }
  return (
    <section className={pageClass}>
      <PageTitle
        title={t("versions.detailTitle", { version: number })}
        subtitle={t("versions.readOnly")}
      />
      <p>
        <Link to="/catalog/partners/versions">{t("versions.back")}</Link>
      </p>
      {error ? (
        <ErrorNotice message={t(error.key)} reference={error.ref} />
      ) : null}
      <QueryBoundary query={version}>
        {data ? (
          <>
            <p className={summaryClass}>
              {t("versions.publishedAt", {
                date: formatDate(data.publishedAt ?? null, i18n.language),
              })}{" "}
              {data.isActive ? (
                <StatusBadge tone="confirmed" label={t("versions.active")} />
              ) : null}
            </p>
            {canManage ? (
              <Button
                variant="primary"
                loading={copy.isPending}
                onClick={() => {
                  setError(null);
                  copy.mutate();
                }}
              >
                {t("versions.copyToDraft")}
              </Button>
            ) : null}
            <CatalogBrowser
              rows={rowsFromPartners(data.partners)}
              matrixRows={rowsFromPartners(data.partners)}
              partners={data.partners}
            />
          </>
        ) : null}
      </QueryBoundary>
    </section>
  );
}
