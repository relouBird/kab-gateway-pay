import { useTranslation } from "react-i18next";
import { ChangeEmailCard } from "../components/account/ChangeEmailCard";
import { ChangePasswordCard } from "../components/account/ChangePasswordCard";
import { ChangePhoneCard } from "../components/account/ChangePhoneCard";
import { PageTitle } from "@kgpay/ui";
import { stackClass } from "@kgpay/ui/styles/recipes";

const accountColumnClass = "flex min-w-0 flex-col gap-5";

const accountGridClass =
  "grid items-start gap-5 lg:grid-cols-2 [&>div]:min-w-0";

export function AccountPage() {
  const { t } = useTranslation();
  return (
    <div className={stackClass.lg}>
      <PageTitle title={t("account.title")} subtitle={t("account.subtitle")} />
      <div className={accountGridClass}>
        <div className={accountColumnClass}>
          <ChangePasswordCard />
        </div>
        <div className={accountColumnClass}>
          <ChangeEmailCard />
          <ChangePhoneCard />
        </div>
      </div>
    </div>
  );
}
