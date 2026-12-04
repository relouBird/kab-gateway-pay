import { useId, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type {
  CatalogCapabilityView,
  CatalogMethodView,
  CatalogPartnerView,
  CurrencyCode,
  PaymentMethodType,
} from "@kgpay/contracts/transport";
import { METHOD_CAPABILITIES } from "@kgpay/contracts/transport";
import { formatMoney } from "@kgpay/common";
import { Button, StatusBadge } from "@kgpay/ui";
import { cardClass, fieldClass } from "@kgpay/ui/styles/recipes";
import { partnerMediaUrl } from "../../../services/partnerService";
import {
  CATEGORY_ORDER,
  EMPTY_FILTERS,
  distinct,
  filterRows,
  formatDate,
  pickName,
  statusTone,
  tabClass,
  tabsClass,
  type CatalogFilters,
  type CatalogRow,
} from "../catalogUtils";
import { EmptyState } from "./QueryBoundary";

export interface SuspendTarget {
  kind: "partner" | "method";
  code: string;
  name: string;
}

interface CatalogBrowserProps {
  rows: CatalogRow[];
  matrixRows: CatalogRow[];
  partners: CatalogPartnerView[];
  /** Fournie seulement si l'utilisateur semble autorisé ; le backend reste l'autorité. */
  onSuspend?: ((target: SuspendTarget) => void) | undefined;
}

type View = "list" | "matrix";

export function CatalogBrowser({
  rows,
  matrixRows,
  partners,
  onSuspend,
}: CatalogBrowserProps) {
  const { t, i18n } = useTranslation("catalog");
  const baseId = useId();
  const [view, setView] = useState<View>("list");
  const [filters, setFilters] = useState<CatalogFilters>(EMPTY_FILTERS);
  const [selected, setSelected] = useState<string | null>(null);

  const visible = useMemo(() => filterRows(rows, filters), [rows, filters]);
  const visibleMatrix = useMemo(
    () => filterRows(matrixRows, filters),
    [matrixRows, filters],
  );
  const countries = useMemo(
    () => distinct(rows.flatMap((row) => row.method.countryCodes)),
    [rows],
  );
  const currencies = useMemo(
    () =>
      distinct<CurrencyCode>(rows.flatMap((row) => row.method.currencyCodes)),
    [rows],
  );
  const statuses = useMemo(
    () => distinct(rows.map((row) => row.method.status)),
    [rows],
  );
  const selectedRow = rows.find((row) => row.method.code === selected) ?? null;
  const selectedPartner = selectedRow
    ? partners.find((partner) => partner.code === selectedRow.partnerCode)
    : undefined;

  function update<K extends keyof CatalogFilters>(
    key: K,
    value: CatalogFilters[K],
  ) {
    setFilters((current) => ({ ...current, [key]: value }));
  }

  const hasFilters = Object.values(filters).some(Boolean);

  return (
    <div>
      <form
        className="grid grid-cols-[repeat(auto-fit,minmax(160px,1fr))] items-end gap-4"
        role="search"
        aria-label={t("filters.label")}
        onSubmit={(event) => event.preventDefault()}
      >
        <div className={fieldClass.root}>
          <label className={fieldClass.label} htmlFor={`${baseId}-search`}>
            {t("filters.search")}
          </label>
          <input
            id={`${baseId}-search`}
            className={`${fieldClass.input} forced-colors:border-[CanvasText]`}
            type="search"
            value={filters.search}
            onChange={(event) => update("search", event.target.value)}
          />
        </div>
        <FilterSelect
          id={`${baseId}-category`}
          label={t("filters.category")}
          value={filters.category}
          allLabel={t("filters.all")}
          options={CATEGORY_ORDER.map((type) => ({
            value: type,
            label: t(`category.${type}`),
          }))}
          onChange={(value) =>
            update("category", value as PaymentMethodType | "")
          }
        />
        <FilterSelect
          id={`${baseId}-status`}
          label={t("filters.status")}
          value={filters.status}
          allLabel={t("filters.all")}
          options={statuses.map((status) => ({
            value: status,
            label: t(`methodStatus.${status}`),
          }))}
          onChange={(value) => update("status", value)}
        />
        <FilterSelect
          id={`${baseId}-country`}
          label={t("filters.country")}
          value={filters.country}
          allLabel={t("filters.all")}
          options={countries.map((code) => ({ value: code, label: code }))}
          onChange={(value) => update("country", value)}
        />
        <FilterSelect
          id={`${baseId}-currency`}
          label={t("filters.currency")}
          value={filters.currency}
          allLabel={t("filters.all")}
          options={currencies.map((code) => ({ value: code, label: code }))}
          onChange={(value) => update("currency", value as CurrencyCode | "")}
        />
        <Button
          disabled={!hasFilters}
          onClick={() => setFilters(EMPTY_FILTERS)}
        >
          {t("filters.reset")}
        </Button>
      </form>

      <div role="tablist" aria-label={t("browser.views")} className={tabsClass}>
        {(["list", "matrix"] as const).map((item) => (
          <button
            key={item}
            id={`${baseId}-tab-${item}`}
            type="button"
            role="tab"
            aria-selected={view === item}
            aria-controls={`${baseId}-panel-${item}`}
            tabIndex={view === item ? 0 : -1}
            className={tabClass}
            onClick={() => setView(item)}
            onKeyDown={(event) => {
              if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
                event.preventDefault();
                setView(item === "list" ? "matrix" : "list");
                document
                  .getElementById(
                    `${baseId}-tab-${item === "list" ? "matrix" : "list"}`,
                  )
                  ?.focus();
              }
            }}
          >
            {t(`browser.${item}`)}
          </button>
        ))}
      </div>

      <p className="m-0 text-fg-muted" role="status">
        {t("browser.count", {
          count: view === "list" ? visible.length : visibleMatrix.length,
        })}
      </p>

      {view === "list" ? (
        <div
          id={`${baseId}-panel-list`}
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-list`}
        >
          {visible.length === 0 ? (
            <EmptyState
              message={t(rows.length ? "browser.noMatch" : "browser.empty")}
            />
          ) : (
            CATEGORY_ORDER.map((category) => {
              const group = visible.filter(
                (row) => row.method.type === category,
              );
              if (!group.length) return null;
              return (
                <section
                  key={category}
                  className="grid gap-1"
                  aria-labelledby={`${baseId}-cat-${category}`}
                >
                  <h2 id={`${baseId}-cat-${category}`}>
                    {t(`category.${category}`)} <small>({group.length})</small>
                  </h2>
                  {category === "QR_CODE" ? (
                    <p className="m-0 text-fg-muted">{t("category.qrNote")}</p>
                  ) : null}
                  <ul className="m-0 grid list-none gap-1 p-0">
                    {group.map((row) => (
                      <MethodItem
                        key={row.method.code}
                        row={row}
                        language={i18n.language}
                        selected={selected === row.method.code}
                        onSelect={() =>
                          setSelected(
                            selected === row.method.code
                              ? null
                              : row.method.code,
                          )
                        }
                      />
                    ))}
                  </ul>
                </section>
              );
            })
          )}
        </div>
      ) : (
        <div
          id={`${baseId}-panel-matrix`}
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-matrix`}
        >
          {visibleMatrix.length === 0 ? (
            <EmptyState
              message={t(
                matrixRows.length ? "browser.noMatch" : "browser.empty",
              )}
            />
          ) : (
            <CapabilityMatrix rows={visibleMatrix} language={i18n.language} />
          )}
        </div>
      )}

      {selectedRow ? (
        <MethodSheet
          row={selectedRow}
          partner={selectedPartner}
          language={i18n.language}
          onClose={() => setSelected(null)}
          onSuspend={onSuspend}
        />
      ) : null}
    </div>
  );
}

