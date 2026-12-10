import { getTranslations } from "next-intl/server";

import { StateCardsView } from "./state-cards-view";

const WORDS = ["label", "heading", "note", "action"] as const;

export async function StateCards() {
  const t = await getTranslations("gallery.cards.states");
  const words = (group: "empty" | "error" | "short") => ({
    label: t(`${group}.${WORDS[0]}`),
    heading: t(`${group}.${WORDS[1]}`),
    note: t(`${group}.${WORDS[2]}`),
    action: t(`${group}.${WORDS[3]}`),
  });
  return (
    <StateCardsView
      loading={{ label: t("loading.label"), status: t("loading.status") }}
      empty={words("empty")}
      error={words("error")}
      short={words("short")}
    />
  );
}
// The Cards board's four states: the words from the messages, handed to the client view.
