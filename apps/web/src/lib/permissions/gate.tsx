"use client";

import type { ReactNode } from "react";

import { type AccessRule, useAccess } from "@/lib/session";

export interface GateProps extends AccessRule {
  fallback?: ReactNode;
  children: ReactNode;
}

export function Gate({ fallback = null, children, ...rule }: GateProps) {
  return useAccess(rule) ? children : fallback;
}
// Gate (06 §8): shows a part of a page when its capability and flag allow it in the scope, else its fallback or nothing.
