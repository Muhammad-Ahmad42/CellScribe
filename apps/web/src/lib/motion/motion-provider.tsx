"use client";

import { LazyMotion, MotionConfig } from "motion/react";
import { useState, type ReactNode } from "react";

import { motionWoken } from "./motion-gate";

type MotionProviderProps = { nonce?: string; children: ReactNode };

const loadFeatures = () =>
  motionWoken()
    .then(() => import("./motion-features"))
    .then((module) => module.default);

export function MotionProvider({ nonce, children }: MotionProviderProps) {
  const [documentNonce] = useState(nonce);
  return (
    <LazyMotion features={loadFeatures} strict>
      <MotionConfig reducedMotion="user" nonce={documentNonce}>
        {children}
      </MotionConfig>
    </LazyMotion>
  );
}
// Wraps the app in Motion with reduced motion honoured and the document's first nonce; its features load on the first interaction.
