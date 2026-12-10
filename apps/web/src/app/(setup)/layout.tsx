import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

import { AuthFooter } from "@/components/layout/auth-footer";
import { AuthShell } from "@/components/layout/auth-shell";

export default async function SetupLayout({
  children,
}: {
  children: ReactNode;
}) {
  const auth = await getTranslations("auth.footer");
  const words = {
    serviceStatus: auth("serviceStatus"),
    privacy: auth("privacy"),
  };
  return (
    <AuthShell ground={false} footer={<AuthFooter words={words} />}>
      {children}
    </AuthShell>
  );
}
// The first-time setup pages' layout (06 §3.1): B1 to B4 in the card layout with A1's footer links, on the root layout's one ground.
