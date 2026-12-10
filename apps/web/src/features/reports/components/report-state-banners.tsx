"use client";

import Link from "next/link";

import { BannerGround } from "@/components/feedback/banner-ground";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { useCan } from "@/lib/session";

import { bannersOf } from "../lib/report-banner-specs";
import type { PreviewWords } from "../lib/report-preview-words";
import type { ReportRead } from "../schemas/report-schema";

type ReportStateBannersProps = {
  workspaceId: string;
  report: ReportRead;
  zone: string;
  words: PreviewWords["banners"];
};

const ACTION = "-my-1 ms-1 align-baseline";

export function ReportStateBanners({
  workspaceId,
  report,
  zone,
  words,
}: ReportStateBannersProps) {
  const can = {
    approvals: useCan("approvals.read"),
    analyses: useCan("analyses.read"),
    jobs: useCan("jobs.read"),
    loads: useCan("loads.read"),
  };
  const specs = bannersOf(report, { workspaceId, zone, words, can });
  return (
    <>
      {specs.map((spec) => (
        <BannerGround key={spec.key}>
          <Banner tone={spec.tone} icon={spec.icon}>
            {spec.lead ? (
              <>
                <strong className="font-semibold">{spec.lead}</strong>{" "}
              </>
            ) : null}
            {spec.body}
            {spec.link ? (
              <Button asChild kind="tertiary" size="sm" className={ACTION}>
                <Link href={spec.link.href}>{spec.link.label}</Link>
              </Button>
            ) : null}
          </Banner>
        </BannerGround>
      ))}
    </>
  );
}
// G2's banners (G2 §8): the report's state and partial strip in the order of its spec, each link shown only when its capability is held.
