"use client";

import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useState,
} from "react";

interface ReadStore {
  getState(): { reset(): void };
}

export interface ReadVisit {
  has(store: ReadStore): boolean;
  add(store: ReadStore): void;
  clear(): void;
  forget(): void;
}

interface StagedVisit extends ReadVisit {
  next(): StagedVisit;
}

type ReadVisitProviderProps = { stage?: string | null; children: ReactNode };

const ReadVisitContext = createContext<ReadVisit | null>(null);

function createVisit(
  outer: ReadVisit | null,
  known = new Set<ReadStore>(),
): StagedVisit {
  const opened = new Set<ReadStore>();
  return {
    has: (store) => opened.has(store) || Boolean(outer?.has(store)),
    add: (store) => {
      opened.add(store);
      known.add(store);
    },
    clear: () => opened.clear(),
    forget: () => {
      for (const store of known) store.getState().reset();
      known.clear();
      opened.clear();
    },
    next: () => createVisit(outer, known),
  };
}

export function ReadVisitProvider({
  stage = null,
  children,
}: ReadVisitProviderProps) {
  const outer = useContext(ReadVisitContext);
  const [held, setHeld] = useState(() => ({
    stage,
    visit: createVisit(outer),
  }));
  if (held.stage !== stage) {
    const visit = held.stage === null ? held.visit : held.visit.next();
    setHeld({ stage, visit });
  }
  const { visit } = held;
  useEffect(() => () => visit.clear(), [visit]);
  return <ReadVisitContext value={visit}>{children}</ReadVisitContext>;
}

export function useReadVisit(): ReadVisit | null {
  return useContext(ReadVisitContext);
}
// One visit to a page, or to a stage of it: each store opens once in it, unless the page around it already opened that store.
