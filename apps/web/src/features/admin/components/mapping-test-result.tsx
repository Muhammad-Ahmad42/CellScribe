import { Banner } from "@/components/ui/banner";
import {
  circleCheckGlyph,
  circleXGlyph,
  triangleAlertGlyph,
} from "@/components/ui/icons";
import { fillTemplate, formatCount, formatShortDay } from "@/lib/format";

import type { FileFormatsWords } from "../lib/file-formats-words";
import type { SourceTest } from "../schemas/column-map-schema";

type MappingTestResultProps = {
  test: SourceTest;
  words: FileFormatsWords["test"];
};

function daysOf(test: SourceTest, words: FileFormatsWords["test"]) {
  if (!test.days) return "—";
  const first = formatShortDay(test.days.first);
  const last = formatShortDay(test.days.last);
  return first === last
    ? first
    : fillTemplate(words.daysRange, { first, last });
}

const count = (value: number | null) =>
  value === null ? "—" : formatCount(value);

export function MappingTestResult({ test, words }: MappingTestResultProps) {
  const file = { file: test.file_name };
  if (test.state === "passed") {
    const body = fillTemplate(words.passedBody, {
      rows: count(test.rows_read),
      cells: count(test.cells),
      days: daysOf(test, words),
    });
    return (
      <Banner tone="success" icon={circleCheckGlyph}>
        <strong className="font-semibold">
          {fillTemplate(words.passedLead, file)}
        </strong>{" "}
        {body}
      </Banner>
    );
  }
  if (test.state === "problems") {
    const body = fillTemplate(words.problemsBody, {
      rejected: count(test.rows_rejected),
      rows: count(test.rows_read),
    });
    return (
      <Banner tone="warning" icon={triangleAlertGlyph}>
        <strong className="font-semibold">
          {fillTemplate(words.problemsLead, file)}
        </strong>{" "}
        {body}
      </Banner>
    );
  }
  if (test.state !== "failed") return null;
  return (
    <Banner tone="critical" icon={circleXGlyph}>
      <strong className="font-semibold">
        {fillTemplate(words.failedLead, file)}
      </strong>{" "}
      {test.reason?.text}
    </Banner>
  );
}
// J8's test result (J8 §8): passed with rows, cells and days, the problems with the rows rejected, or why the mapping can't read the file.
