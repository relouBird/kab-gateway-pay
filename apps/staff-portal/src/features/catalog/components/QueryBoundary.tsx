import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@kgpay/ui";
import { ErrorNotice } from "../../../components/ui/ErrorNotice";
import { LoadingState } from "../../../components/ui/LoadingState";
import { correlationId } from "../../../services/correlationId";
import { catalogErrorKey } from "../catalogUtils";

interface QueryLike {
  isPending: boolean;
  isError: boolean;
  error: unknown;
  refetch: () => unknown;
}

/** États chargement / erreur d'une requête ; l'état vide reste à la charge de l'appelant. */
export function QueryBoundary({
  query,
  children,
}: {
  query: QueryLike;
  children: ReactNode;
}) {
  const { t } = useTranslation("catalog");
  if (query.isPending) return <LoadingState />;
  if (query.isError) {
    return (
      <div className="catalog-state">
        <ErrorNotice
          message={t(catalogErrorKey(query.error))}
          reference={correlationId(query.error)}
        />
        <Button onClick={() => void query.refetch()}>
          {t("actions.retry")}
        </Button>
      </div>
    );
  }
  return <>{children}</>;
}

export function EmptyState({ message }: { message: string }) {
  return (
    <p className="catalog-empty" role="status">
      {message}
    </p>
  );
}
