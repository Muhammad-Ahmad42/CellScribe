import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { RuleRow } from "@/components/ui/rule-row";
import { hrefFor } from "@/lib/navigation";

import type { UploadWords } from "../lib/upload-words";

type UploadRulesCardProps = {
  workspaceId: string;
  words: UploadWords["side"];
  canOpenFormats: boolean;
};

export function UploadRulesCard({
  workspaceId,
  words,
  canOpenFormats,
}: UploadRulesCardProps) {
  const rules = [
    [words.formats, words.formatsValue],
    [words.size, words.sizeValue],
    [words.count, words.countValue],
    [words.duplicates, words.duplicatesValue],
  ] as const;
  return (
    <Card
      asChild
      padding="side"
      className="flex min-w-0 grow basis-split-side flex-col gap-card-tight wide:max-w-list-side-wide"
    >
      <aside aria-labelledby="upload-rules-title">
        <h2 id="upload-rules-title" className="text-card-heading">
          {words.title}
        </h2>
        <dl className="flex flex-col">
          {rules.map(([item, value]) => (
            <RuleRow key={item} item={item} approver={value} described />
          ))}
        </dl>
        <p className="text-secondary text-text-muted">{words.after}</p>
        {canOpenFormats ? (
          <Button
            asChild
            kind="tertiary"
            size="sm"
            className="-ms-3 self-start"
          >
            <Link href={hrefFor("settings.fileFormats", { workspaceId })}>
              {words.mapping}
            </Link>
          </Button>
        ) : null}
      </aside>
    </Card>
  );
}
// E3's side card (E3 §4): what CellScribe checks in four RuleRows, what happens after the upload, and the link to J8.
