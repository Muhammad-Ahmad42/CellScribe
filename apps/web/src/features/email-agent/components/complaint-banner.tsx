"use client";

import type { ReactNode } from "react";

import { Banner } from "@/components/ui/banner";

import type { ComplaintBannerForm } from "../lib/complaint-banner";
import { TimedText } from "./timed-text";

type ComplaintBannerProps = {
  form: ComplaintBannerForm;
  zone: string;
  timeName: string;
  action?: ReactNode;
};

export function ComplaintBanner(props: ComplaintBannerProps) {
  const { form, zone, timeName, action } = props;
  const timed = { zone, name: timeName };
  return (
    <div className="rounded-md bg-panel panel-backdrop">
      <Banner
        tone={form.tone}
        icon={form.icon}
        role="status"
        className="items-center max-tablet:items-start"
      >
        <span className="font-semibold">
          <TimedText line={form.lead} {...timed} />
        </span>{" "}
        <TimedText line={form.rest} {...timed} />
        {action}
      </Banner>
    </div>
  );
}
// F8's release banner (F8 §4.2): the lead in bold and the rest, on a panel so it reads over the image, and an optional link.
