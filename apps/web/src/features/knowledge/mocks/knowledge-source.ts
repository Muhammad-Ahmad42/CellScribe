import { type AppError, appError, signalFailure } from "@/lib/errors";
import { variantFor } from "@/lib/mock/controls";

import type { KnowledgeVariant } from "./knowledge-variants";

export const KNOWLEDGE_SOURCE = "knowledge";

export const knowledgeVariant = () =>
  variantFor(KNOWLEDGE_SOURCE) as KnowledgeVariant | null;

export function failKnowledge(problem: AppError): never {
  const thrown = structuredClone(problem);
  signalFailure(thrown, { url: null, method: null, source: KNOWLEDGE_SOURCE });
  throw thrown;
}

export const knowledgeProblems = {
  notFound: appError("not_found", {
    status: 404,
    title: "Not found",
    traceId: "5a7c9e1b3d5f7a9c1e3b5d7f9a1c3e5b",
  }),
  tooLarge: appError("validation", {
    status: 413,
    title: "This file is too large.",
    traceId: "8b0d2f4a6c8e0b2d4f6a8c0e2b4d6f8a",
  }),
  wrongType: appError("validation", {
    status: 415,
    title: "This file type isn't supported.",
    traceId: "9c1e3a5b7d9f1c3e5a7b9d1f3c5e7a9b",
  }),
};
// Mock only: the knowledge source the toolbar sets, its chosen variant, a failure signalled as a live one would be, and its problems.
