import { getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { routeMetadata } from "@/components/layout/route-stub";
import { LIMIT_MS } from "@/config/session";
import { ExpiredCard, expiredWords } from "@/features/account";
import { StoreRegistryProvider } from "@/lib/store/store-registry-provider";
import { entryForPath, safeReturnTo, START_PATH } from "@/lib/navigation";
import { fillWords } from "@/components/feedback/access-words";

export function generateMetadata() {
  return routeMetadata("auth.sessionExpired");
}

const HOUR_MS = 60 * 60 * 1000;

export default async function AuthSessionExpiredPage({
  searchParams,
}: {
  searchParams: Promise<{ returnTo?: string | string[] }>;
}) {
  const { returnTo: raw } = await searchParams;
  const checked = typeof raw === "string" ? safeReturnTo(raw) : START_PATH;
  const returnTo = checked === START_PATH ? null : checked;
  const auth = await getTranslations("auth");
  const shell = await getTranslations("shell");
  const access = await readAccessWords();
  const entry = returnTo ? entryForPath(returnTo.split(/[?#]/)[0] ?? "") : null;
  const words = expiredWords((key) => auth.raw(key));
  const hours = String(LIMIT_MS / HOUR_MS);
  return (
    <StoreRegistryProvider scope="expired">
      <ExpiredCard
        words={{ ...words, limit: fillWords(words.limit, { hours }) }}
        access={access}
        returnTo={returnTo}
        pageTitle={entry ? shell(entry.title) : null}
      />
    </StoreRegistryProvider>
  );
}
// The Session expired route (A6): its words, a returnTo kept only when safe, and that page's title from the navigation.
