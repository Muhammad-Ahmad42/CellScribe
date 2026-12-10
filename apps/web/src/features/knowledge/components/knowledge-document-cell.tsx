import type { DocumentView } from "../lib/knowledge-view";
import type { KnowledgeWords } from "../lib/knowledge-words";
import { KnowledgeIndexPill } from "./knowledge-index-pill";
import { KnowledgeKindPill } from "./knowledge-kind-pill";

type KnowledgeDocumentCellProps = {
  view: DocumentView;
  words: KnowledgeWords;
  folded?: boolean;
};

export function KnowledgeDocumentCell(props: KnowledgeDocumentCellProps) {
  const { view, words, folded } = props;
  return (
    <span className="flex min-w-0 flex-col gap-1 whitespace-normal">
      <span data-knowledge-title className="font-medium wrap-anywhere">
        {view.title}
      </span>
      <span className="flex flex-wrap items-center gap-2">
        <KnowledgeKindPill kind={view.kind} label={view.kindLabel} />
        <KnowledgeIndexPill state={view.state} words={words.index} />
      </span>
      {view.passage ? (
        <span className="line-clamp-2 text-meta text-text-muted">
          {view.passage}
        </span>
      ) : null}
      {folded ? (
        <>
          <span className="text-meta text-text-muted desktop:hidden">
            {view.added}
          </span>
          <span className="text-meta text-text-muted laptop:hidden">
            {view.cited}
          </span>
        </>
      ) : null}
    </span>
  );
}
// D12's Document cell (D12 §4): the title as plain text, kind and index pills, the best passage with a search, the added line when folded.
