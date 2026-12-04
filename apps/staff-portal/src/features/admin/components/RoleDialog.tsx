import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { createCustomRoleSchema } from "@kgpay/contracts/transport";
import { ErrorNotice } from "../../../components/ui/ErrorNotice";
import { fieldClass, noticeClass, stackClass } from "@kgpay/ui/styles/recipes";
import {
  actionsClass,
  fieldInputClass,
  iconButtonClass,
  modalBackdropClass,
  modalClass,
  modalHeadingClass,
  primaryButtonClass,
  secondaryButtonClass,
} from "./adminClasses";

// ICON
import { XIcon } from "lucide-react";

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
    <div className={modalBackdropClass}>
      <section
        aria-labelledby="role-title"
        aria-modal="true"
        className={modalClass}
        role="dialog"
      >
        <div className={modalHeadingClass}>
          <h2 id="role-title">{t("createRole")}</h2>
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
            <span>{t("roleCode")}</span>
            <input
              className={fieldInputClass}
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
              className={fieldInputClass}
              maxLength={80}
              minLength={2}
              onChange={(e) => setName(e.target.value)}
              required
              value={name}
            />
          </label>
          <p className={noticeClass("info")}>{t("noPermissions")}</p>
          <div className={actionsClass}>
            <button className={primaryButtonClass} type="submit">
              {t("createRole")}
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
