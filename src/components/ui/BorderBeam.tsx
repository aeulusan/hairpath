// Adapted from Magic UI's Border Beam (MIT): a glowing dash that travels the
// border via CSS offset-path. Parent needs `relative` and a border radius;
// browsers without offset-path simply show nothing.
export default function BorderBeam({ size = 90 }: { size?: number }) {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 rounded-[inherit] border border-transparent [mask-clip:padding-box,border-box] [mask-composite:intersect] [mask-image:linear-gradient(transparent,transparent),linear-gradient(#000,#000)]"
    >
      <div
        className="animate-border-beam absolute aspect-square bg-gradient-to-l from-emerald-500 via-teal-300 to-transparent"
        style={{
          width: size,
          offsetPath: `rect(0 auto auto 0 round ${size}px)`,
        }}
      />
    </div>
  );
}
