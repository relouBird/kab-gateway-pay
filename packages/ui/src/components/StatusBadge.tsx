import { Icon, type IconName } from "./Icon";

export type BadgeTone =
  "confirmed" | "pending" | "unknown" | "failed" | "action";

const icons: Record<BadgeTone, IconName> = {
  confirmed: "check",
  pending: "clock",
  unknown: "info",
  failed: "alert",
  action: "shield",
};

const colors: Record<BadgeTone, string> = {
  confirmed:
    "bg-[var(--kg-status-confirmed-bg)] text-[color:var(--kg-status-confirmed-fg)]",
  pending:
    "bg-[var(--kg-status-pending-bg)] text-[color:var(--kg-status-pending-fg)]",
  unknown:
    "bg-[var(--kg-status-unknown-bg)] text-[color:var(--kg-status-unknown-fg)]",
  failed:
    "bg-[var(--kg-status-failed-bg)] text-[color:var(--kg-status-failed-fg)]",
  action:
    "bg-[var(--kg-status-action-bg)] text-[color:var(--kg-status-action-fg)]",
};

export function StatusBadge({
  tone,
  label,
}: {
  tone: BadgeTone;
  label: string;
}) {
  return (
    <span
      className={`badge inline-flex items-center gap-[6px] rounded-full py-1 pr-3 pl-2 text-sm font-semibold ${colors[tone]}`}
    >
      <Icon name={icons[tone]} size={16} />
      {label}
    </span>
  );
}
