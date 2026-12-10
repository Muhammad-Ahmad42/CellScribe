import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

import { AuthFooter } from "@/components/layout/auth-footer";
import { AuthShell } from "@/components/layout/auth-shell";

export default async function AuthLayout({
  children,
}: {
  children: ReactNode;
}) {
  const auth = await getTranslations("auth.footer");
  const footer = {
    invitationOnly: auth("invitationOnly"),
    serviceStatus: auth("serviceStatus"),
    privacy: auth("privacy"),
  };
  return (
    <AuthShell ground={false} footer={<AuthFooter words={footer} />}>
      {children}
    </AuthShell>
  );
}
// The sign-in pages' layout (06 §3.1): A1 to A7 in the card layout with A1's footer row, on the root layout's one ground.
