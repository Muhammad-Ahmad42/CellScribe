import { appError } from "@/lib/errors";
import { problemFixtures } from "@/lib/mock";

const TRACE = "5e2a7c9d1b3f4a6c8e0b2d4f6a8c1e3b";

export const actionLibraryProblems = {
  validation: appError("validation", {
    status: 422,
    type: "/problems/validation",
    title: "The action has problems",
    traceId: TRACE,
    fields: { owner: ["Keep the owner under 80 characters."] },
  }),
  contentChanged: appError("conflict", {
    status: 412,
    type: "/problems/content-changed",
    title: "The action changed since you opened it",
    traceId: TRACE,
  }),
  gone: appError("not_found", {
    status: 404,
    type: "/problems/not-found",
    title: "No such action",
    traceId: TRACE,
  }),
  titleTaken: appError("conflict", {
    status: 409,
    type: "/problems/action-title-taken",
    title: "This cause already has an action with this title.",
    traceId: TRACE,
    fields: { title: ["This cause already has an action with this title."] },
  }),
  timeout: problemFixtures.timeout,
  rateLimited: problemFixtures.rateLimited,
  forbidden: problemFixtures.forbidden,
};
// Mock only: J13's refused writes (J13 §7): a 422 on the owner, the 412, the 404 of a retired action, the 409 title, and the shared ones.
