"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { showsInPlace } from "@/components/feedback/failed-in-place";
import { InPlace } from "@/components/feedback/in-place";
import { PageHeader } from "@/components/layout/page-header";
import { VisuallyHidden } from "@/components/ui/visually-hidden";
import { fillTemplate } from "@/lib/format";

import { usePlansPage } from "../hooks/use-plans-page";
import type { PlansWords } from "../lib/plans-words";
import { PlansBody } from "./plans-body";
import { PlansSkeleton } from "./plans-skeleton";

export type PlansPageProps = { words: PlansWords; access: AccessWords };

export function PlansPage({ words, access }: PlansPageProps) {
  const page = usePlansPage(words);
  const { plans } = page;
  const { organisationId, resource } = plans;
  if (showsInPlace(resource.error)) {
    const scope = plans.enabled ? { organisationId } : null;
    const roles = resource.error.requiredRoles;
    return (
      <InPlace
        missing={false}
        {...{ words: access, page: words.title, scope, roles }}
      />
    );
  }
  if (!resource.data && resource.status !== "error") {
    return <PlansSkeleton words={words} />;
  }
  const zone = fillTemplate(words.zone, { zone: plans.zone });
  const line = (
    <span title={zone}>
      {words.line}
      <VisuallyHidden> {zone}</VisuallyHidden>
    </span>
  );
  return (
    <div className="flex flex-col gap-page-region">
      <PageHeader title={words.title} description={line} />
      <div role="status" className="sr-only">
        {page.heard}
      </div>
      <PlansBody {...{ page, words, access }} />
    </div>
  );
}
// J18 Plans and usage (J18 §4, §8): the header with its zone named, a polite status line and the cards, or A8 in place on a 403.
