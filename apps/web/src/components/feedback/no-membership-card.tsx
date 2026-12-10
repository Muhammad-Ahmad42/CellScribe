"use client";

import { useRef } from "react";

import { Card } from "@/components/ui/card";

import { type AccessWords, fillWords } from "./access-words";
import { NoPermission } from "./no-permission";
import { useInPlacePage } from "./use-in-place-page";

type NoMembershipCardProps = {
  words: AccessWords;
  admin?: string;
  onSignOut: () => void;
};

export function NoMembershipCard({
  words,
  admin,
  onSignOut,
}: NoMembershipCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  useInPlacePage(ref, words.documents.accessDenied);
  const { noMembership } = words.denied;
  return (
    <div ref={ref} className="flex w-full justify-center">
      <Card className="w-full max-w-sign-in-card p-8">
        <NoPermission
          title={noMembership.title}
          description={noMembership.description}
          adminLine={
            admin
              ? fillWords(noMembership.admin, { admin })
              : noMembership.noAdmin
          }
          secondaryLabel={words.signOut}
          onSecondary={onSignOut}
        />
      </Card>
    </div>
  );
}
// A8 at / with no membership (A8 §4, §8): not in a workspace yet, whom to ask, and Sign out, in the card layout.
