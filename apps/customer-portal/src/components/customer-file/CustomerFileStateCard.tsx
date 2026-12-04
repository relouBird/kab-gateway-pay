import { StatusBadge, type BadgeTone } from "@kgpay/ui";
import { customerFileStateClass } from "./customerFileClasses";

const customerFileHeadingClass =
  "mb-3 font-display text-lg leading-[1.35] font-medium";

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
    <article className={customerFileStateClass}>
      <h2 className={customerFileHeadingClass}>{title}</h2>
      <StatusBadge tone={tone} label={status} />
    </article>
  );
}
