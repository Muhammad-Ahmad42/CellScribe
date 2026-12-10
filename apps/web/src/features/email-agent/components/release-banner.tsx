"use client";

import type { Ref } from "react";

import { Banner } from "@/components/ui/banner";
import { hrefFor } from "@/lib/navigation";
import { useCan } from "@/lib/session";
import { mergeClasses } from "@/lib/styling/variants";

import type { BannerForm } from "../lib/reply-banner";
import type { ReplyWords } from "../lib/reply-words";
import { BannerLink } from "./banner-link";
import { TimedText } from "./timed-text";

type ReleaseBannerProps = {
  form: BannerForm;
  words: ReplyWords;
  zone: string;
  workspaceId: string;
  ref?: Ref<HTMLDivElement>;
};

export function ReleaseBanner(props: ReleaseBannerProps) {
  const { form, words, zone, workspaceId, ref } = props;
  const canQueue = useCan("jobs.read");
  const timed = { zone, name: words.release.timeName };
  return (
    <div
      ref={ref}
      tabIndex={-1}
      className={mergeClasses(
        "rounded-md outline-none",
        form.queue && "bg-panel panel-backdrop",
      )}
    >
      <Banner
        tone={form.tone}
        icon={form.icon}
        nudge={form.tone === "success" ? "phone" : "always"}
        role="status"
        className="items-center max-tablet:items-start"
      >
        <span className="font-semibold">
          <TimedText line={form.lead} {...timed} />
        </span>{" "}
        <TimedText line={form.rest} {...timed} />
        {form.queue && canQueue ? (
          <BannerLink href={hrefFor("emailAgent.jobs", { workspaceId })}>
            {words.banner.openQueue}
          </BannerLink>
        ) : null}
      </Banner>
    </div>
  );
}
// F5's release banner (F5 §4.1, §8), focused after a decision; the one with a link stands on a panel, so it reads over the image.
