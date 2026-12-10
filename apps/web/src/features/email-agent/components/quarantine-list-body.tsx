import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { chevronDownGlyph } from "@/components/ui/icons";
import type { ZoneClock } from "@/lib/format";
import type { Resource } from "@/lib/store";

import type { QuarantineWords } from "../lib/quarantine-words";
import type { MoreState } from "../store/emails-store";
import type { HeldList } from "../store/quarantine-store";
import { HeldEmailCard } from "./held-email-card";
import { HeldCardsSkeleton } from "./quarantine-skeleton";

type QuarantineListBodyProps = {
  words: QuarantineWords;
  access: AccessWords;
  clock: ZoneClock;
  resource: Resource<HeldList>;
  more: MoreState;
  selected: string | null;
  onSelect: (id: string) => void;
  onRetry: () => void;
  onMore: () => void;
};

export function QuarantineListBody(props: QuarantineListBodyProps) {
  const { words, access, clock, resource, more, selected } = props;
  if (resource.status === "error") {
    return (
      <PartError
        title={words.error}
        error={resource.error}
        access={access}
        onRetry={props.onRetry}
      />
    );
  }
  if (!resource.data) return <HeldCardsSkeleton />;
  if (resource.status === "empty") {
    return (
      <Card className="flex flex-col items-start gap-2">
        <span className="font-semibold">{words.empty.title}</span>
        <span className="text-meta text-text-muted">{words.empty.line}</span>
      </Card>
    );
  }
  return (
    <>
      {resource.data.items.map((item) => (
        <HeldEmailCard
          key={item.id}
          item={item}
          words={words}
          zone={clock.zone}
          now={clock.now}
          selected={item.id === selected}
          onSelect={props.onSelect}
        />
      ))}
      {resource.data.nextCursor ? (
        <div className="-ms-3">
          <Button
            kind="tertiary"
            size="sm"
            loading={more.status === "loading"}
            trailingIcon={chevronDownGlyph}
            onClick={props.onMore}
          >
            {words.foot.more}
          </Button>
        </div>
      ) : null}
    </>
  );
}
// The list under F7's head (F7 §8): the cards loading, the error with Retry, the empty line, or the cards with "Show more held emails".
