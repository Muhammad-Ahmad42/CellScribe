import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { DEV_PAGES_OPEN } from "@/config/data-source";

export default function DevLayout({ children }: { children: ReactNode }) {
  if (!DEV_PAGES_OPEN) notFound();
  return children;
}
// The development pages' layout: every page under (dev) answers 404 unless the build was set to mock data.
