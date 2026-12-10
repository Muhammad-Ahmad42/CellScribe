import { Icon } from "@/components/ui/icon";
import { IconButton } from "@/components/ui/icon-button";
import { fileGlyph, triangleAlertGlyph, xGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";
import { displayName, fillTemplate } from "@/lib/format";

import type { ChosenFile } from "../hooks/use-logo-choice";
import type { BrandingWords } from "../lib/branding-words";
import { megabytes, pillOf } from "../lib/logo-checks";

type BrandingChosenRowProps = {
  chosen: ChosenFile;
  words: BrandingWords;
  disabled: boolean;
  onRemove: () => void;
};

export function BrandingChosenRow(props: BrandingChosenRowProps) {
  const { chosen, words, disabled, onRemove } = props;
  const { file, problem } = chosen;
  const name = displayName(file.name);
  const line = chosen.refusedLine ?? (problem ? words.rules[problem] : null);
  const size = fillTemplate(words.chosen.size, { size: megabytes(file.size) });
  return (
    <ul
      aria-label={words.chosen.list}
      className="grid grid-cols-[var(--spacing-icon-xl)_minmax(0,1fr)] gap-x-3 tablet:grid-cols-[var(--spacing-icon-xl)_minmax(0,1fr)_auto]"
    >
      <li className="col-span-full grid min-h-control-touch grid-cols-subgrid items-center gap-y-2 py-2">
        <Icon glyph={fileGlyph} size="lg" className="text-text-muted" />
        <div className="flex min-w-0 flex-col gap-1">
          <span className="flex min-w-0 gap-2">
            <span className="truncate font-medium">{name}</span>
            <span className="shrink-0 text-text-muted tabular-nums">
              {size}
            </span>
          </span>
          {line ? (
            <span className="text-meta text-text-muted">{line}</span>
          ) : null}
        </div>
        <div className="col-span-2 flex flex-wrap items-center gap-2 tablet:col-span-1 tablet:justify-end">
          {problem ? (
            <Pill tone="warning" icon={triangleAlertGlyph}>
              {words.chosen[pillOf(problem)]}
            </Pill>
          ) : (
            <span className="text-secondary text-text">
              {words.chosen.ready}
            </span>
          )}
          <IconButton
            size="sm"
            icon={xGlyph}
            label={fillTemplate(words.chosen.remove, { name })}
            disabled={disabled}
            onClick={onRemove}
          />
        </div>
      </li>
    </ul>
  );
}
// J20's chosen file (J20 §4, §8) in E3's row grid: its name and size, "Ready to save" or the refusal's pill and line, and Remove.
