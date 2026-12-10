"use client";

import { useRef } from "react";

import { useLicenceChoice } from "../hooks/use-licence-choice";
import {
  LICENCE_DROP_ID,
  useLicenceInstall,
} from "../hooks/use-licence-install";
import { bannerOf } from "../lib/licence-view";
import type { LicenceWords } from "../lib/licence-words";
import type { LicenceRead } from "../schemas/licence-schema";
import type { LicenceStore } from "../store/licence-store";
import { LicenceBanner } from "./licence-banner";
import { LicenceCard } from "./licence-card";
import { LicenceFeaturesCard } from "./licence-features-card";
import { LicenceSideCard } from "./licence-side-card";
import { LicenceUploadCard } from "./licence-upload-card";

export type LicenceBodyProps = {
  read: LicenceRead;
  words: LicenceWords;
  store: LicenceStore;
  organisationId: string;
  zone: string;
  canSeeUsage: boolean;
};

const chooseFile = () =>
  document.querySelector<HTMLElement>(`#${LICENCE_DROP_ID} button`)?.click();

export function LicenceBody(props: LicenceBodyProps) {
  const { read, words, store, organisationId, zone, canSeeUsage } = props;
  const { licence } = read;
  const head = useRef<HTMLSpanElement>(null);
  const canUpload = read.allowed_actions.includes("upload");
  const choice = useLicenceChoice(words);
  const focusHead = () => requestAnimationFrame(() => head.current?.focus());
  const install = useLicenceInstall({
    ...{ store, organisationId, words, zone, choice },
    onInstalled: focusHead,
  });
  const banner = licence ? bannerOf(licence, words.banners, zone) : null;
  return (
    <>
      {banner ? <LicenceBanner banner={banner} /> : null}
      <div className="flex flex-wrap items-start gap-page-region">
        <div className="flex min-w-0 grow-2 basis-split-main flex-col gap-page-region">
          <LicenceCard
            {...{ licence, words, zone, canUpload }}
            headRef={head}
            onChoose={chooseFile}
          />
          {licence ? <LicenceFeaturesCard {...{ licence, words }} /> : null}
          <LicenceUploadCard {...{ words, canUpload, choice, install }} />
        </div>
        <div className="min-w-0 grow basis-split-side wide:max-w-list-side-wide">
          <LicenceSideCard
            words={words.side}
            {...{ organisationId, canSeeUsage }}
          />
        </div>
      </div>
    </>
  );
}
// J19's body (J19 §4): the banner for an expiring, grace or read-only licence, then the three cards beside the side card.
