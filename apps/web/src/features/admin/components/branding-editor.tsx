"use client";

import { useState } from "react";

import { BannerGround } from "@/components/feedback/banner-ground";
import { ViewOnlyBanner } from "@/components/feedback/view-only-banner";
import { useZoneClock } from "@/lib/reads";

import { useBrandingForm } from "../hooks/use-branding-form";
import { useBrandingSave } from "../hooks/use-branding-save";
import { useLogoChoice } from "../hooks/use-logo-choice";
import { useLogoRemove } from "../hooks/use-logo-remove";
import type { BrandingBanner as Shown } from "../lib/branding-failure";
import { viewOnlyLine } from "../lib/branding-text";
import type { BrandingWords } from "../lib/branding-words";
import type { Branding } from "../schemas/branding-schema";
import type { BrandingStore } from "../store/branding-store";
import { BrandingBanner } from "./branding-banner";
import { BrandingForm } from "./branding-form";
import { BrandingPreview } from "./branding-preview";

type BrandingEditorProps = {
  workspaceId: string;
  branding: Branding;
  store: BrandingStore;
  words: BrandingWords;
};

export function BrandingEditor(props: BrandingEditorProps) {
  const { workspaceId, branding, store, words } = props;
  const clock = useZoneClock(workspaceId);
  const [banner, setBanner] = useState<Shown | null>(null);
  const logo = useLogoChoice(words);
  const api = useBrandingForm(branding.display_name, logo.ready !== null);
  const context = { store, workspaceId, words, setBanner };
  const save = useBrandingSave({ ...context, api, logo });
  const remove = useLogoRemove(context);
  const viewOnly = viewOnlyLine(branding, words);
  const editable = viewOnly === null && !banner?.locked;
  const name = api.name.trim() || branding.display_name;
  return (
    <>
      {viewOnly ? (
        <BannerGround>
          <ViewOnlyBanner lead={words.viewOnly.lead}>{viewOnly}</ViewOnlyBanner>
        </BannerGround>
      ) : null}
      {banner ? <BrandingBanner banner={banner} /> : null}
      <BrandingForm
        {...{ branding, editable, words, api, save, logo, remove }}
        zone={clock.zone}
      />
      <BrandingPreview
        name={name}
        logoSrc={logo.ready?.url ?? branding.logo_url}
        unsaved={api.dirty}
        clock={clock}
        words={words.preview}
      />
    </>
  );
}
// J20's body (J20 §4, §8): the view-only or save banner, the "On reports" card, and the report preview following the draft.
