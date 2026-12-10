"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { hrefFor } from "@/lib/navigation";

import type { SetupChecklistWords } from "../lib/setup-checklist-words";

type SetupCompleteHeaderProps = {
  workspaceId: string;
  words: SetupChecklistWords;
  meta: ReactNode;
  optionalOpen: boolean;
};

const PHONE_ACTIONS = "max-tablet:[&>div:last-child>div:last-child]:w-full";

export function SetupCompleteHeader(props: SetupCompleteHeaderProps) {
  const { workspaceId, words, meta, optionalOpen } = props;
  const { complete, checklist } = words;
  const back = hrefFor("setup.checklist", { workspaceId });
  return (
    <PageHeader
      crumbs={
        <Breadcrumbs
          label={complete.crumbs}
          items={[
            { label: checklist.title, href: back },
            { label: complete.title },
          ]}
          link={Link}
        />
      }
      title={complete.title}
      description={meta}
      metaFigures="proportional"
      className={PHONE_ACTIONS}
      actions={
        <>
          {optionalOpen ? (
            <Button asChild className="max-tablet:w-full">
              <Link href={back}>{complete.back}</Link>
            </Button>
          ) : null}
          <Button
            asChild
            kind="primary"
            className="max-tablet:order-first max-tablet:w-full"
          >
            <Link href={hrefFor("home.overview", { workspaceId })}>
              {complete.home}
            </Link>
          </Button>
        </>
      }
    />
  );
}
// B7's header (B7 §4, §10): the crumbs, the title and the line that names the zone, then Back to the checklist and Go to Home.
