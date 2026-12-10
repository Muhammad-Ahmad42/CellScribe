import { Card } from "@/components/ui/card";

import type { AuditWords } from "../lib/audit-words";
import { AuditChainRowsSkeleton } from "./audit-chain-rows-skeleton";

export function AuditChainSkeleton({ words }: { words: AuditWords }) {
  return (
    <Card className="flex flex-col gap-card-tight px-card-inline py-card-block">
      <h2 className="text-card-heading">{words.chain.title}</h2>
      <AuditChainRowsSkeleton />
    </Card>
  );
}
// The chain card while it loads (J14 §8): its title and four rule rows in skeleton.
