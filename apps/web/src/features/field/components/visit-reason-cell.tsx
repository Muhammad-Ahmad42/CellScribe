import { Icon } from "@/components/ui/icon";
import {
  circleAlertGlyph,
  type Glyph,
  listChecksGlyph,
  mapPinGlyph,
  messageSquareGlyph,
} from "@/components/ui/icons";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

import type { VisitsWords } from "../lib/visits-words";
import type { Visit, VisitKind } from "../schemas/visits-schema";
import { VisitChangeLink } from "./visit-change-link";

const KIND_GLYPH: Record<VisitKind, Glyph> = {
  issue: circleAlertGlyph,
  complaint: messageSquareGlyph,
  change: listChecksGlyph,
  site: mapPinGlyph,
};

type VisitReasonCellProps = {
  visit: Visit;
  workspaceId: string;
  words: VisitsWords;
};

export function VisitReasonCell(props: VisitReasonCellProps) {
  const { visit, words } = props;
  return (
    <div className="flex min-w-0 flex-col gap-stack-tight">
      <span className="flex min-w-0 items-center gap-2">
        <Icon glyph={KIND_GLYPH[visit.kind]} size="sm" />
        <VisuallyHidden>{words.kinds[visit.kind]}</VisuallyHidden>
        <span className="truncate" title={visit.reason}>
          {visit.reason}
        </span>
      </span>
      <VisitChangeLink {...props} />
    </div>
  );
}
// A visit's reason (K13 §6): its kind as an icon with the word hidden, the reason cut to one line, and the change it validates.
