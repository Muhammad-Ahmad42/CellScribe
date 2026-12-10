"use client";

import { Button } from "@/components/ui/button";
import { lockGlyph } from "@/components/ui/icons";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

import type { ProfileWords } from "../lib/profile-words";
import { ProfileCard } from "./profile-card";
import { ProfileSettingRow } from "./profile-setting-row";

type ProfileSignInCardProps = {
  words: ProfileWords;
  opening: boolean;
  onChange: () => void;
};

export function ProfileSignInCard({
  words,
  opening,
  onChange,
}: ProfileSignInCardProps) {
  const text = words.signIn;
  return (
    <ProfileCard title={text.heading}>
      <ProfileSettingRow
        label={text.password}
        help={text.passwordLine}
        control={({ helpId }) => (
          <Button
            icon={lockGlyph}
            loading={opening}
            aria-describedby={helpId}
            className="max-tablet:w-full"
            onClick={onChange}
          >
            {text.change}
          </Button>
        )}
      />
      <VisuallyHidden role="status">
        {opening ? text.opening : null}
      </VisuallyHidden>
    </ProfileCard>
  );
}
// J1's "How you sign in" card (J1 §4, ADR 0010): the password line and "Change password", which opens Keycloak's page.
