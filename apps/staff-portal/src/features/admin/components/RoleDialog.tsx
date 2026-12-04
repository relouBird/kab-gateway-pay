import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { createCustomRoleSchema } from "@kgpay/contracts/transport";
import { ErrorNotice } from "../../../components/ui/ErrorNotice";
import { fieldClass, noticeClass, stackClass } from "@kgpay/ui/styles/recipes";
import { adminClasses } from "../adminClasses";

export function RoleDialog({
  onClose,
  onSubmit,
}: {
  onClose: () => void;
  onSubmit: (body: {
    code: string;
    name: string;
    permissions: string[];
  }) => void;
}) {
  const { t } = useTranslation();
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      const body = await createCustomRoleSchema.validate({
        code,
        name,
        permissions: [],
      });
      onSubmit(body);
    } catch {
      setError(t("genericError"));
    }
  }
  return (
    <div className={adminClasses.modalBackdrop}>
      <section
        aria-labelledby="role-title"
        aria-modal="true"
        className={adminClasses.modal}
        role="dialog"
      >
        <div className={adminClasses.modalHeading}>
          <h2 id="role-title">{t("createRole")}</h2>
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
            <span>{t("roleCode")}</span>
            <input
              className={adminClasses.fieldInput}
              maxLength={40}
              onChange={(e) => setCode(e.target.value)}
              pattern="[a-z][a-z0-9-]{1,39}"
              required
              value={code}
            />
          </label>
          <label className={fieldClass.root}>
            <span>{t("roleName")}</span>
            <input
              className={adminClasses.fieldInput}
              maxLength={80}
              minLength={2}
              onChange={(e) => setName(e.target.value)}
              required
              value={name}
            />
          </label>
          <p className={noticeClass("info")}>{t("noPermissions")}</p>
          <div className={adminClasses.actions}>
            <button className={adminClasses.primaryButton} type="submit">
              {t("createRole")}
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
