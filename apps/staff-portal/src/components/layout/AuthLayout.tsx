import "./AuthLayout.css";
import { useTranslation } from "react-i18next";
import { Outlet } from "react-router";
import {
  AuthBackgroundArt,
  AuthBrandMark,
  LanguageSwitcher,
  ThemeSwitcher,
  useTheme,
} from "@kgpay/ui";

export function SkipLink() {
  const { t } = useTranslation();
  return (
    <a
      className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-10 focus:rounded-md focus:bg-surface focus:px-4 focus:py-3 focus:text-fg focus:outline-3 focus:outline-offset-2 focus:outline-focus"
      href="#main"
    >
      {t("common.skipToContent")}
    </a>
  );
}

export function AuthLayout() {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const [taglineLead, ...taglineRemainder] = t("brandTagline").split(". ");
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
          <div className="auth-design__card">
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  );
}
