"use client";

import {
  type ComponentProps,
  type ComponentType,
  useEffect,
  useState,
} from "react";

import type { AmbientVideo as Video } from "./ambient-video";

type VideoProps = ComponentProps<typeof Video>;

export function AmbientVideo(props: VideoProps) {
  const [Loaded, setLoaded] = useState<ComponentType<VideoProps> | null>(null);
  useEffect(() => {
    import("./ambient-video").then(
      (module) => setLoaded(() => module.AmbientVideo),
      () => undefined,
    );
  }, []);
  return Loaded ? <Loaded {...props} /> : null;
}
// The ambient loop in its own chunk (P147): its code reaches the browser only on a page that is given a loop.
