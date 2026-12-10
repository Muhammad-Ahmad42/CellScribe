import { getTranslations } from "next-intl/server";

import { AuthFooter } from "@/components/layout/auth-footer";
import { AuthShell } from "@/components/layout/auth-shell";

import { PageNotFound } from "./page-not-found";
import { readAccessWords } from "./read-access-words";

type NotFoundPageProps = { form?: "frame" | "card" };

export async function NotFoundPage({ form = "frame" }: NotFoundPageProps) {
  const words = await readAccessWords();
  if (form === "frame") return <PageNotFound words={words} />;
  const auth = await getTranslations("auth.footer");
  const footer = {
    invitationOnly: auth("invitationOnly"),
    serviceStatus: auth("serviceStatus"),
    privacy: auth("privacy"),
  };
  return (
    <AuthShell ground={false} footer={<AuthFooter words={footer} />}>
      <PageNotFound words={words} form="card" />
    </AuthShell>
  );
}
// A9 for not-found.tsx (06 Q23): inside the frame under a layout, or in the sign-in card layout with A1's footer at the root.
