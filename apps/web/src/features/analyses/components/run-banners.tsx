"use client";

import Link from "next/link";

import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { hrefFor } from "@/lib/navigation";

import type { AnalysesWords } from "../lib/analyses-words";
import type { RunStage } from "../lib/run-view";
import type { Run } from "../schemas/run-schema";
import { BannerGround } from "@/components/feedback/banner-ground";
import { circleXGlyph, clockGlyph, infoGlyph } from "@/components/ui/icons";

type RunBannersProps = {
  workspaceId: string;
  run: Run;
  stage: RunStage;
  words: AnalysesWords["banners"];
};

const ACTION = "-my-1 ms-1 align-baseline";

function linkTo(href: string, label: string, kind: "secondary" | "tertiary") {
  return (
    <Button asChild kind={kind} size="sm" className={ACTION}>
      <Link href={href}>{label}</Link>
    </Button>
  );
}

export function RunBanners({
  workspaceId,
  run,
  stage,
  words,
}: RunBannersProps) {
  const progress = hrefFor("analyses.progress", { workspaceId, runId: run.id });
  if (stage === "running") {
    return (
      <BannerGround>
        <Banner tone="info" icon={clockGlyph}>
          <strong className="font-semibold">{words.runningLead}</strong>{" "}
          {words.running}
          {linkTo(progress, words.seeProgress, "secondary")}
        </Banner>
      </BannerGround>
    );
  }
  if (stage === "failed") {
    return (
      <BannerGround>
        <Banner tone="critical" icon={circleXGlyph}>
          <strong className="font-semibold">{words.failedLead}</strong>{" "}
          {run.failure}
          {linkTo(progress, words.seeFailure, "secondary")}
        </Banner>
      </BannerGround>
    );
  }
  if (stage !== "superseded" || !run.superseded_by) return null;
  const newer = hrefFor("analyses.results", {
    workspaceId,
    runId: run.superseded_by,
  });
  return (
    <BannerGround>
      <Banner tone="info" icon={infoGlyph}>
        <strong className="font-semibold">{words.supersededLead}</strong>{" "}
        {words.superseded}
        {linkTo(newer, words.openNewer, "tertiary")}
      </Banner>
    </BannerGround>
  );
}
// E6's run banners (E6 §8): still running with "See its progress", failed with "See what failed", replaced with "Open the newer analysis".
