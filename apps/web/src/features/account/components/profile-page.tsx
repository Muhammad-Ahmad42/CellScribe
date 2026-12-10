"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import { PageHeader } from "@/components/layout/page-header";

import { useHeadingFocus } from "../hooks/use-heading-focus";
import { usePasswordChange } from "../hooks/use-password-change";
import { usePasswordReturn } from "../hooks/use-password-return";
import { useProfile } from "../hooks/use-profile";
import type { ProfileWords } from "../lib/profile-words";
import { ProfileAppearanceCard } from "./profile-appearance-card";
import { ProfileBanner } from "./profile-banner";
import { ProfileDetails } from "./profile-details";
import { ProfileSignInCard } from "./profile-sign-in-card";
import { ProfileSkeleton } from "./profile-skeleton";

export type ProfilePageProps = { words: ProfileWords; access: AccessWords };

export function ProfilePage({ words, access }: ProfilePageProps) {
  const { resource, retry, store } = useProfile();
  const password = usePasswordChange();
  const returned = usePasswordReturn(words);
  const ref = useHeadingFocus(returned ? "returned" : "opened", returned);
  const user = resource.data;
  return (
    <div ref={ref} className="flex min-w-0 flex-col gap-page-region">
      <PageHeader title={words.title} description={words.line} />
      {password.failed ? (
        <ProfileBanner message={words.banners.passwordFailed} />
      ) : null}
      {user ? (
        <ProfileDetails user={user} store={store} words={words} />
      ) : resource.status === "error" ? (
        <PartError
          title={words.errorTitle}
          error={resource.error}
          access={access}
          onRetry={retry}
        />
      ) : (
        <ProfileSkeleton heading={words.details.heading} />
      )}
      <ProfileAppearanceCard words={words} />
      <ProfileSignInCard
        words={words}
        opening={password.opening}
        onChange={password.start}
      />
    </div>
  );
}
// J1 Profile (J1 §4, §8): the header, the banner slot, Details or its loading or error, Appearance and How you sign in.
