import type { ReactNode } from "react";

export const marks = {
  muted: (chunks: ReactNode) => (
    <span className="text-text-muted">{chunks}</span>
  ),
  quiet: (chunks: ReactNode) => (
    <span className="font-normal text-text-muted">{chunks}</span>
  ),
};
// The Tables board's inline marks for rich messages: a muted unit or normal, and the same at regular weight inside a bold figure.
