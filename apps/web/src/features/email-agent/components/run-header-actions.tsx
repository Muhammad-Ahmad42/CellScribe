"use client";

import Link from "next/link";

import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { chevronRightGlyph, rotateCwGlyph } from "@/components/ui/icons";
import { fillTemplate, formatEither } from "@/lib/format";
import { useCan } from "@/lib/session";

import { analysisLink } from "../lib/run-analysis";
import type { RunWords } from "../lib/run-words";
import type { AgentRun } from "../schemas/agent-run-schema";

type RunHeaderActionsProps = {
  run: AgentRun;
  words: RunWords;
  needsRoles: string;
  workspaceId: string;
  rerunning: boolean;
  onRerun: () => void;
};

function reasonOf(held: AgentRun["withheld_actions"][number], needs: string) {
  if (!held.required_roles.length) return held.reason;
  return fillTemplate(needs, { roles: formatEither(held.required_roles) });
}

export function RunHeaderActions(props: RunHeaderActionsProps) {
  const { run, words, workspaceId, rerunning, onRerun } = props;
  const canAnalyses = useCan("analyses.read");
  const again = run.allowed_actions.includes("rerun");
  const held = run.withheld_actions.find(({ action }) => action === "rerun");
  const link = analysisLink(run, workspaceId, words);
  return (
    <>
      {again || held ? (
        <ActionButton
          kind="secondary"
          icon={rotateCwGlyph}
          allowed={again}
          reason={held ? reasonOf(held, props.needsRoles) : undefined}
          loading={rerunning}
          onClick={onRerun}
        >
          {words.header.rerun}
        </ActionButton>
      ) : null}
      {link && canAnalyses ? (
        <Button asChild kind="tertiary">
          <Link
            href={link.href}
            aria-label={fillTemplate(words.header.openAnalysisName, {
              label: link.label,
            })}
          >
            {words.header.openAnalysis}
            <Icon glyph={chevronRightGlyph} />
          </Link>
        </Button>
      ) : link ? (
        <ActionButton
          allowed={false}
          reason={words.header.noAnalysis}
          kind="tertiary"
          trailingIcon={chevronRightGlyph}
        >
          {words.header.openAnalysis}
        </ActionButton>
      ) : null}
    </>
  );
}
// F3's header buttons (F3 §7): "Run again" while allowed, disabled with its roles when withheld, and "Open the analysis" with its label.
