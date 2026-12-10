import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  clockGlyph,
  sendGlyph,
  triangleAlertGlyph,
} from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";

import { doc } from "../doc-styles";

type ButtonDecisionCardProps = {
  external: boolean;
  pill: string;
  title: string;
  note: string;
  reject: string;
  edit: string;
  approve: string;
};

export function ButtonDecisionCard({
  external,
  pill,
  title,
  note,
  reject,
  edit,
  approve,
}: ButtonDecisionCardProps) {
  return (
    <Card className="flex items-center gap-4 px-4 py-(--doc-buttons-decision-block)">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex items-center gap-2">
          <Pill
            tone={external ? "warning" : "neutral"}
            icon={external ? triangleAlertGlyph : clockGlyph}
          >
            {pill}
          </Pill>
          <span className="font-medium">{title}</span>
        </span>
        <span className={doc.note}>{note}</span>
      </div>
      <Button kind="danger-quiet">{reject}</Button>
      <Button kind="secondary">{edit}</Button>
      <Button kind="primary" icon={external ? sendGlyph : undefined}>
        {approve}
      </Button>
    </Card>
  );
}
// One decision bar of the Buttons board: a pill and a title with a note, then Reject, Edit and Approve.
