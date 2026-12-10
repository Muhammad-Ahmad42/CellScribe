"use client";

import Link from "next/link";

import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { uploadGlyph } from "@/components/ui/icons";
import { fillTemplate } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";
import { useCan, useWorkspace } from "@/lib/session";

import type { HomeWords } from "../lib/home-words";

type UploadFilesButtonProps = { workspaceId: string; words: HomeWords };

const PHONE = "max-tablet:w-full";

export function UploadFilesButton({
  workspaceId,
  words,
}: UploadFilesButtonProps) {
  const allowed = useCan("files.upload");
  const workspace = useWorkspace(workspaceId)?.name ?? "";
  if (allowed) {
    return (
      <Button asChild className={PHONE}>
        <Link href={hrefFor("analyses.uploads", { workspaceId })}>
          <Icon glyph={uploadGlyph} />
          {words.upload}
        </Link>
      </Button>
    );
  }
  return (
    <ActionButton
      allowed={false}
      reason={fillTemplate(words.noAccess, { workspace })}
      icon={uploadGlyph}
      className={PHONE}
    >
      {words.upload}
    </ActionButton>
  );
}
// D1's "Upload files": E3 for anyone with files.upload, else shown disabled with its reason on hover and focus.
