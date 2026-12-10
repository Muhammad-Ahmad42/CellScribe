"use client";

import { Banner } from "@/components/ui/banner";
import { triangleAlertGlyph } from "@/components/ui/icons";
import { fillTemplate, formatShortDay } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";
import { useCan } from "@/lib/session";

import type { ReplyWords } from "../lib/reply-words";
import type { Reply } from "../schemas/reply-schema";
import { BannerLink } from "./banner-link";

type PartialBannerProps = {
  partial: NonNullable<Reply["partial"]>;
  words: ReplyWords["partial"];
  workspaceId: string;
};

export function PartialBanner(props: PartialBannerProps) {
  const { partial, words, workspaceId } = props;
  const canHealth = useCan("loads.read");
  const loadId = partial.load_id;
  return (
    <Banner tone="warning" icon={triangleAlertGlyph}>
      <strong className="font-semibold">{words.lead}</strong>{" "}
      {fillTemplate(words.line, {
        loaded: partial.files_loaded,
        expected: partial.files_expected,
        day: formatShortDay(partial.day),
      })}
      {canHealth ? (
        <BannerLink
          href={hrefFor("analyses.dataHealth", { workspaceId, loadId })}
        >
          {words.open}
        </BannerLink>
      ) : null}
    </Banner>
  );
}
// F5's partial-data line (F5 §8): files loaded of expected and the day, in the banner D1, E6 and D4 draw, with "Open data health".
