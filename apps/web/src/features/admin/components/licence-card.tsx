import type { Ref } from "react";

import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";

import type { LicenceWords } from "../lib/licence-words";
import type { Licence } from "../schemas/licence-schema";
import { LicenceEmpty } from "./licence-empty";
import { LicenceRows } from "./licence-rows";

export const LICENCE_HEAD_ID = "licence-in-force";

type LicenceCardProps = {
  licence: Licence | null;
  words: LicenceWords;
  zone: string;
  headRef: Ref<HTMLSpanElement>;
  canUpload: boolean;
  onChoose: () => void;
};

export function LicenceCard(props: LicenceCardProps) {
  const { licence, words, zone, headRef, canUpload, onChoose } = props;
  const title = (
    <span id={LICENCE_HEAD_ID} ref={headRef} tabIndex={-1}>
      {words.card.title}
    </span>
  );
  return (
    <Card asChild padding="screen" className="flex flex-col gap-card-tight">
      <section aria-labelledby={LICENCE_HEAD_ID}>
        <CardHead title={title} />
        {licence ? (
          <LicenceRows {...{ licence, words, zone }} />
        ) : (
          <LicenceEmpty {...{ words, canUpload, onChoose }} />
        )}
      </section>
    </Card>
  );
}
// J19's Licence in force card (J19 §4, §8): the rows, or "No licence file"; its heading takes focus after an install.
