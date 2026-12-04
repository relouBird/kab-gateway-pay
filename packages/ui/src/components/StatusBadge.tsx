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
  confirmed: "bg-status-confirmed-bg text-status-confirmed-fg",
  pending: "bg-status-pending-bg text-status-pending-fg",
  unknown: "bg-status-unknown-bg text-status-unknown-fg",
  failed: "bg-status-failed-bg text-status-failed-fg",
  action: "bg-status-action-bg text-status-action-fg",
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
      className={`inline-flex items-center gap-1.5 rounded-full py-1 pr-3 pl-2 text-sm font-semibold ${colors[tone]}`}
    >
      <Icon name={icons[tone]} size={16} />
      {label}
    </span>
  );
}
