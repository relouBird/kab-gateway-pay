import { useTranslation } from "react-i18next";
import { ChangeEmailCard } from "../components/account/ChangeEmailCard";
import { ChangePasswordCard } from "../components/account/ChangePasswordCard";
import { ChangePhoneCard } from "../components/account/ChangePhoneCard";
import { PageTitle } from "@kgpay/ui";
import { stackClass } from "@kgpay/ui/styles/recipes";

export function AccountPage() {
  const { t } = useTranslation();
  return (
    <div className={stackClass.lg}>
      <PageTitle title={t("account.title")} subtitle={t("account.subtitle")} />
      <ChangePasswordCard />
      <ChangeEmailCard />
      <ChangePhoneCard />
    </div>
  );
}
