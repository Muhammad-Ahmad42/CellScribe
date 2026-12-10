"use client";

import { useEffect, useRef, useState } from "react";

import { fillTemplate } from "@/lib/format";

import { pointResults } from "../lib/session-rows";
import type { SessionWords } from "../lib/session-words";
import type { FieldSession } from "../schemas/field-session-schema";

type AnnounceInput = {
  session: FieldSession;
  zone: string;
  words: SessionWords;
  table: boolean;
  point: string | null;
};

export function useSessionAnnounce(input: AnnounceInput) {
  const { session, zone, words, table, point } = input;
  const [line, setLine] = useState("");
  const seen = useRef({ table, state: session.upload.state, point });
  const state = session.upload.state;
  useEffect(() => {
    const before = seen.current;
    if (before.state === "receiving" && state === "complete") {
      setLine(words.arriving.finished);
    }
    seen.current.state = state;
  }, [state, words]);
  useEffect(() => {
    if (seen.current.table !== table) {
      setLine(table ? words.map.showingTable : words.map.showingMap);
    }
    seen.current.table = table;
  }, [table, words]);
  useEffect(() => {
    if (seen.current.point !== point && point) {
      const row = pointResults(session, zone, words).find(
        (r) => r.id === point,
      );
      const live = words.live;
      setLine(
        row
          ? fillTemplate(live.point, {
              n: row.number,
              download: row.tests.download.text ?? words.dash,
              rsrp: row.rsrp,
            })
          : live.pointBare,
      );
    }
    seen.current.point = point;
  }, [point, session, zone, words]);
  return [line, setLine] as const;
}
// K14's one polite line (K14 §12): the picked point, the view, and "finished uploading" once when the counts match.
