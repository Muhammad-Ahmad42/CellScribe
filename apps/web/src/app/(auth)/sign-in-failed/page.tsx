import { getTranslations } from "next-intl/server";

import { routeMetadata } from "@/components/layout/route-stub";
import { FailedCard, failedWords } from "@/features/account";

export function generateMetadata() {
  return routeMetadata("auth.signInFailed");
}

type Query = Promise<{
  reason?: string | string[];
  reference?: string | string[];
}>;

const single = (value: string | string[] | undefined) =>
  typeof value === "string" ? value : undefined;

export default async function AuthSignInFailedPage({
  searchParams,
}: {
  searchParams: Query;
}) {
  const { reason, reference } = await searchParams;
  const auth = await getTranslations("auth");
  return (
    <FailedCard
      words={failedWords((key) => auth.raw(key))}
      reason={single(reason)}
      reference={single(reference)}
    />
  );
}
// The Sign-in failed route (A7): its words and the two query values, for a card that shows only fixed copy and a well-formed code.
