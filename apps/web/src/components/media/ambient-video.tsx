"use client";

import { useEffect, useRef } from "react";

import { useAmbientVideo } from "./use-ambient-video";

export type AmbientVideoSource = {
  src: string;
  type: "video/webm" | "video/mp4";
};

type AmbientVideoProps = { sources: readonly AmbientVideoSource[] };

function usePauseWhenHidden(allowed: boolean) {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const element = video.current;
    if (!allowed || !element) return;
    const sync = () => {
      if (document.visibilityState === "visible")
        element.play().catch(() => undefined);
      else element.pause();
    };
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, [allowed]);
  return video;
}

export function AmbientVideo({ sources }: AmbientVideoProps) {
  const allowed = useAmbientVideo();
  const video = usePauseWhenHidden(allowed);
  if (!allowed) return null;
  return (
    <video
      ref={video}
      autoPlay
      muted
      loop
      playsInline
      aria-hidden="true"
      className="absolute inset-0 size-full object-cover object-top"
    >
      {sources.map((source) => (
        <source key={source.src} src={source.src} type={source.type} />
      ))}
    </video>
  );
}
// The optional ambient loop over the poster (MED-3): added only while useAmbientVideo allows it, paused while the tab is hidden.
