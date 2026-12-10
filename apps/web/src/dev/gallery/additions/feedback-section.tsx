import { getTranslations } from "next-intl/server";

import { FeedbackDemo } from "./feedback-demo";

const KEYS = [
  "loading",
  "loadingHeading",
  "emptyLabel",
  "emptyTitle",
  "emptyText",
  "emptyAction",
  "errorLabel",
  "errorTitle",
  "errorText",
  "errorRetry",
  "trace",
  "thinLabel",
  "thinTitle",
  "thinText",
  "thinAction",
  "staleLead",
  "staleText",
  "viewLead",
  "viewText",
] as const;

export async function FeedbackSection() {
  const t = await getTranslations("gallery.additions.feedback");
  const words = Object.fromEntries(KEYS.map((key) => [key, t(key)])) as Record<
    (typeof KEYS)[number],
    string
  >;
  return <FeedbackDemo words={words} />;
}
// The additions page's feedback group: stale and view-only banners, then loading, empty, error and not-enough-data cards.
