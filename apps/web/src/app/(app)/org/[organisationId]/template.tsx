import type { ReactNode } from "react";

import { PageTransition } from "@/components/layout/page-transition";

export default function Template({ children }: { children: ReactNode }) {
  return <PageTransition>{children}</PageTransition>;
}
// The page change under this layout (C1 §11): the page alone fades and rises; the frame around it stays still.
