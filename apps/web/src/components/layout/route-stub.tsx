import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { isFramed, type NavId, navEntry } from "@/config/navigation";
import { crumbsFor } from "@/lib/navigation";

import { AuthCard } from "./auth-card";
import { RouteGate } from "./route-gate";
import { StubHeader } from "./stub-header";

type RouteStubProps = { id: NavId };

export async function routeMetadata(id: NavId): Promise<Metadata> {
  const shell = await getTranslations("shell");
  const page = shell(navEntry(id).title);
  return { title: shell("titles.document", { page }) };
}

export async function RouteStub({ id }: RouteStubProps) {
  const shell = await getTranslations("shell");
  const entry = navEntry(id);
  const title = shell(entry.title);
  const words = await readAccessWords();
  return (
    <RouteGate id={id} page={title} words={words}>
      {isFramed(entry) ? (
        <StubHeader
          id={id}
          title={title}
          crumbs={crumbsFor(id).map((crumb) => shell(crumb.title))}
          crumbsLabel={shell("titles.breadcrumb")}
        />
      ) : (
        <AuthCard title={title} />
      )}
    </RouteGate>
  );
}
// A route's stub (06b, batch 2.4): its entry's title and crumbs over an empty body, or the sign-in card, behind the guard.
