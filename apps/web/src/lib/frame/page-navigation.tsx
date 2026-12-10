"use client";

import { usePathname } from "next/navigation";
import { createContext, type ReactNode, useContext, useState } from "react";

const Navigated = createContext(false);

export function PageNavigationProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [first] = useState(pathname);
  const [moved, setMoved] = useState(false);
  if (!moved && pathname !== first) setMoved(true);
  return <Navigated value={moved || pathname !== first}>{children}</Navigated>;
}

export function usePageNavigated(): boolean {
  return useContext(Navigated);
}
// Tells the page transition whether this page came from a navigation inside the frame, so the first page shows at once.
