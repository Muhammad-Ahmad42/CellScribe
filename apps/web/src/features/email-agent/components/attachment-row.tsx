import { Icon } from "@/components/ui/icon";
import { fileGlyph } from "@/components/ui/icons";
import { displayName, fillTemplate, formatNumber } from "@/lib/format";

import type { RunWords } from "../lib/run-words";
import type { EmailAttachment } from "../schemas/email-schema";
import { AttachmentHealthLink } from "./attachment-health-link";

type AttachmentRowProps = {
  file: EmailAttachment;
  words: RunWords["message"];
  workspaceId: string;
};

const MEGABYTE = 1_000_000;

export function AttachmentRow({
  file,
  words,
  workspaceId,
}: AttachmentRowProps) {
  const name = displayName(file.name);
  const type = name.split(".").pop() ?? "";
  const size = formatNumber(file.bytes / MEGABYTE, 1);
  const score = file.health_score;
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1 text-secondary">
      <Icon glyph={fileGlyph} size="md" />
      <span className="font-medium wrap-anywhere">{name}</span>
      <span className="text-text-muted tabular-nums">
        {fillTemplate(words.file, { type, size })}
      </span>
      {file.load_id && score !== null ? (
        <AttachmentHealthLink
          {...{ loadId: file.load_id, score, name, words, workspaceId }}
        />
      ) : null}
    </li>
  );
}
// One attachment of the email (F3 §4.1): its name, type and size, and the link to its data health when it has one.
