import type { BadgeTone } from "../ui/StatusBadge";
import { StatusBadge } from "../ui/StatusBadge";

export function CustomerFileStateCard({
  title,
  status,
  tone,
}: {
  title: string;
  status: string;
  tone: BadgeTone;
}) {
  return (
    <article className="customer-file__state">
      <h2>{title}</h2>
      <StatusBadge tone={tone} label={status} />
    </article>
  );
}
