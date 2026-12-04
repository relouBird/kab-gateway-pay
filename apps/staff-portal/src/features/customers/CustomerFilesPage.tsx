import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import type { StaffCustomerFileSummary } from "@kgpay/contracts/transport";
import { PageTitle } from "@kgpay/ui";
import { buttonClass, fieldClass } from "@kgpay/ui/styles/recipes";
import { ErrorNotice } from "../../components/ui/ErrorNotice";
import { LoadingState } from "../../components/ui/LoadingState";
import { i18nLanguage } from "../../i18n/language";
import { correlationId } from "../../services/correlationId";
import {
  customerService,
  hasCustomerPermission,
} from "../../services/customerService";
import {
  FILE_STATUSES,
  errorText,
  opsCardClass,
  opsFiltersClass,
  opsPageClass,
  opsSecondaryClass,
  opsTableClass,
  opsTableCellClass,
  opsTableFirstCellClass,
  opsTableFirstCellContentClass,
  opsTableHeadClass,
  opsTableWrapClass,
  opsTabLinkClass,
  opsTabsClass,
  monoCodeClass,
  statusBadgeClass,
  statusTone,
} from "./customerFileUtils";

export function CustomerFilesPage() {
  const { t } = useTranslation();
  const [filters, setFilters] = useState({
    status: "",
    search: "",
    assignedTo: "",
  });
  const [query, setQuery] = useState(filters);
  const [items, setItems] = useState<StaffCustomerFileSummary[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reference, setReference] = useState<string | null>(null);
  const canRead = hasCustomerPermission("customer.file.read");

  const load = useCallback(
    async (cursor?: string) => {
      setLoading(true);
      setError(null);
      try {
        const response = await customerService.listFiles({
          status: query.status || undefined,
          search: query.search.trim() || undefined,
          assignedTo: query.assignedTo.trim() || undefined,
          cursor,
          limit: 25,
        });
        setItems((current) =>
          cursor ? [...current, ...response.items] : response.items,
        );
        setNextCursor(response.nextCursor);
      } catch (caught) {
        setError(errorText(caught, t));
        setReference(correlationId(caught));
      } finally {
        setLoading(false);
      }
    },
    [query, t],
  );

  useEffect(() => {
    if (canRead) void load();
  }, [canRead, load]);

  function submitFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setItems([]);
    setNextCursor(null);
    setQuery({ ...filters });
  }

  if (!canRead) {
    return (
      <section className={opsPageClass}>
        <PageTitle title={t("customerFiles.title")} />
        <ErrorNotice message={t("customerFiles.errors.forbidden")} />
      </section>
    );
  }

  return (
    <section className={opsPageClass}>
      <PageTitle
        title={t("customerFiles.title")}
        subtitle={t("customerFiles.subtitle")}
      />
      <div className={opsTabsClass}>
        <Link
          aria-current="page"
          className={opsTabLinkClass}
          to="/customers/files"
        >
          {t("customerFiles.queue")}
        </Link>
        {hasCustomerPermission("customer.catalog.read") ? (
          <Link className={opsTabLinkClass} to="/customers/catalogs">
            {t("customerFiles.catalogs")}
          </Link>
        ) : null}
      </div>
      <form className={opsFiltersClass} onSubmit={submitFilters}>
        <label className={fieldClass.root}>
          <span className={fieldClass.label}>
            {t("customerFiles.statusLabel")}
          </span>
          <select
            className={fieldClass.input}
            value={filters.status}
            onChange={(event) => {
              const status = event.currentTarget.value;
              setFilters((current) => ({ ...current, status }));
            }}
          >
            <option value="">{t("customerFiles.allStatuses")}</option>
            {FILE_STATUSES.map((item) => (
              <option key={item} value={item}>
                {t(`customerFiles.status.${item}`)}
              </option>
            ))}
          </select>
        </label>
        <label className={fieldClass.root}>
          <span className={fieldClass.label}>{t("customerFiles.search")}</span>
          <input
            className={fieldClass.input}
            maxLength={254}
            value={filters.search}
            onChange={(event) => {
              const search = event.currentTarget.value;
              setFilters((current) => ({ ...current, search }));
            }}
          />
        </label>
        <label className={fieldClass.root}>
          <span className={fieldClass.label}>
            {t("customerFiles.assignedTo")}
          </span>
          <input
            className={fieldClass.input}
            value={filters.assignedTo}
            onChange={(event) => {
              const assignedTo = event.currentTarget.value;
              setFilters((current) => ({ ...current, assignedTo }));
            }}
          />
        </label>
        <button
          className={buttonClass("primary")}
          disabled={loading}
          type="submit"
        >
          {t("customerFiles.filter")}
        </button>
      </form>
      {error ? <ErrorNotice message={error} reference={reference} /> : null}
      {loading && !items.length ? <LoadingState /> : null}
      {!loading && !error && !items.length ? (
        <div className={opsCardClass}>
          <p>{t("customerFiles.empty")}</p>
        </div>
      ) : null}
      {items.length ? (
        <div className={opsTableWrapClass}>
          <table className={opsTableClass}>
            <thead>
              <tr>
                <th className={opsTableHeadClass} scope="col">
                  {t("customerFiles.customer")}
                </th>
                <th className={opsTableHeadClass} scope="col">
                  {t("customerFiles.statusLabel")}
                </th>
                <th className={opsTableHeadClass} scope="col">
                  {t("customerFiles.assignedTo")}
                </th>
                <th className={opsTableHeadClass} scope="col">
                  {t("customerFiles.createdAt")}
                </th>
                <th className={opsTableHeadClass} scope="col">
                  <span className="sr-only">{t("customerFiles.actions")}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td
                    className={`${opsTableCellClass} ${opsTableFirstCellClass}`}
                  >
                    <strong className={opsTableFirstCellContentClass}>
                      {item.customer.contact.email}
                    </strong>
                    <span
                      className={`${opsTableFirstCellContentClass} ${opsSecondaryClass}`}
                    >
                      {item.customer.contact.phone ?? "—"}
                    </span>
                    <code
                      className={`${opsTableFirstCellContentClass} ${monoCodeClass}`}
                    >
                      {item.customer.customerId}
                    </code>
                  </td>
                  <td className={opsTableCellClass}>
                    <span className={statusBadgeClass(statusTone(item.status))}>
                      {t(`customerFiles.status.${item.status}`)}
                    </span>
                  </td>
                  <td className={opsTableCellClass}>
                    {item.assignedTo
                      ? t("customerFiles.assigned")
                      : t("customerFiles.unassigned")}
                  </td>
                  <td className={opsTableCellClass}>
                    {new Intl.DateTimeFormat(i18nLanguage(), {
                      dateStyle: "medium",
                    }).format(new Date(item.createdAt))}
                  </td>
                  <td className={opsTableCellClass}>
                    <Link
                      className={`${buttonClass("secondary")} no-underline`}
                      to={`/customers/files/${encodeURIComponent(item.id)}`}
                    >
                      {t("customerFiles.open")}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {nextCursor ? (
            <button
              className={buttonClass("secondary")}
              disabled={loading}
              onClick={() => void load(nextCursor)}
              type="button"
            >
              {loading ? t("loading") : t("customerFiles.next")}
            </button>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
