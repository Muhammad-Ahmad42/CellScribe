"use client";

import Link from "next/link";

import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { type ZoneClock } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";

import { crumbOfRun, metaOfRun, titleOfRun } from "../lib/progress-view";
import type { ProgressWords } from "../lib/progress-words";
import { stateLook } from "../lib/run-state-look";
import type { Run } from "../schemas/run-schema";
import { CancelRun } from "./cancel-run";
import { RunStatePill } from "./run-state-pill";
import { ZoneLine } from "./zone-line";

type ProgressHeaderProps = {
  workspaceId: string;
  run: Run;
  listLabel: string;
  clock: ZoneClock;
  words: ProgressWords;
  onCancel: () => void;
};

export function ProgressHeader(props: ProgressHeaderProps) {
  const { workspaceId, run, listLabel, clock, words } = props;
  const look = stateLook(run.state);
  const list = {
    label: listLabel,
    href: hrefFor("analyses.list", { workspaceId }),
  };
  const results = hrefFor("analyses.results", { workspaceId, runId: run.id });
  return (
    <PageHeader
      crumbs={
        <Breadcrumbs
          label={words.crumbs}
          items={[list, { label: crumbOfRun(run, words) }]}
          link={Link}
        />
      }
      title={titleOfRun(run, words)}
      marks={<RunStatePill look={look} word={words.pills[look.key]} />}
      description={
        <ZoneLine
          clock={clock}
          tip={words.labels.zoneTip}
          hidden={words.labels.zoneHidden}
        >
          {metaOfRun(run, clock, words)}
        </ZoneLine>
      }
      actions={
        run.state === "done" ? (
          <Button asChild kind="primary" className="max-tablet:w-full">
            <Link href={results}>{words.results}</Link>
          </Button>
        ) : (
          <CancelRun run={run} words={words} onCancel={props.onCancel} />
        )
      }
      className="max-tablet:[&>div:last-child>div:last-child]:w-full"
    />
  );
}
// E5's header (E5 §4): crumbs, "Analysis progress · {day}" with its pill, the meta line, and Cancel or "Open the results".
