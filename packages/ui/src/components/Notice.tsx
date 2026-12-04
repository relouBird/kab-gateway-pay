import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Icon, type IconName } from "./Icon";
import { noticeClass, type NoticeTone } from "../styles/recipes";

export type { NoticeTone };

const icons: Record<NoticeTone, IconName> = {
  success: "check",
  error: "alert",
  info: "info",
  warning: "clock",
};

interface NoticeProps {
  tone: NoticeTone;
  title?: string;
  children?: ReactNode;
  correlationId?: string | null;
}

/** Annonce d'état : icône + texte, jamais la couleur seule. Les erreurs sont annoncées immédiatement. */
export function Notice({ tone, title, children, correlationId }: NoticeProps) {
  const { t } = useTranslation("ui");
  return (
    <div
      className={noticeClass(tone)}
      role={tone === "error" ? "alert" : "status"}
    >
      <Icon name={icons[tone]} className="mt-0.5 shrink-0" />
      <div className="flex min-w-0 flex-col gap-1">
        {title ? <p className="font-semibold">{title}</p> : null}
        {children ? <p>{children}</p> : null}
        {correlationId ? (
          <p className="text-sm opacity-90 [overflow-wrap:anywhere]">
            {t("common.reference")}{" "}
            <span className="font-mono text-[0.875em]">{correlationId}</span>
          </p>
        ) : null}
      </div>
    </div>
  );
}
