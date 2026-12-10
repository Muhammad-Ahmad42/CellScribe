"use client";

import { useRouter } from "next/navigation";
import { useContext, useEffect } from "react";

import { leavingLink, UnsavedContext, useUnsavedState } from "@/lib/unsaved";

const pathOf = ({ pathname, search, hash }: HTMLAnchorElement) =>
  `${pathname}${search}${hash}`;

function useGuardedLinks(guarded: boolean) {
  const store = useContext(UnsavedContext);
  const router = useRouter();
  useEffect(() => {
    if (!guarded) return;
    let replaying = false;
    const follow = (link: HTMLAnchorElement) => {
      if (!link.isConnected) return router.push(pathOf(link));
      replaying = true;
      link.click();
      replaying = false;
    };
    const onClick = (event: MouseEvent) => {
      if (replaying || event.defaultPrevented) return;
      const link = leavingLink(event);
      if (!link) return;
      event.preventDefault();
      event.stopPropagation();
      void store
        .getState()
        .ask("leave")
        .then((leave) => (leave ? follow(link) : undefined));
    };
    document.addEventListener("click", onClick, { capture: true });
    return () =>
      document.removeEventListener("click", onClick, { capture: true });
  }, [guarded, router, store]);
}

function useGuardedUnload(guarded: boolean) {
  const store = useContext(UnsavedContext);
  useEffect(() => {
    if (!guarded) return;
    const onUnload = (event: BeforeUnloadEvent) => {
      const { dirty, passing } = store.getState();
      if (dirty.size > 0 && !passing) event.preventDefault();
    };
    window.addEventListener("beforeunload", onUnload);
    return () => window.removeEventListener("beforeunload", onUnload);
  }, [guarded, store]);
}

export function useUnsavedGuard() {
  const dirty = useUnsavedState((state) => state.dirty.size > 0);
  useGuardedLinks(dirty);
  useGuardedUnload(dirty);
}
// What the guard holds back while a form holds input (06 §10): a link's click, replayed whole after "Leave", and the browser's unload.
