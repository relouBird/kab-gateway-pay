import { useTranslation } from "react-i18next";
import { useTheme, type Theme } from "../theme/ThemeProvider";

const THEMES: Theme[] = ["dark", "light"];

export function ThemeSwitcher() {
  const { t } = useTranslation("ui");
  const { theme, setTheme } = useTheme();

  return (
    <div
      className="inline-flex items-center gap-1 rounded-full border border-line bg-surface p-1"
      role="group"
      aria-label={t("common.theme.label")}
    >
      {THEMES.map((value) => (
        <button
          key={value}
          type="button"
          className="min-h-10 min-w-10 cursor-pointer rounded-full border-0 bg-transparent font-mono text-sm leading-none font-medium text-fg aria-pressed:bg-fg aria-pressed:text-page"
          aria-label={t(`common.theme.${value}`)}
          aria-pressed={theme === value}
          title={t(`common.theme.${value}`)}
          onClick={() => setTheme(value)}
        >
          {t(`common.theme.${value}`)}
        </button>
      ))}
    </div>
  );
}
