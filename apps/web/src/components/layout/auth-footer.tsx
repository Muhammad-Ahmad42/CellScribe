"use client";

import { TOUCH_AREA } from "@/components/ui/touch-target";
import { usePublicSettings } from "@/lib/session";

export interface AuthFooterWords {
  invitationOnly?: string;
  serviceStatus: string;
  privacy: string;
}

const LINK = `${TOUCH_AREA} rounded-sm text-text-muted underline focus-visible:focus-ring`;

export function AuthFooter({ words }: { words: AuthFooterWords }) {
  const { statusUrl, privacyUrl } = usePublicSettings();
  return (
    <>
      {words.invitationOnly ? (
        <span className="text-center">{words.invitationOnly}</span>
      ) : null}
      {statusUrl ? (
        <a href={statusUrl} className={LINK}>
          {words.serviceStatus}
        </a>
      ) : null}
      {privacyUrl ? (
        <a href={privacyUrl} className={LINK}>
          {words.privacy}
        </a>
      ) : null}
    </>
  );
}
// A1's footer items (A1 §4, §8; A1-Q1) for AuthShell: the invitation line where given (not on B1 to B4), Service status and Privacy.
