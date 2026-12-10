"use client";

import Link from "next/link";

import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";
import { hrefFor } from "@/lib/navigation";

import type { LicenceWords } from "../lib/licence-words";
import { DeploymentLine } from "./deployment-line";

type LicenceSideCardProps = {
  words: LicenceWords["side"];
  organisationId: string;
  canSeeUsage: boolean;
};

export function LicenceSideCard(props: LicenceSideCardProps) {
  const { words, organisationId, canSeeUsage } = props;
  const className = "-ms-3 self-start";
  return (
    <Card asChild padding="side" className="flex flex-col gap-card-tight">
      <aside aria-label={words.title}>
        <CardHead title={words.title} />
        <dl className="flex flex-col">
          <DeploymentLine item={words.offline} value={words.offlineValue} />
          <DeploymentLine item={words.checked} value={words.checkedValue} />
          <DeploymentLine
            item={words.afterExpiry}
            value={words.afterExpiryValue}
          />
        </dl>
        {canSeeUsage ? (
          <Button asChild kind="tertiary" size="sm" className={className}>
            <Link href={hrefFor("organisation.plans", { organisationId })}>
              {words.usage}
            </Link>
          </Button>
        ) : (
          <ActionButton
            kind="tertiary"
            size="sm"
            className={className}
            allowed={false}
            reason={words.usageReason}
          >
            {words.usage}
          </ActionButton>
        )}
      </aside>
    </Card>
  );
}
// J19's How the licence works card (J19 §4): offline, checked and after expiry, and "See cell usage" to J18, or disabled with its reason.
