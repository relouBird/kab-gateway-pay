import { balanceCardClass } from "../styles/recipes";

/** Faisceau de lignes qui convergent vers un point : signature de la carte solde. */
export function ConvergenceLines({
  className = balanceCardClass.art,
}: {
  className?: string;
}) {
  return (
    <svg
      className={className}
      viewBox="0 0 400 260"
      preserveAspectRatio="xMaxYMid slice"
      aria-hidden="true"
    >
      {Array.from({ length: 17 }, (_, i) => {
        const y = 130 + (i - 8) * 14;
        const k = 1 - Math.abs(i - 8) / 9;
        const center = i === 8;
        return (
          <path
            key={i}
            d={`M0 ${y} C150 ${y} 260 130 400 130`}
            fill="none"
            stroke={center ? "var(--sidebar-indicator)" : "var(--sidebar-fg)"}
            strokeOpacity={center ? 1 : 0.1 + 0.5 * k}
            strokeWidth={center ? 2 : 1}
          />
        );
      })}
      <circle cx="396" cy="130" r="5" fill="var(--sidebar-indicator)" />
    </svg>
  );
}
