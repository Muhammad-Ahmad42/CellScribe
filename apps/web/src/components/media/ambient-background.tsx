import { tv } from "@/lib/styling/variants";

import { AmbientVideo, type AmbientVideoSource } from "./ambient-video";
import { DeferredGlobe } from "./deferred-globe";

const layer = tv({
  base: "pointer-events-none fixed inset-0 overflow-hidden solid-ground:hidden",
  variants: { image: { true: "bg-bg", false: "" } },
});

type AmbientBackgroundProps = {
  video?: readonly AmbientVideoSource[];
  image?: boolean;
};

export function AmbientBackground({
  video,
  image = true,
}: AmbientBackgroundProps) {
  return (
    <div aria-hidden="true" className={layer({ image })}>
      {video ? <AmbientVideo sources={video} /> : null}
      {image && !video ? <DeferredGlobe /> : null}
    </div>
  );
}
// The CellScribe ground (P243, P258): the theme's fill with the turning globe in both themes, or a loop over it, fixed behind every page.
