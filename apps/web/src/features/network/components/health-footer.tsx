"use client";

import { Button } from "@/components/ui/button";
import { chevronDownGlyph } from "@/components/ui/icons";

import type { HealthMoreState } from "../store/network-health-store";

type HealthFooterProps = {
  showing: string;
  more: HealthMoreState;
  hasMore: boolean;
  words: { more: string; moreFailed: string; retry: string };
  onMore: () => void;
};

export function HealthFooter(props: HealthFooterProps) {
  const { showing, more, hasMore, words, onMore } = props;
  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-secondary text-text-muted tabular-nums">
          {showing}
        </span>
        {hasMore ? (
          <Button
            kind="tertiary"
            size="sm"
            loading={more.status === "loading"}
            trailingIcon={chevronDownGlyph}
            onClick={onMore}
          >
            {words.more}
          </Button>
        ) : null}
      </div>
      {more.status === "error" ? (
        <div role="alert" className="flex items-center gap-2 text-secondary">
          {words.moreFailed}
          <Button kind="tertiary" size="sm" onClick={onMore}>
            {words.retry}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
// A list's footer (D6 §4, §7): "Showing {shown} of {total}", "Show more", and the inline "Couldn't load more." with Retry.
