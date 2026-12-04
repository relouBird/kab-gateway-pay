import { useTranslation } from "react-i18next";
import { useTheme, type Theme } from "../theme/ThemeProvider";

const THEMES: Theme[] = ["light", "dark"];

const groupClass =
  "inline-flex items-center gap-1 rounded-lg border border-line bg-surface p-1";

/* Même style que ThemeSwitcher (login) ; seuls les libellés diffèrent (Clair / Sombre).
   Hauteur 40 + padding 4×2 = 48px, alignée sur le bouton « Se déconnecter ». */
const buttonClass =
  "min-h-10 min-w-10 cursor-pointer rounded-lg border-0 bg-transparent px-4 font-mono text-sm leading-none font-medium text-fg aria-pressed:bg-fg aria-pressed:text-page";

export function ConnectedThemeSwitcher() {
  const { t } = useTranslation("ui");
  const { theme, setTheme } = useTheme();

  return (
    <div
      className={groupClass}
      role="group"
      aria-label={t("common.theme.label")}
    >
      {THEMES.map((value) => (
        <button
          key={value}
          type="button"
          className={buttonClass}
          aria-label={t(`common.theme.${value}Mode`)}
          aria-pressed={theme === value}
          onClick={() => setTheme(value)}
        >
          {t(`common.theme.${value}Mode`)}
        </button>
      ))}
    </div>
  );
}