function FilterSelect({
  id,
  label,
  value,
  allLabel,
  options,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  allLabel: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <div className={fieldClass.root}>
      <label className={fieldClass.label} htmlFor={id}>
        {label}
      </label>
      <select
        id={id}
        className={`${fieldClass.input} forced-colors:border-[CanvasText]`}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">{allLabel}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function MethodItem({
  row,
  language,
  selected,
  onSelect,
}: {
  row: CatalogRow;
  language: string;
  selected: boolean;
  onSelect: () => void;
}) {
  const { t } = useTranslation("catalog");
  const image = partnerMediaUrl(row.method.imageUrl);
  return (
    <li className="flex flex-wrap items-center gap-4 rounded-md border border-line bg-surface p-4">
      {image ? (
        <img
          className="size-12 rounded-md bg-page object-contain"
          src={image}
          alt=""
          loading="lazy"
        />
      ) : (
        <span
          className="inline-block size-12 rounded-md border border-dashed border-line-strong bg-page object-contain"
          aria-hidden="true"
        />
      )}
      <div className="grid min-w-0 flex-[1_1_220px] gap-1 [overflow-wrap:anywhere]">
        <strong>{pickName(row.method, language)}</strong>
        <span>
          {pickName(
            { nameFr: row.partnerNameFr, nameEn: row.partnerNameEn },
            language,
          )}{" "}
          · <code>{row.method.code}</code>
        </span>
        <span className="flex flex-wrap items-center gap-2 text-fg-muted">
          {row.method.countryCodes.join(", ")} ·{" "}
          {row.method.currencyCodes.join(", ")}
        </span>
      </div>
      <StatusBadge
        tone={statusTone(row.method.status)}
        label={t(`methodStatus.${row.method.status}`)}
      />
      <Button aria-expanded={selected} onClick={onSelect}>
        {selected ? t("browser.hideSheet") : t("browser.showSheet")}
      </Button>
    </li>
  );
}

