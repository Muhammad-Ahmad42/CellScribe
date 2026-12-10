import { fillWords, pairText } from "../lib/format-figures";
import type { SharedWords } from "../lib/worklist-words";
import { MissingFigure } from "./missing-figure";

type NowVsNormalProps = {
  value: number | null;
  normal: number | null;
  unit: string;
  missingReason: string | null;
  words: SharedWords;
  plain?: boolean;
};

export function NowVsNormal(props: NowVsNormalProps) {
  const { value, normal, unit, missingReason, words, plain } = props;
  if (value === null || normal === null) {
    return <MissingFigure reason={missingReason} words={words} plain={plain} />;
  }
  const [now, usual] = pairText(value, normal, unit);
  return (
    <>
      {now}{" "}
      <span className="whitespace-nowrap text-text-muted">
        {fillWords(words.vs, { normal: usual })}
      </span>
    </>
  );
}
// A row's "51.5% vs 74.5%" (D1, E6): the word unit after the first figure only; a missing figure is a dash with its reason.
