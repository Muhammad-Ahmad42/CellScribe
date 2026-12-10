import type { FileFormatsWords } from "../lib/file-formats-words";
import type { SourceTest } from "../schemas/column-map-schema";

type FileFormatsStatusProps = {
  test: SourceTest | null;
  testing: string | null;
  announced: string;
  words: FileFormatsWords["test"];
};

const RESULT = {
  passed: "announcePassed",
  problems: "announceProblems",
  failed: "announceFailed",
} as const;

export function FileFormatsStatus(props: FileFormatsStatusProps) {
  const { test, testing, announced, words } = props;
  const result =
    test && test.state !== "running" ? words[RESULT[test.state]] : null;
  return (
    <p role="status" className="sr-only">
      {testing ?? result ?? announced}
    </p>
  );
}
// J8's one polite status (J8 §12): each mapping change, each step of a test, then its result.
