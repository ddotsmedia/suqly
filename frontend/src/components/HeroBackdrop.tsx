// Decorative layers for dark hero bands: soft colour glows and a faint grid.
// The section must have `isolate` so these sit behind its content but above its background.
export default function HeroBackdrop() {
  return (
    <>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 opacity-40 [background-image:radial-gradient(circle_at_15%_20%,rgba(255,255,255,.35),transparent_35%),radial-gradient(circle_at_85%_25%,rgba(255,255,255,.22),transparent_35%),radial-gradient(circle_at_60%_110%,rgba(0,0,0,.35),transparent_45%)]" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 opacity-[0.08] [background-image:linear-gradient(white_1px,transparent_1px),linear-gradient(90deg,white_1px,transparent_1px)] [background-size:40px_40px]" />
    </>
  );
}
