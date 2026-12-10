"use client";

import {
  fillWords,
  type PartErrorWords,
} from "@/components/feedback/access-words";
import { AuthCard } from "@/components/layout/auth-card";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { circleAlertGlyph, infoGlyph } from "@/components/ui/icons";

import { useHeadingFocus } from "../hooks/use-heading-focus";
import { useHydrated } from "../hooks/use-hydrated";
import { useSessionExpired } from "../hooks/use-session-expired";
import type { ExpiredWords } from "../lib/expired-words";
import { ExpiredPageRow } from "./expired-page-row";

type ExpiredCardProps = {
  words: ExpiredWords;
  access: Pick<PartErrorWords, "reference">;
  returnTo: string | null;
  pageTitle: string | null;
};

export function ExpiredCard({
  words,
  access,
  returnTo,
  pageTitle,
}: ExpiredCardProps) {
  const c = useSessionExpired(returnTo);
  const hydrated = useHydrated();
  const ref = useHeadingFocus(c.reason, c.shown);
  if (!c.shown) return null;
  const failed = c.start === "failed";
  return (
    <div ref={ref} className="contents">
      <AuthCard
        title={words.title}
        description={words[c.reason]}
        banner={
          failed ? (
            <Banner tone="critical" icon={circleAlertGlyph} role="alert">
              <strong className="block font-semibold">
                {words.errorTitle}
              </strong>
              {words.errorLine}
              {c.traceId ? (
                <span className="block font-mono text-meta">
                  {fillWords(access.reference, { traceId: c.traceId })}
                </span>
              ) : null}
            </Banner>
          ) : null
        }
      >
        {returnTo ? (
          <ExpiredPageRow
            label={words.pageLabel}
            title={pageTitle}
            address={returnTo}
          />
        ) : null}
        <Banner tone="info" icon={infoGlyph} compact>
          {words.draft}
        </Banner>
        <div className="flex flex-col gap-2">
          <Button
            kind="primary"
            size="lg"
            touch
            block
            loading={c.start === "starting"}
            disabled={!hydrated}
            onClick={() => void c.signInAgain()}
          >
            {words.action}
          </Button>
          {returnTo ? (
            <p className="text-center text-meta text-text-muted">
              {words.help}
            </p>
          ) : null}
        </div>
      </AuthCard>
    </div>
  );
}
// A6's card (A6 §4, §8): the reason, the page you were on, the draft note, Sign in again, and the error banner when it can't start.
