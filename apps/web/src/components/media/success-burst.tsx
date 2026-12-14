"use client";

import { useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";

import { mergeClasses } from "@/lib/styling/variants";

import animation from "./assets/success-burst.json";

type SuccessBurstProps = {
  className?: string;
  onDone: () => void;
};

const COLOURS =
  "[&_.cs-ring_path]:stroke-success [&_.cs-check_path]:stroke-success [&_.cs-disc_path]:fill-success-soft [&_.cs-spark_path]:stroke-primary";

const loadPlayer = () => import("lottie-web/build/player/lottie_light");

export function SuccessBurst({ className, onDone }: SuccessBurstProps) {
  const host = useRef<HTMLDivElement>(null);
  const done = useRef(onDone);
  const reduced = useReducedMotion();
  useEffect(() => {
    done.current = onDone;
  });
  useEffect(() => {
    if (reduced) {
      done.current();
      return;
    }
    let live = true;
    let stop = () => {};
    loadPlayer().then(
      ({ default: lottie }) => {
        if (!live || !host.current) return;
        const player = lottie.loadAnimation({
          container: host.current,
          renderer: "svg",
          loop: false,
          autoplay: true,
          animationData: structuredClone(animation),
        });
        player.addEventListener("complete", () => done.current());
        stop = () => player.destroy();
      },
      () => live && done.current(),
    );
    return () => {
      live = false;
      stop();
    };
  }, [reduced]);
  if (reduced) return null;
  return (
    <div
      ref={host}
      aria-hidden="true"
      className={mergeClasses(COLOURS, className)}
    />
  );
}
// The success burst: our own Lottie animation, played once on the light SVG player loaded on first use, coloured by tokens.
