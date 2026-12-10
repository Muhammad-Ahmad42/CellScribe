"use client";

import type { Ref } from "react";

import { Banner } from "@/components/ui/banner";
import { hrefFor } from "@/lib/navigation";
import { useCan } from "@/lib/session";
import { mergeClasses } from "@/lib/styling/variants";

import type { RunBannerForm } from "../lib/run-banner";
import type { RunWords } from "../lib/run-words";
import { BannerLink } from "./banner-link";
import { TimedText } from "./timed-text";

type EmailRunBannerProps = {
  form: RunBannerForm;
  words: RunWords;
  zone: string;
  workspaceId: string;
  analysisHref: string | null;
  ref?: Ref<HTMLDivElement>;
};

export function EmailRunBanner(props: EmailRunBannerProps) {
  const { form, words, zone, workspaceId, analysisHref, ref } = props;
  const canQueue = useCan("jobs.read");
  const timed = { zone, name: words.header.timeName };
  const alert = form.tone === "critical";
  return (
    <div
      ref={ref}
      tabIndex={-1}
      className={mergeClasses(
        "rounded-md outline-none",
        form.link && "bg-panel panel-backdrop",
      )}
    >
      <Banner
        tone={form.tone}
        icon={form.icon}
        nudge={form.tone === "success" ? "phone" : "always"}
        role={alert ? "alert" : "status"}
        className="items-center max-tablet:items-start"
      >
        <span className="font-semibold">
          <TimedText line={form.lead} {...timed} />
        </span>{" "}
        <TimedText line={form.rest} {...timed} />
        {form.link === "queue" && canQueue ? (
          <BannerLink href={hrefFor("emailAgent.jobs", { workspaceId })}>
            {words.banner.openQueue}
          </BannerLink>
        ) : null}
        {form.link === "analysis" && analysisHref ? (
          <BannerLink href={analysisHref}>
            {words.banner.openAnalysis}
          </BannerLink>
        ) : null}
      </Banner>
    </div>
  );
}
// F3's outcome banner (F3 §8): the lead in bold, the rest, and its link; focused after a decision, an alert when the run failed.
