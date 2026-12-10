"use client";

import { PageError } from "@/components/layout/page-error";

import states from "../../../../messages/en/states.json";

const words = {
  title: states.page.title,
  description: states.page.description,
  reference: states.reference,
  retry: states.retry,
};

type RouteErrorProps = { error: unknown; retry: () => void };

export function RouteError({ error, retry }: RouteErrorProps) {
  return <PageError error={error} retry={retry} words={words} />;
}
// The page error of the three signed-in layouts' error.tsx files (C1 §8, 06 §14), its words read once from states.json (private, unrouted).