const matrixCell = "px-3 py-2 text-left whitespace-nowrap";
const matrixHeadCell = `${matrixCell} sticky top-0 bg-surface`;
const factLabel = "text-sm text-fg-muted";
const factValue = "m-0 [overflow-wrap:anywhere]";

function capabilityLabel(
  capability: CatalogCapabilityView | undefined,
  t: (key: string) => string,
): string {
  if (!capability) return t("matrix.undeclared");
  if (!capability.supported) return t("matrix.no");
  return capability.supportsPartial ? t("matrix.partial") : t("matrix.yes");
}

function CapabilityMatrix({
  rows,
  language,
}: {
  rows: CatalogRow[];
  language: string;
}) {
  const { t } = useTranslation("catalog");
  return (
    <div
      className="max-w-full overflow-auto rounded-lg border border-line bg-surface max-[720px]:-mx-1"
      role="region"
      aria-label={t("matrix.region")}
      tabIndex={0}
    >
      <table>
        <caption>{t("matrix.caption")}</caption>
        <thead>
          <tr>
            <th scope="col" className={matrixHeadCell}>
              {t("matrix.method")}
            </th>
            {METHOD_CAPABILITIES.map((code) => (
              <th key={code} scope="col" className={matrixHeadCell}>
                {t(`capability.${code}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.method.code}>
              <th scope="row" className={matrixCell}>
                {pickName(row.method, language)}
                <small>
                  {pickName(
                    { nameFr: row.partnerNameFr, nameEn: row.partnerNameEn },
                    language,
                  )}{" "}
                  · {t(`category.${row.method.type}`)}
                </small>
              </th>
              {METHOD_CAPABILITIES.map((code) => {
                const capability = row.method.capabilities.find(
                  (item) => item.code === code,
                );
                return (
                  <td
                    key={code}
                    className={matrixCell}
                    data-state={capability?.supported ? "yes" : "no"}
                  >
                    {capabilityLabel(capability, t)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function MethodSheet({
  row,
  partner,
  language,
  onClose,
  onSuspend,
}: {
  row: CatalogRow;
  partner: CatalogPartnerView | undefined;
  language: string;
  onClose: () => void;
  onSuspend?: ((target: SuspendTarget) => void) | undefined;
}) {
  const { t } = useTranslation("catalog");
  const method: CatalogMethodView = row.method;
  const methodName = pickName(method, language);
  const partnerName = pickName(
    { nameFr: row.partnerNameFr, nameEn: row.partnerNameEn },
    language,
  );
  return (
    <section
      className={`${cardClass} forced-colors:border-[CanvasText] grid gap-4`}
      aria-labelledby="catalog-sheet-title"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="catalog-sheet-title">{methodName}</h2>
        <Button onClick={onClose}>{t("browser.hideSheet")}</Button>
      </div>
      <dl className="m-0 grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-x-4 gap-y-2">
        <dt className={factLabel}>{t("sheet.code")}</dt>
        <dd className={factValue}>
          <code>{method.code}</code>
        </dd>
        <dt className={factLabel}>{t("sheet.partner")}</dt>
        <dd className={factValue}>
          {partnerName} (<code>{row.partnerCode}</code>) ·{" "}
          {t(`partnerStatus.${row.partnerStatus}`)}
          {partner ? ` · ${partner.countryCode}` : ""}
        </dd>
        <dt className={factLabel}>{t("sheet.category")}</dt>
        <dd className={factValue}>{t(`category.${method.type}`)}</dd>
        <dt className={factLabel}>{t("sheet.countries")}</dt>
        <dd className={factValue}>{method.countryCodes.join(", ")}</dd>
        <dt className={factLabel}>{t("sheet.currencies")}</dt>
        <dd className={factValue}>{method.currencyCodes.join(", ")}</dd>
        <dt className={factLabel}>{t("sheet.channels")}</dt>
        <dd className={factValue}>{method.channels.join(", ")}</dd>
        <dt className={factLabel}>{t("sheet.environments")}</dt>
        <dd className={factValue}>{method.environments.join(", ")}</dd>
        <dt className={factLabel}>{t("sheet.profiles")}</dt>
        <dd className={factValue}>{method.customerProfiles.join(", ")}</dd>
      </dl>
      <h3>{t("sheet.capabilities")}</h3>
      {method.capabilities.length === 0 ? (
        <EmptyState message={t("sheet.noCapabilities")} />
      ) : (
        <ul className="m-0 grid gap-2 pl-5">
          {method.capabilities.map((capability) => (
            <li key={capability.code}>
              <strong>{t(`capability.${capability.code}`)}</strong> —{" "}
              {capabilityLabel(capability, t)}
              {capability.limits.length ? (
                <ul>
                  {capability.limits.map((limit) => (
                    <li key={`${limit.currencyCode}-${limit.validFrom}`}>
                      {formatMoney(
                        {
                          amountMinor: limit.minimumAmountMinor,
                          currencyCode: limit.currencyCode,
                        },
                        language,
                      )}{" "}
                      →{" "}
                      {formatMoney(
                        {
                          amountMinor: limit.maximumAmountMinor,
                          currencyCode: limit.currencyCode,
                        },
                        language,
                      )}{" "}
                      <small>
                        ({formatDate(limit.validFrom, language)}
                        {limit.validTo
                          ? ` – ${formatDate(limit.validTo, language)}`
                          : ""}
                        )
                      </small>
                    </li>
                  ))}
                </ul>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      {onSuspend ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          {method.status === "ACTIVE" ? (
            <Button
              variant="danger"
              onClick={() =>
                onSuspend({
                  kind: "method",
                  code: method.code,
                  name: methodName,
                })
              }
            >
              {t("suspend.method")}
            </Button>
          ) : null}
          {row.partnerStatus === "ACTIF" ? (
            <Button
              variant="danger"
              onClick={() =>
                onSuspend({
                  kind: "partner",
                  code: row.partnerCode,
                  name: partnerName,
                })
              }
            >
              {t("suspend.partner")}
            </Button>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
