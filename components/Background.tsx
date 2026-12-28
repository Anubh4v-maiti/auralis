export default function Background() {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-paper"
    >
      {/* Warm light washes */}
      <div className="absolute inset-0 bg-[radial-gradient(60%_50%_at_10%_-5%,rgba(255,74,28,0.10),transparent_70%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(50%_42%_at_92%_6%,rgba(43,60,255,0.08),transparent_70%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(45%_35%_at_46%_104%,rgba(245,184,51,0.14),transparent_72%)]" />

      {/* Paper dot grid */}
      <div className="absolute inset-0 opacity-[0.05] [background-image:radial-gradient(#15130f_1px,transparent_1px)] [background-size:22px_22px]" />

      {/* Ruled edges */}
      <div className="absolute inset-y-0 left-4 w-px bg-ink/8 md:left-[17rem]" />
      <div className="absolute inset-y-0 right-4 w-px bg-ink/8" />
    </div>
  );
}
