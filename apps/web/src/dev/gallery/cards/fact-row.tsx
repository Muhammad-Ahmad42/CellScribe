import { getTranslations } from "next-intl/server";

type FactRowProps = { fact: "figure" | "kpi" | "day" | "source" };

export async function FactRow({ fact }: FactRowProps) {
  const t = await getTranslations("gallery.cards.note.facts");
  return (
    <>
      <span className="text-text-muted">{t(fact)}</span>
      <span className={fact === "figure" ? "font-semibold" : ""}>
        {t.rich(`${fact}Value`, {
          mono: (chunks) => <span className="font-mono">{chunks}</span>,
        })}
      </span>
    </>
  );
}
// One fact of the Note card's glass box: a muted name and its value.
