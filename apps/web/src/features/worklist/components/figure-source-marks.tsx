import { Banner } from "@/components/ui/banner";
import { infoGlyph, triangleAlertGlyph } from "@/components/ui/icons";

import type { FactMark } from "../lib/fact-marks";

type FigureSourceMarksProps = { marks: readonly FactMark[] };

export function FigureSourceMarks({ marks }: FigureSourceMarksProps) {
  if (marks.length === 0) return null;
  return (
    <div className="flex flex-col gap-2">
      {marks.map((mark) => (
        <Banner
          key={mark.id}
          compact
          tone={mark.tone}
          icon={mark.tone === "info" ? infoGlyph : triangleAlertGlyph}
        >
          <strong className="font-semibold">{mark.lead}</strong> {mark.line}
        </Banner>
      ))}
    </div>
  );
}
// O5's banners (O5 §8): each mark as a compact banner, its lead in bold, in the body above the facts.
