import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { Note } from "../lib/worklist-types";
import { notesFixtures } from "../mocks/notes.fixtures";
import { testIssueWords } from "../mocks/worklist-test-kit";
import { useLiveNoteAnnounce } from "./use-live-note-announce";

const ME = "019a6e8b-41d2-7a6c-8e15-9c3f2b7d4a60";
const OTHER = {
  id: "019a6e8b-0000-7000-8000-000000000001",
  name: "Layla Haddad",
};

const decidedBy = (by: typeof OTHER, state: "approved" | "rejected"): Note => ({
  ...notesFixtures[state],
  approval: { ...notesFixtures[state].approval!, decided_by: by },
});

function follow(...notes: Note[]) {
  const announce = vi.fn();
  const { rerender } = renderHook(
    ({ note }) => useLiveNoteAnnounce(note, ME, testIssueWords, announce),
    { initialProps: { note: notes[0] ?? null } },
  );
  for (const note of notes.slice(1)) rerender({ note });
  return announce;
}

describe("D4 refreshes the note on a live decision: what it announces", () => {
  it.each(["approved", "rejected"] as const)(
    "names the person when someone else %s the waiting note",
    (state) => {
      const announce = follow(
        notesFixtures.waitingForYou,
        decidedBy(OTHER, state),
      );
      expect(announce).toHaveBeenCalledTimes(1);
      expect(announce.mock.calls[0]?.[0]).toContain("Layla Haddad");
    },
  );

  it("says nothing for a person's own decision or a note already decided", () => {
    const own = { id: ME, name: "You" };
    const mine = decidedBy(own, "approved");
    expect(follow(notesFixtures.waitingForYou, mine)).not.toHaveBeenCalled();
    expect(follow(decidedBy(OTHER, "approved"))).not.toHaveBeenCalled();
  });
});
// Unit tests of D4's live announcement (D4 §9): someone else's approval or rejection by name, and nothing for one's own.
