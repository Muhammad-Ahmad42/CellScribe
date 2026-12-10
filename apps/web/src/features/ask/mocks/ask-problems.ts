import { appError } from "@/lib/errors";

import { AI_BUDGET_USED } from "../lib/ask-problem-types";

export const askProblems = {
  unknownCell: appError("validation", {
    status: 422,
    type: "/problems/validation",
    title: "The question can't be asked",
    detail: "No cell called LHR_123 in this workspace.",
    fields: { text: ["No cell called LHR_123 in this workspace."] },
    traceId: "3e5a7c9b1d2f4e6a8c0b2d4f6a8c1e3b",
  }),
  budgetUsed: appError("unavailable", {
    status: 503,
    type: AI_BUDGET_USED,
    title: "AI budget used",
    retryAfter: 36000,
    traceId: "5b7d9f1a3c4e6b8d0f2a4c6e8b0d2f4a",
  }),
  noteChanged: appError("conflict", {
    status: 412,
    type: "/problems/content-changed",
    title: "Changed elsewhere",
    traceId: "7d9f1b3c5e6a8d0f2b4c6e8a0d2f4b6c",
  }),
  notFound: appError("not_found", {
    status: 404,
    title: "Not found",
    traceId: "9f1b3d5e7a8c0f2b4d6e8a0c2f4b6d8e",
  }),
};
// Mock only: the problems D11's mocks fail with: the unknown cell (422), the AI budget hold (503), a note changed (412), not found.
