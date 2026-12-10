import type { useMappingTest } from "../hooks/use-mapping-test";
import type { FileFormatsWords } from "../lib/file-formats-words";
import { MappingTestRejects } from "./mapping-test-rejects";
import { MappingTestResult } from "./mapping-test-result";

type FileFormatsTestPartProps = {
  test: ReturnType<typeof useMappingTest>;
  words: FileFormatsWords;
};

export function FileFormatsTestPart({ test, words }: FileFormatsTestPartProps) {
  const result = test.test;
  if (!result || result.state === "running") return null;
  const { rejects } = test;
  return (
    <>
      <MappingTestResult test={result} words={words.test} />
      {result.state === "problems" && rejects.rows.length > 0 ? (
        <MappingTestRejects
          file={result.file_name}
          rows={rejects.rows}
          total={rejects.total}
          more={rejects.cursor !== null}
          loading={rejects.loading}
          words={words.rejects}
          onMore={() => void test.showMore()}
        />
      ) : null}
    </>
  );
}
// J8's test result under the frame (J8 §4, §8): its banner, then the rows it rejected when it found problems.
