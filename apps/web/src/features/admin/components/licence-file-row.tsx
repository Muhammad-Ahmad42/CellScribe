import { Icon } from "@/components/ui/icon";
import { IconButton } from "@/components/ui/icon-button";
import { fileGlyph, xGlyph } from "@/components/ui/icons";
import { displayName, fillTemplate } from "@/lib/format";

import type { LicenceWords } from "../lib/licence-words";
import { megabytes } from "../schemas/licence-file";

type LicenceFileRowProps = {
  file: File;
  words: LicenceWords["upload"];
  disabled: boolean;
  onRemove: () => void;
};

export function LicenceFileRow(props: LicenceFileRowProps) {
  const { file, words, disabled, onRemove } = props;
  const name = displayName(file.name);
  const size = fillTemplate(words.size, { size: megabytes(file.size) });
  return (
    <ul aria-label={words.list} className="flex flex-col">
      <li className="flex min-h-control-touch items-center gap-3 py-2">
        <Icon glyph={fileGlyph} size="lg" className="text-text-muted" />
        <span className="flex min-w-0 grow gap-2">
          <span className="truncate font-medium">{name}</span>
          <span className="shrink-0 text-text-muted tabular-nums">{size}</span>
        </span>
        <IconButton
          size="sm"
          icon={xGlyph}
          label={fillTemplate(words.remove, { name })}
          disabled={disabled}
          onClick={onRemove}
        />
      </li>
    </ul>
  );
}
// J19's chosen file row (J19 §4): its name and size, and the IconButton "Remove {name}".
