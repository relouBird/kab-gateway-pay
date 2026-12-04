import "./AuthLayout.css";
import { useTranslation } from "react-i18next";
import { Outlet } from "react-router";
import { LanguageSwitcher, ThemeSwitcher, useTheme } from "@kgpay/ui";
import { AuthBackgroundArt, AuthBrandMark } from "@kgpay/ui";
import { cardClass } from "@kgpay/ui/styles/recipes";

export function SkipLink() {
  const { t } = useTranslation();
  return (
    <a
      className="absolute -top-25 left-4 z-10 rounded-md bg-kg-sand-yellow px-4 py-2 text-kg-ink focus:top-4"
      href="#main"
    >
      {t("common.skipToContent")}
    </a>
  );
}

/** Gabarit des parcours publics (inscription, connexion, récupération). */
export function AuthLayout() {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const [taglineLead, ...taglineRemainder] = t("brand.tagline").split(". ");
  return (
    <div className="auth-design">
      <SkipLink />
      <AuthBackgroundArt />
      <aside className="auth-design__hero">
        <div className="auth-design__brand">
          <AuthBrandMark
            lightColor={theme === "dark" ? "#F6F1E7" : "#0B3D2E"}
            accentColor={theme === "dark" ? "#E8B84B" : "#C77E2C"}
          />
          <span>
            <strong>KG</strong> Pay
          </span>
        </div>
        <div>
          <h2 className="auth-design__tagline">
            {taglineLead}. <em>{taglineRemainder.join(". ")}</em>
          </h2>
          <div className="auth-design__theme_wrapper">
            <div className="auth-design__theme">
              <ThemeSwitcher />
            </div>
            <p className="auth-design__caption">Kab Gateway Payment · CEMAC</p>
          </div>
        </div>
      </aside>
      <main id="main" className="auth-design__main">
        <div className="auth-design__wrap">
          <div className="auth-design__language">
            <LanguageSwitcher />
          </div>
          <div className={`auth-design__card ${cardClass}`}>
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  );
}
