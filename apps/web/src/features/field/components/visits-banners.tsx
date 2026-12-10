import { Banner } from "@/components/ui/banner";
import { triangleAlertGlyph } from "@/components/ui/icons";

import type { VisitsFormWords } from "../lib/visits-form-words";
import type { VisitsWords } from "../lib/visits-words";

type VisitsBannersProps = {
  words: VisitsWords;
  formWords: VisitsFormWords;
  changed: boolean;
  changeClosed: boolean;
};

export function VisitsBanners(props: VisitsBannersProps) {
  const { words, formWords, changed, changeClosed } = props;
  if (!changed && !changeClosed) return null;
  return (
    <div className="flex flex-col gap-3">
      {changeClosed ? (
        <Banner tone="warning" icon={triangleAlertGlyph} role="status">
          <strong>{formWords.changeClosed.lead}</strong>{" "}
          {formWords.changeClosed.body}
        </Banner>
      ) : null}
      {changed ? (
        <Banner tone="warning" icon={triangleAlertGlyph} role="status">
          {words.assign.changed}
        </Banner>
      ) : null}
    </div>
  );
}
// K13's banners (K13 §8): the change that cannot take a visit, and the 412 on an assignment, each full width and only when they apply.
