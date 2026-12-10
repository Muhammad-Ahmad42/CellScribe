import { IconButton } from "@/components/ui/icon-button";
import { chevronRightGlyph } from "@/components/ui/icons";

import { doc } from "../doc-styles";

type WorklistNameProps = {
  name: string;
  episode?: { detail: string; expand: string };
};

export function WorklistName({ name, episode }: WorklistNameProps) {
  if (!episode) return name;
  return (
    <span className="flex items-center gap-(--doc-tables-inline-gap)">
      <IconButton
        icon={chevronRightGlyph}
        label={episode.expand}
        size="sm"
        className="-ms-1 size-6"
      />
      <span className="flex flex-col leading-(--doc-tables-episode-line)">
        <span className="font-semibold">{name}</span>
        <span className={`${doc.note} font-normal`}>{episode.detail}</span>
      </span>
    </span>
  );
}
// The Tables board's Cell column: a cell name, or the episode row with its expander, its name and how many cells and days it holds.
