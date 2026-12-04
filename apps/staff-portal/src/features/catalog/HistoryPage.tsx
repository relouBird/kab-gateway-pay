import { useTranslation } from "react-i18next";
import { Button, PageTitle } from "@kgpay/ui";
import { formatDate, pageClass } from "./catalogUtils";
import { EmptyState, QueryBoundary } from "./components/QueryBoundary";
import { useHistory } from "./queries";

/** Journal d'audit : registre des actions, distinct du registre des versions publiées. */
export function HistoryPage() {
  const { t, i18n } = useTranslation("catalog");
  const history = useHistory();
  const items = history.data?.pages.flatMap((page) => page.items) ?? [];
  return (
    <section className={pageClass}>
      <PageTitle title={t("history.title")} subtitle={t("history.subtitle")} />
      <QueryBoundary query={history}>
        {items.length === 0 ? (
          <EmptyState message={t("history.empty")} />
        ) : (
          <div
            className="max-w-full overflow-auto rounded-lg border border-line bg-surface max-[720px]:-mx-1"
            role="region"
            aria-label={t("history.region")}
            tabIndex={0}
          >
            <table>
              <caption>{t("history.caption")}</caption>
              <thead>
                <tr>
                  <th scope="col">{t("history.date")}</th>
                  <th scope="col">{t("history.action")}</th>
                  <th scope="col">{t("history.entity")}</th>
                  <th scope="col">{t("history.reason")}</th>
                  <th scope="col">{t("history.actor")}</th>
                </tr>
              </thead>
              <tbody>
                {items.map((entry) => (
                  <tr key={entry.id}>
                    <td>{formatDate(entry.createdAt, i18n.language)}</td>
                    <td>
                      {t(`history.actions.${entry.action}`, {
                        defaultValue: entry.action,
                      })}
                    </td>
                    <td>
                      {entry.entityType}
                      {entry.entityCode ? (
                        <code> {entry.entityCode}</code>
                      ) : null}
                    </td>
                    <td>{entry.reason ?? "—"}</td>
                    <td>
                      <code>{entry.actorId ?? "—"}</code>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {history.hasNextPage ? (
          <Button
            loading={history.isFetchingNextPage}
            onClick={() => void history.fetchNextPage()}
          >
            {t("actions.loadMore")}
          </Button>
        ) : null}
      </QueryBoundary>
    </section>
  );
}
