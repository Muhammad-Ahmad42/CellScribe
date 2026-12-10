import { Banner } from "@/components/ui/banner";
import { circleAlertGlyph } from "@/components/ui/icons";

import type { SignInStatus } from "../lib/sign-in-next";
import type { SignInWords } from "../lib/sign-in-words";

type SignInBannerProps = { status: SignInStatus; words: SignInWords };

export function SignInBanner({ status, words }: SignInBannerProps) {
  if (status !== "wrong_credentials" && status !== "unavailable") return null;
  return (
    <Banner tone="critical" icon={circleAlertGlyph} role="alert">
      {status === "unavailable" ? words.unavailable : words.wrongCredentials}
    </Banner>
  );
}
// A1's error banner (A1 §8): the wrong-password or unavailable line in a critical Banner with role alert, between the head and the form.
