"use client";

import { useProfileForm } from "../hooks/use-profile-form";
import { useProfileSave } from "../hooks/use-profile-save";
import type { ProfileWords } from "../lib/profile-words";
import type { ProfileUser } from "../schemas/profile-schema";
import type { ProfileStore } from "../store/profile-store";
import { ProfileBanner } from "./profile-banner";
import { ProfileCard } from "./profile-card";
import { ProfileForm } from "./profile-form";

type ProfileDetailsProps = {
  user: ProfileUser;
  store: ProfileStore;
  words: ProfileWords;
};

export function ProfileDetails({ user, store, words }: ProfileDetailsProps) {
  const api = useProfileForm(user.display_name);
  const save = useProfileSave({ store, words, api });
  return (
    <>
      {save.banner ? <ProfileBanner message={save.banner.message} /> : null}
      <ProfileCard title={words.details.heading}>
        <ProfileForm email={user.email} words={words} api={api} save={save} />
      </ProfileCard>
    </>
  );
}
// J1's details (J1 §4): the save's banner above the card, then the Details card with the form.
