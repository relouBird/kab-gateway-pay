import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { signOut } from "../services/sessionManager";
import { useSessionStore } from "../stores/sessionStore";
import { Button, PageTitle } from "@kgpay/ui";
import { stackClass } from "@kgpay/ui/styles/recipes";

export function AccessDeniedPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  async function handleSignOut() {
    try {
      await signOut();
    } catch {
      useSessionStore.getState().clearSession();
    }
    void navigate("/login", { replace: true });
  }

  return (
    <section className={stackClass.md}>
      <PageTitle title={t("forbidden")} />
      <Button variant="primary" onClick={() => void handleSignOut()}>
        {t("logout")}
      </Button>
    </section>
  );
}
