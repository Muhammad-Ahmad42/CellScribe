"use client";

import { useEffect } from "react";

export function useDocumentTitle(title: string | null) {
  useEffect(() => {
    if (!title) return;
    const keep = () => {
      if (document.title !== title) document.title = title;
    };
    keep();
    const observer = new MutationObserver(keep);
    observer.observe(document.head, {
      subtree: true,
      childList: true,
      characterData: true,
    });
    return () => observer.disconnect();
  }, [title]);
}
// Holds a page's document title once its data names it, over the route's own title that the framework writes in afterwards.
