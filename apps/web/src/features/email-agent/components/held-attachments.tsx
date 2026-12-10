import { Pill } from "@/components/ui/pill";
import {
  circleXGlyph,
  checkGlyph,
  statusUnknownGlyph,
} from "@/components/ui/icons";
import { displayName, fillTemplate } from "@/lib/format";

import { middleTruncate, sizeText, typeText } from "../lib/held-files";
import type { QuarantineWords } from "../lib/quarantine-words";
import type { QuarantineAttachment } from "../schemas/quarantine-schema";

type HeldAttachmentsProps = {
  files: readonly QuarantineAttachment[];
  words: QuarantineWords;
};

const LOOK = {
  allowed: { tone: "neutral", icon: checkGlyph },
  not_checked: { tone: "outline", icon: statusUnknownGlyph },
} as const;

function verdictPill(file: QuarantineAttachment, words: QuarantineWords) {
  const look =
    file.verdict === "allowed" || file.verdict === "not_checked"
      ? LOOK[file.verdict]
      : ({ tone: "critical", icon: circleXGlyph } as const);
  const label =
    file.verdict === "infected" && file.threat_name
      ? fillTemplate(words.files.infected, {
          threat: displayName(file.threat_name),
        })
      : words.files.verdicts[file.verdict];
  return (
    <Pill tone={look.tone} icon={look.icon}>
      {label}
    </Pill>
  );
}

export function HeldAttachments({ files, words }: HeldAttachmentsProps) {
  if (files.length === 0) return null;
  return (
    <section className="flex flex-col gap-2">
      <h4 className="text-label tracking-label text-text-muted">
        {words.panel.attachments}
      </h4>
      <ul className="flex flex-col gap-2">
        {files.map((file) => (
          <li
            key={file.name}
            className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1"
          >
            <span className="flex min-w-0 flex-col">
              <bdi title={displayName(file.name)} className="wrap-anywhere">
                {middleTruncate(file.name)}
              </bdi>
              <span className="text-meta text-text-muted tabular-nums">
                {fillTemplate(words.files.detail, {
                  type: typeText(file.name),
                  size: sizeText(file.size_bytes, words.files),
                })}
              </span>
            </span>
            {verdictPill(file, words)}
          </li>
        ))}
      </ul>
    </section>
  );
}
// The Attachments section (F7 §4.2): one row each, the name with its extension in view, its type, size and verdict; no link.
