"use client";

import { BannerGround } from "@/components/feedback/banner-ground";
import { ViewOnlyBanner } from "@/components/feedback/view-only-banner";
import { Banner } from "@/components/ui/banner";
import { triangleAlertGlyph } from "@/components/ui/icons";

import type { ActionLibraryWords } from "../lib/action-library-words";

type BannersProps = {
  viewOnly: boolean;
  conflict: boolean;
  words: ActionLibraryWords;
};

export function ActionLibraryBanners({
  viewOnly,
  conflict,
  words,
}: BannersProps) {
  return (
    <>
      {viewOnly ? (
        <BannerGround>
          <ViewOnlyBanner lead={words.viewOnly.lead}>
            {words.viewOnly.line}
          </ViewOnlyBanner>
        </BannerGround>
      ) : null}
      {conflict ? (
        <BannerGround>
          <Banner tone="warning" icon={triangleAlertGlyph}>
            <strong className="font-semibold">{words.conflict.lead}</strong>{" "}
            {words.conflict.line}
          </Banner>
        </BannerGround>
      ) : null}
    </>
  );
}
// J13's banner slot (J13 §8): "View only." without manage, and the conflict banner after a 412 with the input kept.
