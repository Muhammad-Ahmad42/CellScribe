import { GlobeCanvas } from "./globe/globe-canvas";
import { GlobeHalo } from "./globe/globe-halo";
import { GlobeOrbits } from "./globe/globe-orbits";
import { GlobeSparks } from "./globe/globe-sparks";

const LIGHT =
  "absolute inset-0 bg-[radial-gradient(ellipse_55%_50%_at_60%_24%,color-mix(in_srgb,var(--color-globe-glow)_11%,transparent),transparent_72%),radial-gradient(ellipse_90%_80%_at_55%_35%,transparent_55%,color-mix(in_srgb,var(--color-globe-shade)_80%,transparent))]";

const BOX = [
  "absolute start-[86%] max-tablet:opacity-(--globe-dim-sm) top-[calc(var(--globe-top)+var(--globe)/2)] size-[calc(var(--globe)*1.6)] -translate-1/2 rtl:translate-x-1/2 [mask-image:linear-gradient(to_bottom,black_42%,transparent_74%)]",
  "[--globe-top:calc(var(--spacing-globe-lift-sm)*-1)] [--globe:var(--spacing-globe-sm)]",
  "tablet:start-[62%] tablet:[--globe-top:var(--spacing-globe-top)] tablet:[--globe:var(--spacing-globe-md)]",
  "desktop:start-[60%] desktop:[--globe:var(--spacing-globe)]",
].join(" ");

export function NetworkGlobe() {
  return (
    <div className="absolute inset-0 opacity-(--globe-fade) transition-opacity duration-(--dur-panel) starting:opacity-0">
      <div className={LIGHT} />
      <div className={BOX}>
        <GlobeHalo />
        <GlobeCanvas />
        <GlobeOrbits />
        <GlobeSparks />
      </div>
    </div>
  );
}
// The CellScribe ground: the emerald light, and the turning network globe with its halo, orbits and sparks, sized for each width.
