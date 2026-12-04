import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import {
  createStaffInvitationSchema,
  type AdminRole,
} from "@kgpay/contracts/transport";
import { ErrorNotice } from "../../../components/ui/ErrorNotice";
import { fieldClass, stackClass } from "@kgpay/ui/styles/recipes";
import { adminClasses } from "../adminClasses";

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
    <div className={adminClasses.modalBackdrop}>
      <section
        aria-labelledby="invite-title"
        aria-modal="true"
        className={adminClasses.modal}
        role="dialog"
      >
        <div className={adminClasses.modalHeading}>
          <h2 id="invite-title">{t("inviteDialog")}</h2>
          <button
            aria-label={t("close")}
            className={adminClasses.iconButton}
            onClick={onClose}
            type="button"
          >
            ×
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
              className={adminClasses.fieldInput}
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
              className={adminClasses.fieldInput}
              autoComplete="tel"
              onChange={(e) => setPhone(e.target.value)}
              required
              type="tel"
              value={phone}
            />
          </label>
          <fieldset className={adminClasses.fieldset}>
            <legend className={adminClasses.legend}>
              {t("rolesAssigned")}
            </legend>
            {assignable.map((role) => (
              <label className={adminClasses.checkOption} key={role.code}>
                <input
                  className={adminClasses.checkInput}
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
                {role.name}{" "}
                <span className={adminClasses.mono}>({role.code})</span>
              </label>
            ))}
          </fieldset>
          <div className={adminClasses.actions}>
            <button className={adminClasses.primaryButton} type="submit">
              {t("invite")}
            </button>
            <button
              className={adminClasses.secondaryButton}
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
