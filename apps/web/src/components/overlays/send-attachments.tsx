import { Icon } from "@/components/ui/icon";
import { fileGlyph } from "@/components/ui/icons";
import { VisuallyHidden } from "@/components/ui/visually-hidden";
import { fileSize, type SendText } from "@/lib/approvals";
import { displayName, fillTemplate } from "@/lib/format";

type SendAttachmentsProps = {
  files: readonly { name: string; size_bytes: number }[];
  words: SendText;
};

export function SendAttachments({ files, words }: SendAttachmentsProps) {
  if (files.length === 0) return null;
  return (
    <ul aria-label={words.attachments} className="flex flex-wrap gap-2">
      {files.map((file, index) => {
        const name = displayName(file.name);
        const size = fileSize(file.size_bytes, words.size);
        return (
          <li
            key={`${file.name}:${index}`}
            className="inline-flex h-control-sm max-w-full items-center gap-2 rounded-control-sm border border-border bg-surface-2 px-card-tight"
          >
            <VisuallyHidden>
              {fillTemplate(words.file, { name, size: size.spoken })}
            </VisuallyHidden>
            <span aria-hidden="true" className="contents">
              <Icon glyph={fileGlyph} className="shrink-0 text-text-muted" />
              <bdi className="min-w-0 truncate font-medium">{name}</bdi>
              <span className="shrink-0 text-text-muted tabular-nums">
                {size.text}
              </span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
// O6's attachments (O6 §4, §12): a chip per file with its name and size, read as "{name}, {size in words}"; not a link.
