import { Banner } from "@/components/ui/banner";
import { circleXGlyph, triangleAlertGlyph } from "@/components/ui/icons";

import type { IssueWords } from "../lib/issue-words";
import type { SaveProblem } from "../lib/save-problem";

type NoteSaveBannerProps = { problem: SaveProblem | null; words: IssueWords };

export function NoteSaveBanner({ problem, words }: NoteSaveBannerProps) {
  const { own } = words;
  if (problem?.kind === "changed") {
    return (
      <Banner tone="warning" icon={triangleAlertGlyph} role="alert">
        <strong className="font-semibold">{own.changedLead}</strong>{" "}
        {own.changedKept}
      </Banner>
    );
  }
  if (problem?.kind === "failed") {
    return (
      <Banner tone="critical" icon={circleXGlyph} role="alert">
        {problem.line}
      </Banner>
    );
  }
  return null;
}
// The editor's banner after a refused save (D4 §7): the note changed since it was opened, or the save failed with its cause.
