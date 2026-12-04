interface LogoProps {
  /** `dark` = logotype pour fond sombre ; `light` = fond clair (bascule seul en thème sombre). */
  tone: "light" | "dark";
  className?: string;
}

const LIGHT = "/brand/kgpay-logotype-clair.svg";
const DARK = "/brand/kgpay-logotype-sombre.svg";

export function Logo({ tone, className }: LogoProps) {
  if (tone === "dark") {
    return <img className={className} src={DARK} alt="KG Pay" height={40} />;
  }
  return (
    <>
      <img
        className={[className, "dark:hidden"].filter(Boolean).join(" ")}
        src={LIGHT}
        alt="KG Pay"
        height={40}
      />
      <img
        className={[className, "hidden dark:inline"].filter(Boolean).join(" ")}
        src={DARK}
        alt="KG Pay"
        height={40}
      />
    </>
  );
}
