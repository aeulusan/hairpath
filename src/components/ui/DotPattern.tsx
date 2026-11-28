// Adapted from Magic UI's Dot Pattern (MIT).
export default function DotPattern({
  className = "",
  spacing = 22,
  radius = 1.2,
}: {
  className?: string;
  spacing?: number;
  radius?: number;
}) {
  return (
    <svg aria-hidden className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}>
      <defs>
        <pattern id="dot-pattern" width={spacing} height={spacing} patternUnits="userSpaceOnUse">
          <circle cx={radius} cy={radius} r={radius} fill="currentColor" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#dot-pattern)" />
    </svg>
  );
}
