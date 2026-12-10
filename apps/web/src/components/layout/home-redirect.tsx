"use client";

import { useRouter } from "next/navigation";
import { type ReactNode, useEffect } from "react";

import { AccessSkeleton } from "@/components/feedback/access-skeleton";

import { useHomeRedirect } from "./use-home-redirect";

type HomeRedirectProps = { label: string; children: ReactNode };

export function HomeRedirect({ label, children }: HomeRedirectProps) {
  const target = useHomeRedirect();
  const router = useRouter();
  useEffect(() => {
    if (target) router.replace(target);
  }, [target, router]);
  return target ? <AccessSkeleton label={label} /> : children;
}
// The workspace's Home (06 §3.3): replaced by its start route when Home is denied and the start is elsewhere; otherwise the page or A8.
