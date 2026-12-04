import { useState, type FormEvent } from "react";
import { XIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  createStaffInvitationSchema,
  type AdminRole,
} from "@kgpay/contracts/transport";
import { ErrorNotice } from "../../../components/ui/ErrorNotice";
import { fieldClass, stackClass } from "@kgpay/ui/styles/recipes";
import {
  actionsClass,
  fieldInputClass,
  iconButtonClass,
  modalBackdropClass,
  modalClass,
  modalHeadingClass,
  monoClass,
  primaryButtonClass,
  secondaryButtonClass,
} from "./adminClasses";

const checkInputClass = "w-5 min-h-5 accent-primary";

const checkOptionClass =
  "flex min-h-12 items-center gap-2 [overflow-wrap:anywhere]";

const fieldsetClass = "grid gap-2 rounded-md border border-line p-3";

const legendClass = "px-1.5 font-semibold";

export function InviteDialog({
  roles,
  onClose,
  onSubmit,
}: {
  roles: AdminRole[];
  onClose: () => void;
  onSubmit: (body: { email: string; phone: string; roles: string[] }) => void;
}) {
  const { t } = useTranslation();
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const assignable = roles.filter((role) => role.code !== "CUSTOMER");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      const body = await createStaffInvitationSchema.validate(
        { email, phone, roles: selected },
        { abortEarly: false },
      );
      onSubmit(body);
    } catch {
      setError(t("genericError"));
    }
  }
  return (
    <div className={modalBackdropClass}>
      <section
        aria-labelledby="invite-title"
        aria-modal="true"
        className={modalClass}
        role="dialog"
      >
        <div className={modalHeadingClass}>
          <h2 id="invite-title">{t("inviteDialog")}</h2>
          <button
            aria-label={t("close")}
            className={iconButtonClass}
            onClick={onClose}
            type="button"
          >
            <XIcon className="h-5 w-5" />
          </button>
        </div>
        {error ? <ErrorNotice message={error} /> : null}
        <form
          className={stackClass.md}
          onSubmit={(event) => void submit(event)}
        >
          <label className={fieldClass.root}>
            <span>{t("email")}</span>
            <input
              className={fieldInputClass}
              autoComplete="email"
              onChange={(e) => setEmail(e.target.value)}
              required
              type="email"
              value={email}
            />
          </label>
          <label className={fieldClass.root}>
            <span>{t("phone")}</span>
            <input
              className={fieldInputClass}
              autoComplete="tel"
              onChange={(e) => setPhone(e.target.value)}
              required
              type="tel"
              value={phone}
            />
          </label>
          <fieldset className={fieldsetClass}>
            <legend className={legendClass}>{t("rolesAssigned")}</legend>
            {assignable.map((role) => (
              <label className={checkOptionClass} key={role.code}>
                <input
                  className={checkInputClass}
                  checked={selected.includes(role.code)}
                  onChange={(event) =>
                    setSelected((value) =>
                      event.target.checked
                        ? [...value, role.code]
                        : value.filter((item) => item !== role.code),
                    )
                  }
                  type="checkbox"
                />
                {role.name} <span className={monoClass}>({role.code})</span>
              </label>
            ))}
          </fieldset>
          <div className={actionsClass}>
            <button className={primaryButtonClass} type="submit">
              {t("invite")}
            </button>
            <button
              className={secondaryButtonClass}
              onClick={onClose}
              type="button"
            >
              {t("cancel")}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
