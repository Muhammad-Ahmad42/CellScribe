import { type AppError, signalFailure } from "@/lib/errors";
import { variantFor } from "@/lib/mock/controls";

import type { QuestionVariant } from "./ask-variants";

export const ASK_SOURCE = "ask";

export const askVariant = () =>
  variantFor(ASK_SOURCE) as QuestionVariant | null;

export function failAsk(problem: AppError): never {
  const thrown = structuredClone(problem);
  signalFailure(thrown, { url: null, method: null, source: ASK_SOURCE });
  throw thrown;
}
// Mock only: the ask source the toolbar sets, its chosen variant, and a failure signalled as a live one would be.
