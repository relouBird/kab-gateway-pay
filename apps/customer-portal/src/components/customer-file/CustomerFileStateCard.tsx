import { StatusBadge, type BadgeTone } from "@kgpay/ui";
import {
  customerFileHeadingClass,
  customerFileStateClass,
} from "../../styles/classes";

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
