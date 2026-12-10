import { getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";

import { AuthShell } from "./auth-shell";
import { StartRedirect } from "./start-redirect";

export async function StartPage() {
  const shell = await getTranslations("shell");
  const auth = await getTranslations("auth");
  return (
    <AuthShell ground={false}>
      <StartRedirect
        words={await readAccessWords()}
        signOutFailed={shell("frame.signOutFailed")}
        arrival={{
          joined: String(auth.raw("invitation.joined")),
          passwordSaved: auth("reset.saved"),
        }}
      />
    </AuthShell>
  );
}
// The page at / (06 §3.3) in the card layout of sign-in and setup, while it finds the person's start page.
