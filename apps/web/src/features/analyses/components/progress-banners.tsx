"use client";

import { BannerGround } from "@/components/feedback/banner-ground";
import { Banner } from "@/components/ui/banner";
import {
  circleCheckGlyph,
  circleXGlyph,
  clockGlyph,
  infoGlyph,
  triangleAlertGlyph,
} from "@/components/ui/icons";
import type { ZoneClock } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";
import { useCan } from "@/lib/session";

import { STOPPING_ID } from "../hooks/use-run-commands";
import { bannerOf } from "../lib/progress-banner";
import type { ProgressWords } from "../lib/progress-words";
import type { Run } from "../schemas/run-schema";
import { RunBannerAction } from "./run-banner-action";

type ProgressBannersProps = {
  workspaceId: string;
  run: Run;
  clock: ZoneClock;
  words: ProgressWords;
};

const LOOK = {
  done: { tone: "success", icon: circleCheckGlyph },
  failed: { tone: "critical", icon: circleXGlyph },
  stopping: { tone: "info", icon: clockGlyph },
  cancelled: { tone: "info", icon: infoGlyph },
  replaced: { tone: "info", icon: infoGlyph },
  partial: { tone: "warning", icon: triangleAlertGlyph },
} as const;

export function ProgressBanners(props: ProgressBannersProps) {
  const { workspaceId, run, clock, words } = props;
  const mayStart = useCan("analyses.run");
  const startNew = hrefFor("analyses.start", { workspaceId }, { run: run.id });
  const later = run.superseded_by
    ? hrefFor("analyses.results", { workspaceId, runId: run.superseded_by })
    : null;
  const fresh = {
    href: startNew,
    label: words.banners.startNew,
    reason: mayStart ? undefined : words.access.start,
  };
  const actions = {
    failed: fresh,
    cancelled: fresh,
    replaced: later ? { href: later, label: words.banners.openLater } : null,
  } as const;
  return bannerOf(run, clock, words).map(({ kind, lead, body }) => {
    const action =
      kind in actions ? actions[kind as keyof typeof actions] : null;
    return (
      <BannerGround key={kind}>
        <Banner
          {...LOOK[kind]}
          role={kind === "failed" ? "alert" : undefined}
          id={kind === "stopping" ? STOPPING_ID : undefined}
          tabIndex={kind === "stopping" ? -1 : undefined}
        >
          {lead ? <strong className="font-semibold">{lead} </strong> : null}
          {body}
          {action ? <RunBannerAction {...action} /> : null}
        </Banner>
      </BannerGround>
    );
  });
}
// E5's banner slot (E5 §8): finished, failed, stopping, cancelled, replaced and partial, each with its words and its action.
